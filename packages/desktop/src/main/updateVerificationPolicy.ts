import { isProtectionEnabled, type Locale } from "@anet-one/shared";
import {
  BrowserWindow,
  dialog,
  type MessageBoxOptions,
  type MessageBoxReturnValue,
} from "electron";

/**
 * Settings > Security and control「Update verification」(docs/anet/control.rst).
 *
 * On (the default): a manifest entry without a checksum is refused, and on Windows an installer
 * whose code signature is invalid or cannot be checked is not installed.
 * Off: such an update is still offered, and it installs only after a dialog that states which
 * check failed and that the user confirms. The checksum comparison that the updater library makes
 * while downloading, and the operating system's own signature check on macOS, are not affected:
 * a download that does not match the checksum given for it is discarded either way.
 */
export type UpdateVerificationFailure = "invalid" | "unavailable" | "checksum-missing";

const versionsAdmittedWithoutChecksum = new Set<string>();

/** Called for a manifest file without a checksum: true admits it and records the version. */
export function admitManifestFileWithoutChecksum(version: string | undefined): boolean {
  if (isProtectionEnabled("updateVerification")) return false;
  if (version) versionsAdmittedWithoutChecksum.add(version);
  return true;
}

export function wasUpdateAdmittedWithoutChecksum(version: string | null | undefined): boolean {
  return Boolean(version && versionsAdmittedWithoutChecksum.has(version));
}

interface UpdateVerificationMessages {
  title: string;
  failure: Record<UpdateVerificationFailure, string>;
  detail: (version: string) => string;
  blocked: string;
  install: string;
  cancel: string;
}

const MESSAGES: Record<Locale, UpdateVerificationMessages> = {
  "en-US": {
    title: "This update could not be verified",
    failure: {
      invalid: "The installer's digital signature is invalid.",
      unavailable: "The installer's digital signature could not be checked.",
      "checksum-missing":
        "The update feed gives no checksum for this update, so the download was not checked.",
    },
    detail: (version) =>
      `Update verification is off in Settings > Security and control. Install version ${version} only if you trust its source.`,
    blocked:
      "This update was downloaded without verification and cannot be installed while update verification is on.",
    install: "Install anyway",
    cancel: "Cancel",
  },
  "zh-CN": {
    title: "无法验证此更新",
    failure: {
      invalid: "安装包的数字签名无效。",
      unavailable: "无法检查安装包的数字签名。",
      "checksum-missing": "更新源没有提供此更新的校验和，下载内容未经校验。",
    },
    detail: (version) =>
      `“设置 > 安全与控制”中的更新验证已关闭。仅在您信任其来源时安装 ${version} 版本。`,
    blocked: "此更新在未经验证的情况下下载，更新验证开启期间无法安装。",
    install: "仍然安装",
    cancel: "取消",
  },
  "ja-JP": {
    title: "この更新を検証できませんでした",
    failure: {
      invalid: "インストーラーのデジタル署名が無効です。",
      unavailable: "インストーラーのデジタル署名を確認できませんでした。",
      "checksum-missing":
        "更新フィードにこの更新のチェックサムがないため、ダウンロードは検証されていません。",
    },
    detail: (version) =>
      `「設定 > セキュリティと制御」で更新の検証がオフになっています。提供元を信頼できる場合にのみ、バージョン ${version} をインストールしてください。`,
    blocked:
      "この更新は検証なしでダウンロードされたため、更新の検証がオンの間はインストールできません。",
    install: "インストールする",
    cancel: "キャンセル",
  },
  "ru-RU": {
    title: "Не удалось проверить это обновление",
    failure: {
      invalid: "Цифровая подпись установщика недействительна.",
      unavailable: "Не удалось проверить цифровую подпись установщика.",
      "checksum-missing":
        "Источник обновлений не указывает контрольную сумму для этого обновления, поэтому загрузка не проверялась.",
    },
    detail: (version) =>
      `Проверка обновлений отключена в разделе «Настройки > Безопасность и управление». Устанавливайте версию ${version}, только если доверяете её источнику.`,
    blocked:
      "Это обновление загружено без проверки и не может быть установлено, пока проверка обновлений включена.",
    install: "Всё равно установить",
    cancel: "Отмена",
  },
  "ko-KR": {
    title: "이 업데이트를 확인할 수 없습니다",
    failure: {
      invalid: "설치 프로그램의 디지털 서명이 유효하지 않습니다.",
      unavailable: "설치 프로그램의 디지털 서명을 확인할 수 없습니다.",
      "checksum-missing":
        "업데이트 피드에 이 업데이트의 체크섬이 없어 다운로드를 확인하지 않았습니다.",
    },
    detail: (version) =>
      `설정 > 보안 및 제어에서 업데이트 확인이 꺼져 있습니다. 출처를 신뢰하는 경우에만 버전 ${version}을(를) 설치하십시오.`,
    blocked:
      "이 업데이트는 확인 없이 다운로드되었으므로 업데이트 확인이 켜져 있는 동안 설치할 수 없습니다.",
    install: "그래도 설치",
    cancel: "취소",
  },
  "es-ES": {
    title: "No se ha podido verificar esta actualización",
    failure: {
      invalid: "La firma digital del instalador no es válida.",
      unavailable: "No se ha podido comprobar la firma digital del instalador.",
      "checksum-missing":
        "La fuente de actualizaciones no indica ninguna suma de comprobación para esta actualización, por lo que la descarga no se ha comprobado.",
    },
    detail: (version) =>
      `La verificación de actualizaciones está desactivada en Configuración > Seguridad y control. Instale la versión ${version} solo si confía en su origen.`,
    blocked:
      "Esta actualización se descargó sin verificación y no puede instalarse mientras la verificación de actualizaciones esté activada.",
    install: "Instalar de todos modos",
    cancel: "Cancelar",
  },
  "pt-BR": {
    title: "Não foi possível verificar esta atualização",
    failure: {
      invalid: "A assinatura digital do instalador é inválida.",
      unavailable: "Não foi possível verificar a assinatura digital do instalador.",
      "checksum-missing":
        "A fonte de atualizações não informa uma soma de verificação para esta atualização, portanto o download não foi verificado.",
    },
    detail: (version) =>
      `A verificação de atualizações está desativada em Configurações > Segurança e controle. Instale a versão ${version} somente se confiar na origem.`,
    blocked:
      "Esta atualização foi baixada sem verificação e não pode ser instalada enquanto a verificação de atualizações estiver ativada.",
    install: "Instalar mesmo assim",
    cancel: "Cancelar",
  },
  "id-ID": {
    title: "Pembaruan ini tidak dapat diverifikasi",
    failure: {
      invalid: "Tanda tangan digital penginstal tidak valid.",
      unavailable: "Tanda tangan digital penginstal tidak dapat diperiksa.",
      "checksum-missing":
        "Sumber pembaruan tidak menyediakan checksum untuk pembaruan ini, sehingga unduhan tidak diperiksa.",
    },
    detail: (version) =>
      `Verifikasi pembaruan dinonaktifkan di Pengaturan > Keamanan dan kontrol. Instal versi ${version} hanya jika Anda memercayai sumbernya.`,
    blocked:
      "Pembaruan ini diunduh tanpa verifikasi dan tidak dapat diinstal selama verifikasi pembaruan aktif.",
    install: "Tetap instal",
    cancel: "Batal",
  },
  "hi-IN": {
    title: "इस अपडेट का सत्यापन नहीं हो सका",
    failure: {
      invalid: "इंस्टॉलर का डिजिटल हस्ताक्षर अमान्य है।",
      unavailable: "इंस्टॉलर के डिजिटल हस्ताक्षर की जाँच नहीं हो सकी।",
      "checksum-missing": "अपडेट फ़ीड में इस अपडेट का चेकसम नहीं है, इसलिए डाउनलोड की जाँच नहीं की गई।",
    },
    detail: (version) =>
      `सेटिंग्स > सुरक्षा और नियंत्रण में अपडेट सत्यापन बंद है। संस्करण ${version} को केवल तभी इंस्टॉल करें जब आपको इसके स्रोत पर भरोसा हो।`,
    blocked:
      "यह अपडेट बिना सत्यापन के डाउनलोड हुआ था और अपडेट सत्यापन चालू रहने तक इंस्टॉल नहीं किया जा सकता।",
    install: "फिर भी इंस्टॉल करें",
    cancel: "रद्द करें",
  },
  "tr-TR": {
    title: "Bu güncelleme doğrulanamadı",
    failure: {
      invalid: "Yükleyicinin dijital imzası geçersiz.",
      unavailable: "Yükleyicinin dijital imzası denetlenemedi.",
      "checksum-missing":
        "Güncelleme kaynağı bu güncelleme için sağlama toplamı vermiyor; bu nedenle indirme denetlenmedi.",
    },
    detail: (version) =>
      `Güncelleme doğrulaması Ayarlar > Güvenlik ve denetim bölümünde kapalı. ${version} sürümünü yalnızca kaynağına güveniyorsanız yükleyin.`,
    blocked:
      "Bu güncelleme doğrulama yapılmadan indirildi ve güncelleme doğrulaması açıkken yüklenemez.",
    install: "Yine de yükle",
    cancel: "İptal",
  },
};

export function updateVerificationBlockedMessage(locale: Locale): string {
  return (MESSAGES[locale] ?? MESSAGES["en-US"]).blocked;
}

type ShowMessageBox = (
  options: MessageBoxOptions,
) => Promise<Pick<MessageBoxReturnValue, "response">>;

function showFocusedMessageBox(options: MessageBoxOptions): Promise<MessageBoxReturnValue> {
  const parent = BrowserWindow.getFocusedWindow();
  return parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options);
}

/**
 * Asks whether to install an update that failed verification. Returns false without asking while
 * update verification is on; Cancel is the default button and the Escape action.
 */
export async function confirmUnverifiedUpdateInstall(input: {
  failure: UpdateVerificationFailure;
  version: string;
  locale: Locale;
  showMessageBox?: ShowMessageBox;
}): Promise<boolean> {
  if (isProtectionEnabled("updateVerification")) return false;
  const messages = MESSAGES[input.locale] ?? MESSAGES["en-US"];
  const { response } = await (input.showMessageBox ?? showFocusedMessageBox)({
    type: "warning",
    title: "ANet One",
    message: messages.title,
    detail: `${messages.failure[input.failure]}\n\n${messages.detail(input.version)}`,
    buttons: [messages.cancel, messages.install],
    defaultId: 0,
    cancelId: 0,
    noLink: true,
  });
  return response === 1;
}

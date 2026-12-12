/** 開発者モードと 設定 > 開発者 > プロンプト（docs/anet/developer-mode.rst）。キーは en-US.ts と同じです。 */
export const developerMessagesJaJP: Record<string, string> = {
  "settings.sidebar.group.developer": "開発者",
  "settings.developer.indicator": "開発者モード",

  "settings.developer.mode.heading": "開発者モード",
  "settings.developer.mode.title": "開発者モード",
  "settings.developer.mode.description":
    "「設定 > 開発者 > プロンプト」を表示します。ANet One がモデルに送信するすべてのプロンプトをそこで表示および変更できます。保存した変更は次のリクエストから適用されます。",
  "settings.developer.mode.off":
    "オフにすると、プロンプトのページは表示されません。保存済みのプロンプトの上書きは、既定値に戻すまで有効なままです。",
  "settings.developer.mode.openPrompts": "プロンプトを開く",
  "settings.developer.mode.saveFailed":
    "開発者モードを変更できませんでした。もう一度お試しください。",

  "settings.developer.enable.title": "開発者モードをオンにしますか？",
  "settings.developer.enable.intro":
    "開発者モードでは、エージェントの動作を方向付けるプロンプトを変更できます。続行する前に、次の影響を確認してください。",
  "settings.developer.enable.risk.safeguards":
    "編集したプロンプトはエージェントの動作を変え、権限に関する記述や信頼できないコンテンツの扱いを示す記述など、安全のための仕組みを取り除くことがあります。",
  "settings.developer.enable.risk.files":
    "プロンプトの上書きは、このユーザーアカウントのプロファイル内にプレーンテキストのファイルとして保存されます。このユーザーとして実行されるどのプログラムもそれらを変更でき、エージェントはその内容に従います。",
  "settings.developer.enable.risk.providers":
    "プロンプトは、リクエストのたびに構成済みのモデルプロバイダーへ送信されます。",
  "settings.developer.enable.risk.audience":
    "開発者モードは、これらの影響を理解している方を対象としています。",
  "settings.developer.enable.confirm": "これらの影響を理解しました。",
  "settings.developer.enable.action": "開発者モードをオンにする",
  "settings.developer.enable.cancel": "キャンセル",

  "settings.developer.disable.title": "開発者モードをオフにしますか？",
  "settings.developer.disable.description":
    "プロンプトのページは表示されなくなります。すべての既定値を復元しない限り、保存済みのプロンプトの上書きは有効なままです。",
  "settings.developer.disable.count":
    "{count, plural, other {プロンプトの上書きが # 件保存されています。}}",
  "settings.developer.disable.restoreAll": "すべての既定値を復元",
  "settings.developer.disable.restoreAllHint":
    "保存済みのプロンプトの上書きをすべて削除します。エージェントは次のリクエストから既定のプロンプトを使用します。",
  "settings.developer.disable.action": "開発者モードをオフにする",
  "settings.developer.disable.cancel": "キャンセル",
  "settings.developer.disable.restoreFailed":
    "開発者モードはオフになりましたが、既定値を復元できませんでした。上書きは保存されたままです。",

  "settings.developer.prompts.title": "プロンプト",
  "settings.developer.prompts.intro":
    "ANet One がモデルに送信する、またはモデルのコンテキストに書き込むすべてのプロンプトをここに表示します。保存した変更は上書きファイルとして保存され、次のリクエストから適用されます。上書きの組み合わせが変わると、セッションは保存済みのシステムプロンプトを作り直します。",
  "settings.developer.prompts.directory": "上書きファイルの保存先：{path}",
  "settings.developer.prompts.search": "プロンプトを検索",
  "settings.developer.prompts.empty": "検索に一致するプロンプトはありません。",
  "settings.developer.prompts.loading": "プロンプトを読み込んでいます。",
  "settings.developer.prompts.loadFailed": "プロンプトを読み取れませんでした。",
  "settings.developer.prompts.retry": "再試行",
  "settings.developer.prompts.select": "表示するプロンプトを選択してください。",
  "settings.developer.prompts.summary":
    "{count, plural, other {# 件のプロンプト}}、{overrides, plural, other {# 件の上書き}}",

  "settings.developer.prompts.component.system": "システムプロンプト",
  "settings.developer.prompts.component.context": "コンテキストの通知",
  "settings.developer.prompts.component.reminders": "リマインダーと通知",
  "settings.developer.prompts.component.subagents": "サブエージェント",
  "settings.developer.prompts.component.workflows": "ワークフロー",
  "settings.developer.prompts.component.tools": "ツールの説明",
  "settings.developer.prompts.component.compaction": "圧縮と要約",
  "settings.developer.prompts.component.memory": "メモリ",
  "settings.developer.prompts.component.utility": "タイトルと生成テキスト",
  "settings.developer.prompts.component.desktop": "デスクトップとサービス",
  "settings.developer.prompts.component.skills": "同梱スキル",

  "settings.developer.prompts.state.default": "既定",
  "settings.developer.prompts.state.overridden": "上書き済み",
  "settings.developer.prompts.state.earlier": "以前の既定値に基づく",
  "settings.developer.prompts.state.unknownBase": "上書き済み（元の既定値は未記録）",
  "settings.developer.prompts.state.notApplied": "未適用",
  "settings.developer.prompts.state.unsaved": "未保存の変更",
  "settings.developer.prompts.state.readOnly": "読み取り専用",

  "settings.developer.prompts.id": "ID",
  "settings.developer.prompts.usedIn": "使用箇所",
  "settings.developer.prompts.placeholders": "プレースホルダー",
  "settings.developer.prompts.placeholdersNone": "このプロンプトにはプレースホルダーがありません。",
  "settings.developer.prompts.placeholdersHint":
    "プレースホルダーは {example} の形式で記述し、プロンプトの生成時に値に置き換えられます。上書きには、このプロンプトのすべてのプレースホルダーを含め、それ以外を含めてはなりません。",

  "settings.developer.prompts.notice.earlier":
    "この上書きは以前の既定値に対して保存されており、その後既定値が変更されています。上書きを維持する前に各バージョンを比較してください。",
  "settings.developer.prompts.notice.unknownBase":
    "この上書きファイルにはヘッダーがないため、元になった既定値は不明です。",
  "settings.developer.prompts.notice.notApplied":
    "この上書きはプレースホルダーがプロンプトと一致しないため適用されていません。修正されるまで既定のテキストが使用されます。",

  "settings.developer.prompts.view.edit": "編集",
  "settings.developer.prompts.view.diff": "既定値からの変更",
  "settings.developer.prompts.view.default": "既定のテキスト",
  "settings.developer.prompts.view.threeWay": "3 方向の比較",
  "settings.developer.prompts.threeWay.defaultChanges": "編集時の既定値と現在の既定値の比較",
  "settings.developer.prompts.threeWay.overrideChanges": "編集時の既定値と上書きの比較",
  "settings.developer.prompts.threeWay.current": "現在の既定値と上書きの比較",
  "settings.developer.prompts.threeWay.unavailable":
    "編集時の既定値が保存されていないため、比較できるのは現在の既定値と上書きのみです。",
  "settings.developer.prompts.noChanges": "テキストは既定値と同じです。",
  "settings.developer.prompts.editor": "プロンプトのテキスト",

  "settings.developer.prompts.missing": "不足しているプレースホルダー：{names}",
  "settings.developer.prompts.unknown": "不明なプレースホルダー：{names}",
  "settings.developer.prompts.invalid":
    "プレースホルダーがプロンプトと一致しないため、上書きは保存されませんでした。",

  "settings.developer.prompts.save": "保存",
  "settings.developer.prompts.discard": "変更を破棄",
  "settings.developer.prompts.restore": "既定値に戻す",
  "settings.developer.prompts.saved": "保存しました。変更は次のリクエストから適用されます。",
  "settings.developer.prompts.savedDefault":
    "保存しました。テキストが既定値と同じため、上書きは保持されません。",
  "settings.developer.prompts.restored": "既定値に戻しました。次のリクエストから適用されます。",
  "settings.developer.prompts.saveFailed": "上書きを保存できませんでした。",
  "settings.developer.prompts.restoreFailed": "既定値に戻せませんでした。",
  "settings.developer.prompts.restoreConfirm.title": "既定のテキストに戻しますか？",
  "settings.developer.prompts.restoreConfirm.description":
    "このプロンプトの保存済みの上書きが削除されます。既定のテキストは次のリクエストから適用されます。",
  "settings.developer.prompts.restoreConfirm.action": "既定値に戻す",
  "settings.developer.prompts.restoreConfirm.cancel": "キャンセル",

  "settings.developer.prompts.skills.intro":
    "同梱スキルは、タスクで必要になったときにエージェントが読み込む指示です。ここでは読み取り専用で表示され、プロンプトの上書きによって変更されることはありません。",
  "settings.developer.prompts.skills.overrideNote":
    "{path} に同じ名前のスキルを置くと、エージェントが名前で要求したときに同梱スキルより先に見つかります。同梱スキルは修飾名で引き続き利用できます。",
  "settings.developer.prompts.skills.openFolder": "フォルダーで開く",
  "settings.developer.prompts.skills.openFailed": "フォルダーを開けませんでした。",
  "settings.developer.prompts.skills.noWorkspace":
    "同梱スキルは現在のワークスペースに対して一覧表示されます。表示するにはワークスペースを開いてください。",
  "settings.developer.prompts.skills.empty": "同梱スキルは見つかりませんでした。",
  "settings.developer.prompts.skills.plugin": "プラグイン",
  "settings.developer.prompts.skills.path": "ファイル",
  "settings.developer.prompts.skills.text": "スキルのテキスト",
};

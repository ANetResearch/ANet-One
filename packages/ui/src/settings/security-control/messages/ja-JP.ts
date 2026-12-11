/** 設定 > セキュリティと制御（docs/anet/control.rst）の日本語テキスト。キーは en-US.ts と同じ。 */
export const securityControlMessagesJaJP: Record<string, string> = {
  "settings.securityControl.title": "セキュリティと制御",
  "settings.securityControl.intro":
    "以下の各保護は既定でオンになっており、個別にオフにできます。設定はこのコンピューター、つまりデスクトップアプリケーションとそれが起動するエージェントに適用されます。",
  "settings.securityControl.remoteNote":
    "SSH ホスト、WSL、コンテナー、スタンドアロンサーバー上のエージェントでは、すべての保護がオンのままです。",
  "settings.securityControl.readOnly":
    "ここではこれらの設定を表示できます。変更はデスクトップアプリケーションでのみ行えます。",
  "settings.securityControl.saveFailed": "設定を保存できませんでした。もう一度お試しください。",
  "settings.securityControl.protections": "保護",

  "settings.securityControl.fullControl.title": "完全な制御",
  "settings.securityControl.fullControl.description":
    "このページのすべての保護を一度にオフにします。完全な制御をオフにすると、各保護は以前の設定に戻ります。",
  "settings.securityControl.fullControl.active":
    "完全な制御がオンです。すべての保護がオフになっています。個別の設定は保持され、完全な制御をオフにすると再び適用されます。",
  "settings.securityControl.fullControl.confirm.title": "完全な制御をオンにしますか？",
  "settings.securityControl.fullControl.confirm.description":
    "完全な制御を再びオフにするまで、次の保護はオフになります。",
  "settings.securityControl.fullControl.confirm.action": "完全な制御をオンにする",
  "settings.securityControl.fullControl.confirm.cancel": "キャンセル",

  "settings.securityControl.permissionPrompts.title": "権限の確認",
  "settings.securityControl.permissionPrompts.description":
    "ツールは会話の権限モード（変更前に確認、自動で編集、自律モード、フルアクセス）に従って承認を求めます。",
  "settings.securityControl.permissionPrompts.off":
    "オフにすると、どのモードでもツールは承認を求めずにすぐに実行されます。プランモードでは引き続き変更が禁止され、エージェントからの質問は引き続き回答を待ちます。",

  "settings.securityControl.riskConfirmation.title": "リスクの分類",
  "settings.securityControl.riskConfirmation.description":
    "コマンドをリスクで分類します。自律モードでは危険なコマンドに個別の承認が必要になり、信頼されていないリポジトリフォルダー内の Git コマンドは読み取り専用として扱われず、ANet Inbox 経由の高リスクの要求には再確認が必要です。",
  "settings.securityControl.riskConfirmation.off":
    "オフにすると、どのコマンドも高リスクと評価されず、追加の確認も不要になります。",

  "settings.securityControl.configurationProtection.title": "構成の保護",
  "settings.securityControl.configurationProtection.description":
    "エージェントが ANet One の設定、資格情報、プロンプトの上書き、エージェント構成に加える変更は、どの権限モードでも承認が必要です。これらのファイルの読み取りには影響しません。",
  "settings.securityControl.configurationProtection.off":
    "オフにすると、これらのファイルはワークスペース外のほかのファイルと同じに扱われ、そこでファイルを変更できるエージェントは、このページの保護を含むこれらの設定も変更できます。",

  "settings.securityControl.remoteHighRiskApproval.title": "スマートフォンからの高リスク要求の承認",
  "settings.securityControl.remoteHighRiskApproval.description":
    "モバイルリモートコントロールでは、高リスクの要求は拒否のみ可能です。許可にはこのコンピューターが必要です。",
  "settings.securityControl.remoteHighRiskApproval.off":
    "オフにすると、リモートコントロール中のスマートフォンで確認を行えば、高リスクの要求を許可できます。",

  "settings.securityControl.privateNetworkGuard.title": "プライベートネットワークの保護",
  "settings.securityControl.privateNetworkGuard.description":
    "Web 取得は、このコンピューターとローカルネットワーク上のアドレス（ループバック、リンクローカル、プライベート範囲、クラウドのメタデータアドレス）を拒否します。",
  "settings.securityControl.privateNetworkGuard.off":
    "オフにすると、Web 取得はこれらのアドレスにアクセスでき、それらに対する http アドレスはそのまま要求されます。",

  "settings.securityControl.promptInjectionFraming.title": "信頼できないコンテンツの明示",
  "settings.securityControl.promptInjectionFraming.description":
    "他のエージェントからのメッセージ、バックグラウンド通知、生成ページの状態は、信頼できないものとして明示され、指示や承認として扱わないよう案内を付けてモデルに渡されます。",
  "settings.securityControl.promptInjectionFraming.off":
    "オフにすると、これらのコンテンツは明示なしでモデルに渡されます。",

  "settings.securityControl.contentIsolation.title": "生成ページとプラグインの分離",
  "settings.securityControl.contentIsolation.description":
    "生成ページとプラグインビューは同梱リソースとインラインリソースのみを読み込み、プラグインが宣言したもの以外のネットワーク要求を行いません。",
  "settings.securityControl.contentIsolation.off":
    "オフにすると、これらのページは外部リソースを読み込み、ネットワークを使用できます。アプリケーション本体や Node にアクセスすることはありません。",

  "settings.securityControl.secretRedaction.title": "機密情報の伏せ字化",
  "settings.securityControl.secretRedaction.description":
    "ローカルログ、診断情報、モデルの入出力の記録、エクスポートしたログに含まれるキー、トークン、パスワード、認証ヘッダーを置き換えます。",
  "settings.securityControl.secretRedaction.off":
    "オフにすると、これらの値はそのまま書き込まれます。資格情報ストアのファイルがエクスポートしたログに含まれることはありません。",

  "settings.securityControl.shareConfirmation.title": "公開前の確認",
  "settings.securityControl.shareConfirmation.description":
    "共有する会話を公開するには、個人情報を確認したことの承認が必要です。",
  "settings.securityControl.shareConfirmation.off":
    "オフにすると、共有する会話はこの確認なしで公開されます。",

  "settings.securityControl.updateVerification.title": "更新の検証",
  "settings.securityControl.updateVerification.description":
    "更新は、更新フィードにチェックサムがあり、Windows ではインストーラーの署名が有効な場合にのみインストールされます。",
  "settings.securityControl.updateVerification.off":
    "オフにすると、これらの検査に失敗した更新は、失敗した検査を示すダイアログで確認した後にのみインストールされます。",

  "settings.securityControl.repetitionGuard.title": "繰り返しの防止",
  "settings.securityControl.repetitionGuard.description":
    "繰り返しのループに陥った応答は停止して再要求され、エージェントが同じツール呼び出しを繰り返したり同じ結果を受け取ったりすると通知されます。",
  "settings.securityControl.repetitionGuard.off":
    "オフにすると、応答は最後まで実行され、繰り返しの通知は追加されません。",

  "settings.securityControl.executableOpenConfirmation.title": "実行可能ファイルを開く前の確認",
  "settings.securityControl.executableOpenConfirmation.description":
    "システムがプログラムまたはスクリプトとして実行するファイルを開く前に、確認を求めます。",
  "settings.securityControl.executableOpenConfirmation.off":
    "オフにすると、これらのファイルは確認なしで開きます。",
};

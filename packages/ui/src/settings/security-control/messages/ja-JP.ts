/** 設定 > セキュリティと制御（docs/anet/control.rst）の日本語テキスト。キーは en-US.ts と同じ。 */
export const securityControlMessagesJaJP: Record<string, string> = {
  "settings.securityControl.title": "セキュリティと制御",
  "settings.securityControl.intro":
    "各保護は既定でオンで、このコンピューター、つまりデスクトップアプリケーションとそれが起動するエージェントに適用されます。",
  "settings.securityControl.remoteNote":
    "SSH ホスト、WSL、コンテナー、スタンドアロンサーバー上のエージェントでは、すべての保護がオンのままです。",
  "settings.securityControl.readOnly":
    "ここでは読み取り専用です。これらの設定はデスクトップアプリケーションでのみ変更できます。",
  "settings.securityControl.saveFailed": "設定を保存できませんでした。もう一度お試しください。",
  "settings.securityControl.protections": "保護",

  "settings.securityControl.fullControl.title": "完全な制御",
  "settings.securityControl.fullControl.description":
    "このページのすべての保護をオフにします。オフに戻すと、各保護は以前の設定に戻ります。",
  "settings.securityControl.fullControl.active":
    "完全な制御がオンです。すべての保護がオフになっています。個別の設定は保持され、オフにすると再び適用されます。",
  "settings.securityControl.fullControl.confirm.title": "完全な制御をオンにしますか？",
  "settings.securityControl.fullControl.confirm.description":
    "完全な制御を再びオフにするまで、次の保護はオフになります。",
  "settings.securityControl.fullControl.confirm.action": "完全な制御をオンにする",
  "settings.securityControl.fullControl.confirm.cancel": "キャンセル",

  "settings.securityControl.permissionPrompts.title": "権限の確認",
  "settings.securityControl.permissionPrompts.description":
    "ツールは会話の権限モードに従って承認を求めます。",
  "settings.securityControl.permissionPrompts.off":
    "オフにすると、どのモードでもツールは承認なしで実行されます。プランモードでは引き続き変更が禁止され、エージェントからの質問は引き続き回答を待ちます。",

  "settings.securityControl.riskConfirmation.title": "リスクの分類",
  "settings.securityControl.riskConfirmation.description":
    "コマンドをリスクで分類します。自律モードの危険なコマンドと ANet Inbox 経由の高リスクの要求には追加の確認が必要で、信頼されていないリポジトリ内の Git は読み取り専用として扱われません。",
  "settings.securityControl.riskConfirmation.off":
    "オフにすると、どのコマンドも高リスクと評価されず、追加の確認も不要になります。",

  "settings.securityControl.configurationProtection.title": "構成の保護",
  "settings.securityControl.configurationProtection.description":
    "エージェントによる ANet One の設定、資格情報、プロンプトの上書き、エージェント構成の変更は、どのモードでも承認が必要です。読み取りには影響しません。",
  "settings.securityControl.configurationProtection.off":
    "オフにすると、これらのファイルはワークスペース外の通常のファイルとして扱われ、そこで編集できるエージェントは、これらの保護を含めて変更できます。",

  "settings.securityControl.remoteHighRiskApproval.title": "スマートフォンからの高リスク要求の承認",
  "settings.securityControl.remoteHighRiskApproval.description":
    "モバイルリモートコントロールでは、高リスクの要求は拒否のみ可能です。許可にはこのコンピューターが必要です。",
  "settings.securityControl.remoteHighRiskApproval.off":
    "オフにすると、リモートコントロール中のスマートフォンで確認を行えば、高リスクの要求を許可できます。",

  "settings.securityControl.privateNetworkGuard.title": "プライベートネットワークの保護",
  "settings.securityControl.privateNetworkGuard.description":
    "Web 取得は、ループバック、リンクローカル、プライベート範囲、クラウドのメタデータのアドレスを拒否します。",
  "settings.securityControl.privateNetworkGuard.off":
    "オフにすると、Web 取得はこれらのアドレスにアクセスでき、それらへの http は https にアップグレードされません。",

  "settings.securityControl.promptInjectionFraming.title": "信頼できないコンテンツの明示",
  "settings.securityControl.promptInjectionFraming.description":
    "他のエージェントからのメッセージ、バックグラウンド通知、生成ページの状態は、指示や承認ではなく信頼できないものとして明示されてモデルに渡されます。",
  "settings.securityControl.promptInjectionFraming.off":
    "オフにすると、これらのコンテンツは明示なしでモデルに渡されます。",

  "settings.securityControl.contentIsolation.title": "生成ページとプラグインの分離",
  "settings.securityControl.contentIsolation.description":
    "生成ページとプラグインビューは同梱リソースとインラインリソースのみを読み込み、ネットワークアクセスはプラグインが宣言したものに限られます。",
  "settings.securityControl.contentIsolation.off":
    "オフにすると、これらのページは外部リソースを読み込み、ネットワークを使用できますが、アプリケーション本体や Node にはアクセスできません。",

  "settings.securityControl.secretRedaction.title": "機密情報の伏せ字化",
  "settings.securityControl.secretRedaction.description":
    "ローカルログ、診断情報、エクスポートしたログ、モデルの入出力の記録に含まれるキー、トークン、パスワード、認証ヘッダーを伏せ字にします。",
  "settings.securityControl.secretRedaction.off":
    "オフにすると、これらの値はそのまま書き込まれます。資格情報ストアのファイルがエクスポートしたログに含まれることはありません。",

  "settings.securityControl.shareConfirmation.title": "公開前の確認",
  "settings.securityControl.shareConfirmation.description":
    "共有する会話を公開するには、個人情報を確認したことの承認が必要です。",
  "settings.securityControl.shareConfirmation.off":
    "オフにすると、共有する会話はこの確認なしで公開されます。",

  "settings.securityControl.updateVerification.title": "更新の検証",
  "settings.securityControl.updateVerification.description":
    "更新フィードにチェックサムがあり、Windows ではインストーラーの署名が有効な場合にのみ更新をインストールします。",
  "settings.securityControl.updateVerification.off":
    "オフにすると、これらの検査に失敗した更新は、失敗した検査を示すダイアログで確認した後にのみインストールされます。",

  "settings.securityControl.repetitionGuard.title": "繰り返しの防止",
  "settings.securityControl.repetitionGuard.description":
    "繰り返しのループに陥った応答を停止して再要求し、ツール呼び出しや結果の繰り返しをエージェントに通知します。",
  "settings.securityControl.repetitionGuard.off":
    "オフにすると、応答は最後まで実行され、繰り返しの通知は追加されません。",

  "settings.securityControl.executableOpenConfirmation.title": "実行可能ファイルを開く前の確認",
  "settings.securityControl.executableOpenConfirmation.description":
    "システムがプログラムまたはスクリプトとして実行するファイルを開く前に、確認を求めます。",
  "settings.securityControl.executableOpenConfirmation.off":
    "オフにすると、これらのファイルは確認なしで開きます。",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "このコンピューター上の記録",
  "settings.securityControl.records.intro":
    "各記録はスイッチがオンの間だけ保持され、アプリケーション、そのサービス、エージェント、ローカルコアに適用されます。",
  "settings.securityControl.records.notAffected":
    "会話、設定、認証情報、ペアリング済みのデバイスには影響しません。",
  "settings.securityControl.records.logFiles.title": "アプリケーションとエージェントのログファイル",
  "settings.securityControl.records.logFiles.description":
    "アプリケーション、そのサービス、エージェント、ローカルコアの診断用ログファイル。［ヘルプ］>［ログをエクスポート］で収集できます。",
  "settings.securityControl.records.logFiles.off":
    "オフの場合、ログファイルは書き込まれず、［ログをエクスポート］は使用できません。致命的なエラーの際は、標準エラー出力に 1 行が書き込まれることがあります。",
  "settings.securityControl.records.logFiles.delete":
    "削除すると、アプリケーション、エージェント、ローカルコアのログファイル、スキル有効化ログ、拡張機能のアクティビティログが削除されます。",
  "settings.securityControl.records.usageRecords.title": "使用状況の記録",
  "settings.securityControl.records.usageRecords.description":
    "モデルへの各リクエスト、ターン、ツール呼び出しのトークン数と所要時間を記録します。［使用状況］ページとタスクのトークン合計の基になります。",
  "settings.securityControl.records.usageRecords.off":
    "オフの場合、何も記録されず、［使用状況］ページにはデータが表示されません。",
  "settings.securityControl.records.usageRecords.delete":
    "削除すると、モデル、ターン、ツールの使用状況の記録が削除されます。会話は保持されます。",
  "settings.securityControl.records.modelIo.title": "モデルの入出力の記録",
  "settings.securityControl.records.modelIo.description":
    "軌跡の表示のためにモデルへのリクエストと応答を保存します。古い記録は自動的に削除され、機密情報の伏せ字化がオンの間は機密情報が伏せ字になります。",
  "settings.securityControl.records.modelIo.off":
    "オフの場合、モデルへのリクエストと応答は保存されません。",
  "settings.securityControl.records.modelIo.delete":
    "削除すると、保存済みのモデルへのリクエストと応答が削除されます。",
  "settings.securityControl.records.debugSnapshots.title": "セッションのデバッグスナップショット",
  "settings.securityControl.records.debugSnapshots.description":
    "最近のモデルへのリクエストのネットワーク状態、所要時間、キャッシュの数値を開発者ツール用にメモリ上に保持します。ディスクには書き込まれません。",
  "settings.securityControl.records.debugSnapshots.off":
    "オフの場合、何も保持されず、それまでに保持したスナップショットは破棄されます。",
  "settings.securityControl.records.confirm.title": "この記録をオフにしますか？",
  "settings.securityControl.records.confirm.description":
    "記録は停止します。既存の記録は保持することも削除することもできます。",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "記録は停止します。既存の記録は保持され、デスクトップアプリケーションで削除できます。",
  "settings.securityControl.records.confirm.cancel": "キャンセル",
  "settings.securityControl.records.confirm.keep": "オフにして保持",
  "settings.securityControl.records.confirm.turnOff": "オフにする",
  "settings.securityControl.records.confirm.delete": "オフにして削除",
  "settings.securityControl.records.deleted": "記録されたデータを削除しました。",
  "settings.securityControl.records.deleteFailed":
    "スイッチはオフになりましたが、記録されたデータを削除できませんでした。",
  "settings.securityControl.records.usageOff.title": "使用状況の記録はオフです",
  "settings.securityControl.records.usageOff.description":
    "使用状況は、使用状況の記録がオンの間のみ表示されます。オンにすると、その時点から記録されます。",
  "settings.securityControl.records.debugOff":
    "セッションのデバッグスナップショットはオフです。ここでリクエストの詳細を表示するには、［設定］>［セキュリティと制御］でオンにしてください。",
};

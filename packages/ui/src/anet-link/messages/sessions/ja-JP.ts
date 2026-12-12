/** Japanese copy of the ANet page's sessions (keys as in en-US.ts). */
export const anetLinkSessionsMessagesJaJP: Record<string, string> = {
  "anetLink.answer.form.sessionScope": "このセッションで許可",
  "anetLink.answer.form.sessionScopeHint":
    "以後、ANet Inbox はこのセッションの終了まで、このツールを確認なしで許可します。シェルコマンドの場合は同じコマンドに限ります。",
  "anetLink.sessions.status.working": "作業中",
  "anetLink.sessions.status.waiting": "あなたの対応待ち",
  "anetLink.sessions.status.idle": "待機中",
  "anetLink.sessions.status.ended": "終了",
  "anetLink.sessions.status.unreachable": "{computer} に {time} から接続できません",
  "anetLink.sessions.status.unreachableNever": "{computer} に接続できません",
  "anetLink.sessions.thisComputer": "このコンピューター",
  "anetLink.sessions.currentTool": "実行中のツール",
  "anetLink.sessions.lastReply": "最後の返答",
  "anetLink.sessions.loading": "セッションを読み込んでいます",
  "anetLink.sessions.missing": "ANet Inbox にはこのセッションが残っていません。",
  "anetLink.sessions.offline": "ANet Inbox を利用できません。セッションを読み込めません。",
  "anetLink.sessions.unreachable": "現在 {computer} に接続できません。セッションを読み込めません。",
  "anetLink.sessions.unsupported":
    "{computer} の ANet Inbox はセッションの詳細を提供していません。",
  "anetLink.sessions.asOf": "{time} 時点",
  "anetLink.sessions.turnCount": "ターン数: {count}",
  "anetLink.sessions.turn": "ターン {n}",
  "anetLink.sessions.turn.system": "エージェントの実行環境が開始",
  "anetLink.sessions.turn.prompt": "プロンプト",
  "anetLink.sessions.turn.details": "詳細",
  "anetLink.sessions.turns.empty": "このセッションには記録されたターンがありません。",
  "anetLink.sessions.turns.older": "以前のターンを表示",
  "anetLink.sessions.ask.forSession": "このセッションに適用",
  "anetLink.sessions.transcript.loading": "会話を読み込んでいます",
  "anetLink.sessions.transcript.empty": "会話にはまだ項目がありません。",
  "anetLink.sessions.transcript.older": "以前の項目を表示",
  "anetLink.sessions.transcript.off":
    "{computer} の ANet Inbox では簡易トランスクリプトがオフです。オンにするには、そのコンピューターで {command} を実行します。",
  "anetLink.sessions.transcript.offHint":
    "簡易トランスクリプトには、セッションのプロンプト、返答、ツール呼び出しが表示されます。ANet Inbox は要求に応じてエージェント自身のトランスクリプトファイルから読み取り、秘密情報をマスクし、コピーは保持しません。",
  "anetLink.sessions.transcript.gone":
    "このセッションのトランスクリプトファイルは {computer} に存在しません。",
  "anetLink.sessions.transcript.missing":
    "{computer} の ANet Inbox にはこのセッションが残っていません。",
  "anetLink.sessions.transcript.unsupported":
    "{computer} の ANet Inbox はトランスクリプトを提供していません。",
  "anetLink.sessions.transcript.cut": "短縮済み",
  "anetLink.sessions.transcript.subagent": "サブエージェントの作業 ({count} 件)",
  "anetLink.sessions.transcript.tool.running": "実行中",
  "anetLink.sessions.transcript.tool.done": "完了",
  "anetLink.sessions.transcript.tool.error": "失敗",
  "anetLink.sessions.transcript.tool.denied": "拒否",
  "anetLink.sessions.transcript.entry.loading": "詳細を読み込んでいます",
  "anetLink.sessions.transcript.entry.failed": "詳細を読み込めませんでした。",
  "anetLink.sessions.transcript.entry.input": "入力",
  "anetLink.sessions.transcript.entry.inputCut": "入力は短縮されています。",
  "anetLink.sessions.transcript.entry.diff": "変更",
  "anetLink.sessions.transcript.entry.output": "出力",
  "anetLink.sessions.transcript.entry.outputHidden": "出力は共有されていません",
  "anetLink.sessions.transcript.entry.outputHiddenHint":
    "ANet Inbox がツールの出力を共有するのは、スイッチ transcripts_tool_output がオンの場合のみです。",
  "anetLink.sessions.message.label": "セッションへのメッセージ",
  "anetLink.sessions.message.placeholderIdle": "セッションへのメッセージを入力",
  "anetLink.sessions.message.placeholderResume": "次のプロンプトを入力",
  "anetLink.sessions.message.idleNote": "セッションは現在ターンを実行していません。",
  "anetLink.sessions.message.idleHint":
    "セッションが {computer} で次のターンを実行すると、ANet Inbox がメッセージを渡します。このコンピューターからセッションを続行するには、{computer} の ANet Inbox で resume スイッチがオンである必要があります。",
  "anetLink.sessions.resume.action": "{computer} で続行",
  "anetLink.sessions.resume.note": "このプロンプトでセッションの次のターンが始まります。",
  "anetLink.sessions.resume.hint":
    "{computer} の ANet Inbox がこのプロンプトでセッションをバックグラウンドで続行します。その実行の要求は所有者のデバイスに送られます。",
  "anetLink.sessions.resume.resumed": "セッションは {computer} で続行されています。",
  "anetLink.sessions.resume.input": "テキストを実行中のターンに渡しました。",
  "anetLink.sessions.resume.sent":
    "プロンプトを {computer} 宛てのキューに入れました。ANet Inbox が受け付けると、セッションはそこで続行されます。",
  "anetLink.sessions.resume.off":
    "{computer} の ANet Inbox は要求に応じたセッションの続行を許可していません。ルーティングポリシーの resume スイッチで有効になります。",
  "anetLink.sessions.resume.busy":
    "このセッションは {computer} のターミナルで使用中です。そちらで続行してください。",
  "anetLink.sessions.resume.unknown":
    "{computer} の ANet Inbox にはこのセッションが残っていません。",
  "anetLink.sessions.resume.refused": "ANet Inbox はプロンプトを受け付けませんでした ({reason})。",
  "anetLink.tasks.nav": "タスク",
  "anetLink.tasksPage.description":
    "ANet Inbox が報告する、このコンピューターと所有者の他のコンピューター上の各エージェントのセッション、タスク、リクエストです。項目を選択すると会話が表示され、対応待ちのリクエストにそこで回答できます。",
  "anetLink.tasksPage.linkDescription":
    "各エージェントのセッション、タスク、リクエストはナビゲーションの「タスク」に一覧表示され、選択したセッションの会話もそこに表示されます。",
  "anetLink.tasksPage.open": "タスクを開く",
  "anetLink.tasksPage.waitingBadge": "対応待ちのリクエスト: {count}",
  "anetLink.tasksPage.offline": "ANet Inbox を利用できません。保存済みの会話ログを表示しています。",
  "anetLink.tasksPage.listLabel": "セッションとタスク",
  "anetLink.tasksPage.group.waiting": "あなたの対応待ち",
  "anetLink.tasksPage.group.working": "作業中",
  "anetLink.tasksPage.group.recent": "最近",
  "anetLink.tasksPage.back": "すべてのタスク",
  "anetLink.tasksPage.backToSession": "セッションに戻る",
  "anetLink.tasksPage.noSelection": "セッション、タスク、リクエストのいずれも選択されていません。",
  "anetLink.tasksPage.askClosed": "このリクエストは回答済みか、すでに対応待ちではありません。",
  "anetLink.logStore.title": "会話ログの保存",
  "anetLink.logStore.hint":
    "ANet One は、このコンピューターと所有者の他のコンピューターの会話ログ (セッション、ターン、簡易トランスクリプト、表示済みのツール詳細) のコピーをローカルに保存します。これによりセッションをすぐに開くことができ、コンピューターに接続できない間も閲覧できます。コピーはバックグラウンドで同期され、ANet One のデータディレクトリに保存され、このコンピューターの外に出ることはありません。各 ANet Inbox のトランスクリプト設定は引き続き適用され、トランスクリプトを共有しないコンピューターのログは保存も保持もされません。上限に達すると、最も長く更新されていないセッションから削除されます。「オフ」にすると保存と同期を停止し、保存済みのログを削除します。",
  "anetLink.logStore.file": "ファイル: {path}",
  "anetLink.logStore.limit": "保存の上限",
  "anetLink.logStore.limitOff": "オフ",
  "anetLink.logStore.off": "保存とバックグラウンド同期はオフです。",
  "anetLink.logStore.unavailable": "この接続では会話ログの保存を利用できません。",
  "anetLink.logStore.failed": "会話ログの保存先を開けませんでした。",
  "anetLink.logStore.usage": "保存済み: {used} / {limit} · セッション: {sessions}",
  "anetLink.logStore.clear": "保存済みログを消去",
  "anetLink.logStore.clearTitle": "保存済みの会話ログを消去",
  "anetLink.logStore.clearDescription":
    "このコンピューターに保存されたすべての会話ログを削除します。保存がオンのままであれば、ANet Inbox から再び同期されます。",
  "anetLink.logStore.clearConfirm": "消去",
  "anetLink.logStore.cancel": "キャンセル",
  "anetLink.logStore.cleared": "保存済みの会話ログを消去しました。",
  "anetLink.logStore.clearRefused":
    "保存済みログは、それを保持するコンピューター上でのみ消去できます。",
  "anetLink.logStore.clearFailed": "保存済みログを消去できませんでした。",
  "anetLink.logStore.readOnly":
    "保存上限の変更と保存済みログの消去は、ログを保持するコンピューター上でのみ行えます。",
  "anetLink.approvals.invisibleCharacters":
    "このコマンドには不可視の文字または文字の方向を変える文字が含まれており、枠付きのコードで表示しています。回答する前に確認してください。",
};

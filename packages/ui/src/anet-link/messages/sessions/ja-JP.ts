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
  "anetLink.sessions.tab.turns": "ターン",
  "anetLink.sessions.tab.conversation": "会話",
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
};

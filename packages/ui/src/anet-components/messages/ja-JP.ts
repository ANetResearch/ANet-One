/** Agent connections card (specs/anet-components.md, "Agent connections"), Japanese copy. Keys match en-US.ts. */
export const anetAgentConnectionsMessagesJaJP: Record<string, string> = {
  "anetComponents.agents.title": "エージェント接続",
  "anetComponents.agents.description":
    "このコンピューターの Claude Code を ANet Inbox に接続します。自動的にインストールされるものはありません。各変更は全内容が表示され、確認後にのみ適用されます。",
  "anetComponents.agents.loading": "エージェント接続を読み取っています",
  "anetComponents.agents.planning": "変更を準備しています",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox がインストールされていません。エージェントを接続するには、ANet コンポーネントで ANet Inbox をインストールしてください。",
  "anetComponents.agents.availability.inbox-too-old":
    "インストールされている ANet Inbox はエージェント接続に対応していません。ANet Inbox をバージョン 0.2.0 以降に更新してください。",
  "anetComponents.agents.availability.failed": "エージェント接続を読み取れませんでした。{detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}（場所: {path}）。",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code（場所: {path}）。",
  "anetComponents.agents.claude.missing":
    "このコンピューターで Claude Code が見つかりませんでした。この場合でも、Claude Code 用の設定は準備できます。",
  "anetComponents.agents.settings.error": "設定ファイル {path} を読み取れませんでした: {detail}",
  "anetComponents.agents.binaryMissing":
    "インストールされているフックが、存在しなくなったプログラムを呼び出しています。フックを更新して修復してください。",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox が実行されていません。実行されるまで、Claude Code はターミナルで確認を求めます。",
  "anetComponents.agents.switch.decisions": "ペアリング済みのデバイスで決定",
  "anetComponents.agents.switch.decisions.description":
    "Claude Code の権限リクエスト、質問、プランの承認は、ペアリング済みのデバイスに送信されます。回答がない場合、Claude Code はターミナルで確認を求めます。",
  "anetComponents.agents.switch.progress": "進捗とメッセージ",
  "anetComponents.agents.switch.progress.description":
    "Claude Code セッションの各ターンは、マイルストーンと結果を含むタスクとなり、所有者からのメッセージはセッションに届きます。",
  "anetComponents.agents.switch.tools": "エージェント用のツール",
  "anetComponents.agents.switch.tools.description":
    "Claude Code に ANet Inbox MCP サーバーを登録し、エージェント自身が通知の送信、質問、タスクの報告を行えるようにします。",
  "anetComponents.agents.partial": "一部インストール済み",
  "anetComponents.agents.update.description":
    "インストールされている接続は、このバージョンの ANet Inbox の接続と異なります。",
  "anetComponents.agents.update.hooks": "フックを更新",
  "anetComponents.agents.update.mcp": "MCP の登録を更新",
  "anetComponents.agents.confirm.title.hooksInstall": "ANet Inbox のフックをインストール",
  "anetComponents.agents.confirm.title.hooksUninstall": "ANet Inbox のフックを削除",
  "anetComponents.agents.confirm.title.hooksUpdate": "ANet Inbox のフックを更新",
  "anetComponents.agents.confirm.title.mcpInstall": "ANet Inbox MCP サーバーを登録",
  "anetComponents.agents.confirm.title.mcpUninstall": "ANet Inbox MCP サーバーを削除",
  "anetComponents.agents.confirm.title.mcpUpdate": "ANet Inbox MCP サーバーを更新",
  "anetComponents.agents.confirm.description":
    "以下は ANet Inbox が報告した正確な変更内容です。その他のエントリと設定はすべて保持されます。",
  "anetComponents.agents.confirm.replanned":
    "変更の準備後にファイルが変更されたため、何も適用されていません。以下が新しい変更内容です。",
  "anetComponents.agents.confirm.apply": "変更を適用",
  "anetComponents.agents.change.file": "ファイル",
  "anetComponents.agents.change.profiles": "プロファイル",
  "anetComponents.agents.change.scope": "スコープ",
  "anetComponents.agents.change.backup": "現在のファイルのコピーが同じフォルダーに保持されます。",
  "anetComponents.agents.change.nothing": "変更はありません。構成はすでに要求どおりです。",
  "anetComponents.agents.change.remove": "削除するエントリ: {count}",
  "anetComponents.agents.change.add": "追加するエントリ: {count}",
  "anetComponents.agents.change.run": "実行するコマンド: {count}",
  "anetComponents.agents.change.entry": "プロファイル {profile}、制限時間 {timeout} 秒",
  "anetComponents.agents.change.async": "バックグラウンドで実行",
  "anetComponents.agents.outcome.done": "変更を適用しました。",
  "anetComponents.agents.outcome.failed": "変更は適用されませんでした。{detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox はこの変更を実行できません。{detail}",
  "anetComponents.agents.outcome.busy": "別の変更が進行中です。完了後に再試行してください。",
};

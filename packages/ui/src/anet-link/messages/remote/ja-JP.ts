/** Japanese copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesJaJP: Record<string, string> = {
  "anetLink.section.computers": "コンピューター",

  "anetLink.computers.title": "他のコンピューター",
  "anetLink.computers.description":
    "このコンピューターが ANet Inbox に参加しているコンピューターです。そのエージェントのタスクは「タスク」に、リクエストは「承認待ちのリクエスト」に表示されます。各コンピューターの ANet Inbox が自身のリクエストを決定します。",
  "anetLink.computers.loading": "他のコンピューターを読み込んでいます",
  "anetLink.computers.offline": "ANet Inbox を利用できません。他のコンピューターを読み取れません。",
  "anetLink.computers.unsupported":
    "他のコンピューターには ANet Inbox 0.3.0 以降が必要です。インストールされているバージョンでは提供されていません。",
  "anetLink.computers.empty": "このコンピューターは他のコンピューターに参加していません。",
  "anetLink.computers.readOnly":
    "コンピューターの追加、確認、削除はコンピューター本体で行います。一覧は参照用に表示しています。",
  "anetLink.computers.add": "コンピューターを追加",
  "anetLink.computers.kind.own": "自分のコンピューター",
  "anetLink.computers.kind.peer": "他の人のコンピューター",
  "anetLink.computers.openTasks": "未完了のタスク: {count}",
  "anetLink.computers.waiting": "決定待ち: {count}",
  "anetLink.computers.joinedAt": "{time}に参加",
  "anetLink.computers.ownAid": "このコンピューターの AID",
  "anetLink.computers.copyAid": "AID をコピー",
  "anetLink.computers.aidCopied": "AID をコピーしました",
  "anetLink.computers.copyCommands": "コマンドをコピー",
  "anetLink.computers.commandsCopied": "コマンドをコピーしました",
  "anetLink.computers.check": "確認",
  "anetLink.computers.checkHint":
    "コンピューターに接続し、このコンピューターを契約 1.1 のコンピューターとして宣言します。",
  "anetLink.computers.checking": "コンピューターに接続しています。最大 20 秒かかることがあります。",
  "anetLink.computers.checked": "接続可能: ANet Inbox {version}、契約 {contract}。",
  "anetLink.computers.registered":
    "このコンピューターは相手側に契約 {contract} で登録されています。",
  "anetLink.computers.unknownValue": "記載なし",
  "anetLink.computers.refresh": "タスクを更新",
  "anetLink.computers.refreshing":
    "コンピューターのタスクを読み取っています。最大 20 秒かかることがあります。",
  "anetLink.computers.refreshed": "読み取ったタスク: {count}。",
  "anetLink.computers.remove": "削除",
  "anetLink.computers.removeConfirm.title": "{name} を削除しますか",
  "anetLink.computers.removeConfirm.description":
    "このコンピューターは {name} のデバイスグループから離れます。このコンピューターが保持する {name} のタスクと会話の写しは削除され、まだ届いていない回答とメッセージは取り消されます。{name} 側で削除されるまで、{name} はこのコンピューターをグループに残します。",
  "anetLink.computers.removeConfirm.keep": "残す",
  "anetLink.computers.removeConfirm.action": "コンピューターを削除",
  "anetLink.computers.removed": "{name} を削除しました。",
  "anetLink.computers.actionFailed": "操作を完了できませんでした。もう一度お試しください。",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox はペアリングテキストを受け付けませんでした。形式が正しくないか、このコンピューターのものです。",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox は AID を受け付けませんでした。形式が正しくないか、このコンピューターのものです。",
  "anetLink.computers.refusal.no_window":
    "ペアリングウィンドウは閉じています。もう一方のコンピューターで anet-inbox pair を再度実行してください。",
  "anetLink.computers.refusal.node_unavailable":
    "このコンピューターの anet ノードが動作していません。",
  "anetLink.computers.refusal.node_refused":
    "このコンピューターの anet ノードがもう一方のコンピューターを受け付けませんでした。",
  "anetLink.computers.refusal.timeout":
    "もう一方のコンピューターが 20 秒以内に応答しませんでした。その anet ノードと ANet Inbox が動作していることを確認してください。",
  "anetLink.computers.refusal.unreachable":
    "もう一方のコンピューターに接続できません。その anet ノードと ANet Inbox が動作していることを確認してください。",
  "anetLink.computers.refusal.refused":
    "もう一方のコンピューターが拒否しました。ペアリングテキストはペアリングウィンドウが開いている間だけ受け付けられます。",
  "anetLink.computers.refusal.unknown_request":
    "このコンピューターはそのコンピューターに属していません。",
  "anetLink.computers.refusal.unsupported":
    "インストールされている ANet Inbox はこの機能を提供していません。",
  "anetLink.computers.refusal.remote_read_only": "この項目はコンピューター本体で変更できます。",
  "anetLink.computers.refusal.other": "ANet Inbox がリクエストを拒否しました（{reason}）。",

  "anetLink.computers.addDialog.description":
    "このコンピューターはもう一方のコンピューターの ANet Inbox に参加し、そのエージェントのタスクとリクエストを表示します。",
  "anetLink.computers.addDialog.own": "自分のコンピューター",
  "anetLink.computers.addDialog.peer": "他の人のコンピューター",
  "anetLink.computers.addDialog.install.title":
    "1. もう一方のコンピューターに ANet Inbox をインストール",
  "anetLink.computers.addDialog.install.text":
    "ANet One のない Linux コンピューターでは、以下のコマンドでインストールスクリプトとリリースのチェックサムファイルをダウンロードし、スクリプトをチェックサムで確認し、内容を表示してから実行します。確認結果が OK の場合にのみ続行してください。スクリプトはダウンロードするプログラムを同じ方法で検証し、インストールの前に確認を求めます。このコンピューターには、初期化済みで動作中のバージョン 0.3.9 以降の anet ノードが必要です。",
  "anetLink.computers.addDialog.install.setup":
    "続いて、ノードに ANet Inbox を宣言し、ログイン時に起動するよう設定します:",
  "anetLink.computers.addDialog.install.withANetOne":
    "ANet One のあるコンピューターでは、ANet Inbox は ANet ページの「コンポーネント」からインストールします。",
  "anetLink.computers.addDialog.pair.title":
    "2. もう一方のコンピューターでペアリングテキストを表示",
  "anetLink.computers.addDialog.pair.text":
    "このコマンドは 3 分間のペアリングウィンドウを開き、ペアリングテキストを出力します。--minutes 10 を付けるとウィンドウは 10 分間開いたままになります。",
  "anetLink.computers.addDialog.paste.title": "3. ペアリングテキストを貼り付け",
  "anetLink.computers.addDialog.paste.label": "ペアリングテキスト",
  "anetLink.computers.addDialog.problem.format": "ANet Inbox のペアリングテキストではありません。",
  "anetLink.computers.addDialog.problem.expired":
    "ペアリングウィンドウは閉じています。もう一方のコンピューターで anet-inbox pair を再度実行してください。",
  "anetLink.computers.addDialog.problem.own": "このコンピューター自身のペアリングテキストです。",
  "anetLink.computers.addDialog.confirm.title": "参加するコンピューター",
  "anetLink.computers.addDialog.confirm.name": "名前",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "名前の指定なし",
  "anetLink.computers.addDialog.confirm.remaining": "ペアリングウィンドウは{time}に閉じます。",
  "anetLink.computers.addDialog.confirm.compare":
    "参加する前に、名前と AID をもう一方のコンピューターの表示と照合してください。",
  "anetLink.computers.addDialog.confirm.already":
    "このコンピューターはすでに {name} に属しています。再度参加するとメンバーシップが更新されます。",
  "anetLink.computers.addDialog.join": "参加",
  "anetLink.computers.addDialog.joining": "参加しています",
  "anetLink.computers.joined": "このコンピューターは {name} に参加しました。",
  "anetLink.computers.addDialog.peer.text":
    "他の人は協力者の許可によって、このコンピューターが自分のコンピューター上の指定したスレッドのエージェントと協力できるようにできます。このコンピューターの AID を相手に伝えてください。許可が作成されたら、相手のコンピューターの AID と名前を入力します。",
  "anetLink.computers.addDialog.peer.aid": "もう一方のコンピューターの AID",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID は 59 文字で、bafy で始まります。",
  "anetLink.computers.addDialog.peer.aidOwn": "このコンピューター自身の AID です。",
  "anetLink.computers.addDialog.peer.aidAlready":
    "このコンピューターはこの AID で {name} をすでに登録しています。",
  "anetLink.computers.addDialog.peer.name": "名前",
  "anetLink.computers.addDialog.peer.nameInvalid": "名前は 1 から 32 バイトです。",
  "anetLink.computers.addDialog.peer.limits":
    "他の人のコンピューターのリクエストは、ここでは低リスクのものを 1 回限りでのみ許可できます。このコンピューターが何を見て何をできるかは、相手の ANet Inbox が決定します。",
  "anetLink.computers.addDialog.peer.add": "コンピューターを追加",
  "anetLink.computers.addDialog.peer.added": "{name} を追加しました。",
};

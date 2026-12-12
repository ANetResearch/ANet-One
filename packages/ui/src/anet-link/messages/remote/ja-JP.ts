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

  "anetLink.approvals.peerLowRiskOnly":
    "このリクエストは他の人のコンピューターからのものです。許可できるのは低リスクのリクエストのみで、1 回限りです。",
  "anetLink.remoteTasks.filter.label": "コンピューター",
  "anetLink.remoteTasks.filter.all": "すべてのコンピューター",
  "anetLink.remoteTasks.filter.this": "このコンピューター",
  "anetLink.remoteTasks.unsupported":
    "他のコンピューターのタスクには ANet Inbox 0.3.0 以降が必要です。インストールされているバージョンでは提供されていません。",
  "anetLink.remoteTasks.newTask": "新しいタスク",
  "anetLink.remoteTasks.newTask.title": "他のコンピューターで新しいタスク",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox は選択したコンピューターにタスクを届け、そのスレッドを担当するエージェントが引き受けます。そのコンピューターが報告すると、タスクがこの一覧に表示されます。",
  "anetLink.remoteTasks.newTask.computer": "コンピューター",
  "anetLink.remoteTasks.newTask.peerNote":
    "他の人のコンピューターは、所有者がこのコンピューターにタスクの送信を許可したスレッドでのみ新しいタスクを受け付けます。",
  "anetLink.remoteTasks.newTask.thread": "スレッド",
  "anetLink.remoteTasks.newTask.threadHint":
    "空欄の場合はそのコンピューターの既定のスレッドを使用します。",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "スレッド名は 1 から 32 文字で、英字、数字、. _ : - を使用できます",
  "anetLink.remoteTasks.newTask.text": "タスク",
  "anetLink.remoteTasks.newTask.submit": "タスクを送信",
  "anetLink.remoteTasks.newTask.sending": "送信しています",
  "anetLink.remoteTasks.newTask.sent": "タスクを {computer} 宛てのキューに入れました。",
  "anetLink.remoteTasks.detail.reading":
    "{computer} からタスクを読み取っています。最大 20 秒かかることがあります。",
  "anetLink.remoteTasks.detail.readAgain": "{computer} から再度読み取る",
  "anetLink.remoteTasks.detail.copyShown": "表示しているのは最後に受信した写しです。",
  "anetLink.remoteTasks.detail.noCopy": "このコンピューターにはこのタスクの写しがありません。",
  "anetLink.remoteTasks.detail.missing":
    "このコンピューターにはこのタスクの写しがなく、もう一方のコンピューターにも記載されていません。",
  "anetLink.remoteTasks.ask.answering": "回答を送信しました。{computer} の確認を待っています。",
  "anetLink.remoteTasks.ask.answered": "{computer} が回答を受け付けました。",
  "anetLink.remoteTasks.ask.expired": "リクエストの有効期限が切れました。",
  "anetLink.remoteTasks.ask.refused":
    "{computer} はこのコンピューターからの回答を受け付けなくなりました。",
  "anetLink.remoteTasks.ask.closed": "他の場所で決定または取り下げられました。",
  "anetLink.remoteTasks.ask.closedBy": "{device} で決定されました。",
  "anetLink.remoteTasks.ownerElsewhere": "所有者の別のデバイスから送信",
  "anetLink.remoteTasks.sent.sent": "{computer} 宛てのキューに追加済み",
  "anetLink.remoteTasks.sent.delivered": "{computer} に配信済み",
  "anetLink.remoteTasks.sent.refused": "{computer} が拒否",
  "anetLink.remoteTasks.sent.failed": "{computer} に配信できませんでした",
  "anetLink.remoteTasks.sent.cancel": "キャンセルを要求しました",
  "anetLink.remoteTasks.message.queued": "メッセージを {computer} 宛てのキューに入れました。",
  "anetLink.remoteTasks.cancel.queued": "キャンセル要求を {computer} 宛てのキューに入れました。",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox は {computer} にタスクのキャンセルを求めます。そのコンピューターが要求を受け付けると、そちらのエージェントは停止します。",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox はこのタスクまたはコンピューターを認識していません。",
  "anetLink.remoteTasks.refusal.not_owner":
    "もう一方のコンピューターは、このコンピューターからのこの操作を受け付けません。",
  "anetLink.remoteTasks.refusal.task_ended":
    "タスクは終了しており、もう一方のコンピューターは後続のタスクを開始しません。",
  "anetLink.remoteTasks.refusal.timeout":
    "もう一方のコンピューターが 20 秒以内に応答しませんでした。",
  "anetLink.remoteTasks.refusal.unreachable": "もう一方のコンピューターに接続できません。",
  "anetLink.remoteTasks.refusal.refused": "もう一方のコンピューターがリクエストを拒否しました。",
  "anetLink.remoteTasks.refusal.node_unavailable":
    "このコンピューターの anet ノードが動作していません。",
  "anetLink.remoteTasks.refusal.bad_text": "テキストが空です。",
  "anetLink.remoteTasks.refusal.unsupported":
    "インストールされている ANet Inbox はこの機能を提供していません。",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox がリクエストを拒否しました（{reason}）。",

  "anetLink.section.collaborators": "協力者",
  "anetLink.collaborators.title": "協力者",
  "anetLink.collaborators.description":
    "協力者の許可により、他の人のコンピューターがこのコンピューター上の指定したスレッドのエージェントと協力できます。タスクの閲覧、低リスクのリクエストへの 1 回限りの回答、タスクへのメッセージ送信、新しいタスクの送信が可能です。許可は最長 30 日で終了し、いつでも取り消せます。",
  "anetLink.collaborators.unsupported":
    "協力者には ANet Inbox 0.3.0 以降が必要です。インストールされているバージョンでは提供されていません。",
  "anetLink.collaborators.offline": "ANet Inbox を利用できません。協力者を読み取れません。",
  "anetLink.collaborators.loading": "協力者を読み込んでいます",
  "anetLink.collaborators.readOnly":
    "許可の作成と取り消しはコンピューター本体で行います。一覧は参照用に表示しています。",
  "anetLink.collaborators.theirSide.title": "協力者のコンピューターで",
  "anetLink.collaborators.theirSide.text":
    "協力者はこのコンピューターを他の人のコンピューターとして追加します。ANet One では ANet > コンピューター > コンピューターを追加 でこのコンピューターの AID を入力し、ANet Inbox のみの場合は次のコマンドを実行します。",
  "anetLink.collaborators.add": "協力者を追加",
  "anetLink.collaborators.showAll": "すべて表示",
  "anetLink.collaborators.empty": "有効な協力者の許可はありません。",
  "anetLink.collaborators.emptyAll": "このコンピューターは協力者の許可を作成していません。",
  "anetLink.collaborators.threads": "スレッド",
  "anetLink.collaborators.mayList": "許可: {may}",
  "anetLink.collaborators.may.view": "タスクの閲覧",
  "anetLink.collaborators.may.answer": "リクエストへの回答",
  "anetLink.collaborators.may.message": "メッセージの送信",
  "anetLink.collaborators.may.submit": "新しいタスクの送信",
  "anetLink.collaborators.may.other": "その他",
  "anetLink.collaborators.mayHint.view":
    "これらのスレッドのタスク、保留中のリクエスト、メッセージ。",
  "anetLink.collaborators.mayHint.answer": "低リスクのリクエストのみ、各 1 回限り。",
  "anetLink.collaborators.mayHint.message":
    "タスクへのメッセージ。エージェントは協力者の発言として受け取ります。",
  "anetLink.collaborators.mayHint.submit":
    "これらのスレッドの新しいタスク。協力者はそのタスクを取り消すこともできます。",
  "anetLink.collaborators.state.active": "{time}まで有効",
  "anetLink.collaborators.state.expired": "{time}に期限切れ",
  "anetLink.collaborators.state.revoked": "{time}に取り消し",
  "anetLink.collaborators.revoke": "取り消す",
  "anetLink.collaborators.revokeConfirm.title": "{name} の許可を取り消しますか",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} はこれらのスレッドを閲覧、操作できなくなります。{name} 宛てに待機中の配信は取り下げられ、他の許可が必要としない場合、{name} のコンピューターは anet ノードの許可リストから外れます。",
  "anetLink.collaborators.revokeConfirm.keep": "残す",
  "anetLink.collaborators.revokeConfirm.action": "許可を取り消す",
  "anetLink.collaborators.revoked": "{name} の許可を取り消しました。",
  "anetLink.collaborators.created": "{name} の許可が有効になりました。",
  "anetLink.collaborators.actionFailed": "操作を完了できませんでした。もう一度お試しください。",
  "anetLink.collaborators.form.title": "協力者を追加",
  "anetLink.collaborators.form.description":
    "許可は指定したスレッドにのみ適用されます。許可が有効な間、協力者のコンピューターはこのコンピューターの anet ノードの許可リストに含まれます。",
  "anetLink.collaborators.form.aid": "協力者のコンピューターの AID",
  "anetLink.collaborators.form.label": "協力者の名前",
  "anetLink.collaborators.form.threads": "スレッド",
  "anetLink.collaborators.form.threadsHint":
    "1 から 16 個のスレッド名をコンマまたは空白で区切って入力します（例: claude:anet-card）。各名前は 1 から 32 文字で、英字、数字、. _ : - を使用できます",
  "anetLink.collaborators.form.may": "権限",
  "anetLink.collaborators.form.days": "期間",
  "anetLink.collaborators.form.duration.1": "1 日",
  "anetLink.collaborators.form.duration.7": "7 日",
  "anetLink.collaborators.form.duration.14": "14 日",
  "anetLink.collaborators.form.duration.30": "30 日",
  "anetLink.collaborators.form.limits":
    "協力者が許可できるのは低リスクのリクエストのみで、1 回限りです。それ以上のリスクのリクエストは所有者が決定します。",
  "anetLink.collaborators.form.create": "許可を作成",
  "anetLink.collaborators.form.creating": "作成しています",
  "anetLink.collaborators.problem.aid": "AID は 59 文字で、bafy で始まります。",
  "anetLink.collaborators.problem.aid_own": "このコンピューターの AID です。",
  "anetLink.collaborators.problem.aid_device":
    "この AID は所有者のデバイスグループのデバイスのもので、許可は不要です。",
  "anetLink.collaborators.problem.label": "名前は必須です。",
  "anetLink.collaborators.problem.thread":
    "{thread} はスレッド名ではありません。スレッド名は 1 から 32 文字で、英字、数字、. _ : - を使用できます",
  "anetLink.collaborators.problem.threads": "許可には 1 から 16 個のスレッドを指定します。",
  "anetLink.collaborators.problem.may": "少なくとも 1 つの権限が必要です。",
  "anetLink.collaborators.problem.duration": "許可の期間は 1 から 30 日です。",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox は許可を受け付けませんでした。",
  "anetLink.collaborators.refusal.node_unavailable":
    "このコンピューターの anet ノードが動作していません。",
  "anetLink.collaborators.refusal.node_refused":
    "このコンピューターの anet ノードが協力者のコンピューターを受け付けませんでした。",
  "anetLink.collaborators.refusal.unknown_request": "この許可はすでに有効ではありません。",
  "anetLink.collaborators.refusal.unsupported":
    "インストールされている ANet Inbox は協力者の機能を提供していません。",
  "anetLink.collaborators.refusal.remote_read_only":
    "許可の作成と取り消しはコンピューター本体で行います。",
  "anetLink.collaborators.refusal.other": "ANet Inbox がリクエストを拒否しました（{reason}）。",
};

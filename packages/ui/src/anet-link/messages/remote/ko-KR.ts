/** Korean copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesKoKR: Record<string, string> = {
  "anetLink.section.computers": "컴퓨터",

  "anetLink.computers.title": "다른 컴퓨터",
  "anetLink.computers.description":
    "이 컴퓨터가 ANet Inbox에 참여한 컴퓨터입니다. 해당 에이전트의 작업은 작업 섹션에, 요청은 승인 대기 요청에 표시됩니다. 각 컴퓨터의 ANet Inbox가 자신의 요청을 결정합니다.",
  "anetLink.computers.loading": "다른 컴퓨터를 불러오는 중",
  "anetLink.computers.offline": "ANet Inbox를 사용할 수 없습니다. 다른 컴퓨터를 읽을 수 없습니다.",
  "anetLink.computers.unsupported":
    "다른 컴퓨터 기능에는 ANet Inbox 0.3.0 이상이 필요합니다. 설치된 버전은 이 기능을 제공하지 않습니다.",
  "anetLink.computers.empty": "이 컴퓨터는 다른 컴퓨터에 참여하지 않았습니다.",
  "anetLink.computers.readOnly":
    "컴퓨터의 추가, 확인, 제거는 컴퓨터 자체에서 합니다. 목록은 참고용으로 표시됩니다.",
  "anetLink.computers.add": "컴퓨터 추가",
  "anetLink.computers.kind.own": "내 컴퓨터",
  "anetLink.computers.kind.peer": "다른 사람의 컴퓨터",
  "anetLink.computers.openTasks": "진행 중인 작업: {count}",
  "anetLink.computers.waiting": "결정 대기: {count}",
  "anetLink.computers.joinedAt": "{time} 참여",
  "anetLink.computers.ownAid": "이 컴퓨터의 AID",
  "anetLink.computers.copyAid": "AID 복사",
  "anetLink.computers.aidCopied": "AID를 복사했습니다",
  "anetLink.computers.copyCommands": "명령 복사",
  "anetLink.computers.commandsCopied": "명령을 복사했습니다",
  "anetLink.computers.check": "확인",
  "anetLink.computers.checkHint": "컴퓨터에 연결하고 이 컴퓨터를 계약 1.1의 컴퓨터로 선언합니다.",
  "anetLink.computers.checking": "컴퓨터에 연결하는 중입니다. 최대 20초가 걸릴 수 있습니다.",
  "anetLink.computers.checked": "연결 가능: ANet Inbox {version}, 계약 {contract}.",
  "anetLink.computers.registered": "이 컴퓨터는 상대 측에 계약 {contract}(으)로 등록되어 있습니다.",
  "anetLink.computers.unknownValue": "명시되지 않음",
  "anetLink.computers.refresh": "작업 새로 고침",
  "anetLink.computers.refreshing": "컴퓨터의 작업을 읽는 중입니다. 최대 20초가 걸릴 수 있습니다.",
  "anetLink.computers.refreshed": "읽은 작업: {count}.",
  "anetLink.computers.remove": "제거",
  "anetLink.computers.removeConfirm.title": "{name}을(를) 제거하시겠습니까?",
  "anetLink.computers.removeConfirm.description":
    "이 컴퓨터는 {name}의 기기 그룹에서 나갑니다. 이 컴퓨터에 있는 {name}의 작업과 대화 사본은 삭제되며, 아직 전달되지 않은 답변과 메시지는 철회됩니다. {name}은(는) 그쪽에서 제거될 때까지 이 컴퓨터를 그룹에 유지합니다.",
  "anetLink.computers.removeConfirm.keep": "유지",
  "anetLink.computers.removeConfirm.action": "컴퓨터 제거",
  "anetLink.computers.removed": "{name}을(를) 제거했습니다.",
  "anetLink.computers.actionFailed": "작업을 완료하지 못했습니다. 다시 시도하십시오.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox가 페어링 텍스트를 받아들이지 않았습니다. 형식이 잘못되었거나 이 컴퓨터의 텍스트입니다.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox가 AID를 받아들이지 않았습니다. 형식이 잘못되었거나 이 컴퓨터의 AID입니다.",
  "anetLink.computers.refusal.no_window":
    "페어링 창이 닫혔습니다. 다른 컴퓨터에서 anet-inbox pair를 다시 실행하십시오.",
  "anetLink.computers.refusal.node_unavailable": "이 컴퓨터의 anet 노드가 실행 중이 아닙니다.",
  "anetLink.computers.refusal.node_refused":
    "이 컴퓨터의 anet 노드가 다른 컴퓨터를 받아들이지 않았습니다.",
  "anetLink.computers.refusal.timeout":
    "다른 컴퓨터가 20초 안에 응답하지 않았습니다. 그 컴퓨터의 anet 노드와 ANet Inbox가 실행 중인지 확인하십시오.",
  "anetLink.computers.refusal.unreachable":
    "다른 컴퓨터에 연결할 수 없습니다. 그 컴퓨터의 anet 노드와 ANet Inbox가 실행 중인지 확인하십시오.",
  "anetLink.computers.refusal.refused":
    "다른 컴퓨터가 거부했습니다. 페어링 텍스트는 페어링 창이 열려 있는 동안에만 받아들여집니다.",
  "anetLink.computers.refusal.unknown_request": "이 컴퓨터는 더 이상 그 컴퓨터에 속하지 않습니다.",
  "anetLink.computers.refusal.unsupported": "설치된 ANet Inbox는 이 기능을 제공하지 않습니다.",
  "anetLink.computers.refusal.remote_read_only": "이 항목은 컴퓨터 자체에서 변경할 수 있습니다.",
  "anetLink.computers.refusal.other": "ANet Inbox가 요청을 거부했습니다({reason}).",

  "anetLink.computers.addDialog.description":
    "이 컴퓨터가 다른 컴퓨터의 ANet Inbox에 참여한 뒤 그 에이전트의 작업과 요청을 표시합니다.",
  "anetLink.computers.addDialog.own": "내 컴퓨터",
  "anetLink.computers.addDialog.peer": "다른 사람의 컴퓨터",
  "anetLink.computers.addDialog.install.title": "1. 다른 컴퓨터에 ANet Inbox 설치",
  "anetLink.computers.addDialog.install.text":
    "ANet One이 없는 Linux 컴퓨터에서는 다음 명령으로 설치 스크립트와 릴리스의 체크섬 파일을 내려받고, 스크립트를 체크섬으로 확인하고, 내용을 표시한 뒤 실행합니다. 확인 결과가 OK일 때만 계속하십시오. 스크립트는 내려받는 프로그램을 같은 방식으로 검증하며 설치하기 전에 확인을 요청합니다. 이 컴퓨터에는 초기화되어 실행 중인 anet 노드 0.3.9 이상이 필요합니다.",
  "anetLink.computers.addDialog.install.setup":
    "그런 다음 노드에 ANet Inbox를 선언하고 로그인 시 시작되도록 합니다.",
  "anetLink.computers.addDialog.install.withANetOne":
    "ANet One이 있는 컴퓨터에서는 ANet 페이지의 구성 요소 섹션에서 ANet Inbox를 설치합니다.",
  "anetLink.computers.addDialog.pair.title": "2. 다른 컴퓨터에서 페어링 텍스트 표시",
  "anetLink.computers.addDialog.pair.text":
    "이 명령은 3분 동안 페어링 창을 열고 페어링 텍스트를 출력합니다. --minutes 10을 사용하면 창이 10분 동안 열려 있습니다.",
  "anetLink.computers.addDialog.paste.title": "3. 페어링 텍스트 붙여 넣기",
  "anetLink.computers.addDialog.paste.label": "페어링 텍스트",
  "anetLink.computers.addDialog.problem.format": "ANet Inbox 페어링 텍스트가 아닙니다.",
  "anetLink.computers.addDialog.problem.expired":
    "페어링 창이 닫혔습니다. 다른 컴퓨터에서 anet-inbox pair를 다시 실행하십시오.",
  "anetLink.computers.addDialog.problem.own": "이 컴퓨터 자신의 페어링 텍스트입니다.",
  "anetLink.computers.addDialog.confirm.title": "참여할 컴퓨터",
  "anetLink.computers.addDialog.confirm.name": "이름",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "이름 없음",
  "anetLink.computers.addDialog.confirm.remaining": "페어링 창은 {time} 닫힙니다.",
  "anetLink.computers.addDialog.confirm.compare":
    "참여하기 전에 이름과 AID를 다른 컴퓨터에 표시된 내용과 대조하십시오.",
  "anetLink.computers.addDialog.confirm.already":
    "이 컴퓨터는 이미 {name}에 속해 있습니다. 다시 참여하면 멤버십이 갱신됩니다.",
  "anetLink.computers.addDialog.join": "참여",
  "anetLink.computers.addDialog.joining": "참여하는 중",
  "anetLink.computers.joined": "이 컴퓨터가 {name}에 참여했습니다.",
  "anetLink.computers.addDialog.peer.text":
    "다른 사람은 협업자 권한 부여를 통해 이 컴퓨터가 자신의 컴퓨터에서 지정한 스레드의 에이전트와 협업하도록 할 수 있습니다. 이 컴퓨터의 AID를 상대에게 전달하십시오. 권한 부여가 완료되면 상대 컴퓨터의 AID와 이름을 입력합니다.",
  "anetLink.computers.addDialog.peer.aid": "다른 컴퓨터의 AID",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID는 59자이며 bafy로 시작합니다.",
  "anetLink.computers.addDialog.peer.aidOwn": "이 컴퓨터 자신의 AID입니다.",
  "anetLink.computers.addDialog.peer.aidAlready":
    "이 컴퓨터는 이미 이 AID로 {name}을(를) 등록해 두었습니다.",
  "anetLink.computers.addDialog.peer.name": "이름",
  "anetLink.computers.addDialog.peer.nameInvalid": "이름은 1~32바이트입니다.",
  "anetLink.computers.addDialog.peer.limits":
    "다른 사람의 컴퓨터에서 온 요청은 여기에서 낮은 위험의 요청만 한 번에 한해 허용할 수 있습니다. 이 컴퓨터가 보고 할 수 있는 것은 상대의 ANet Inbox가 결정합니다.",
  "anetLink.computers.addDialog.peer.add": "컴퓨터 추가",
  "anetLink.computers.addDialog.peer.added": "{name}을(를) 추가했습니다.",

  "anetLink.approvals.peerLowRiskOnly":
    "이 요청은 다른 사람의 컴퓨터에서 왔습니다. 저위험 요청만 허용할 수 있으며 1회에 한합니다.",
  "anetLink.remoteTasks.filter.label": "컴퓨터",
  "anetLink.remoteTasks.filter.all": "모든 컴퓨터",
  "anetLink.remoteTasks.filter.this": "이 컴퓨터",
  "anetLink.remoteTasks.unsupported":
    "다른 컴퓨터의 작업에는 ANet Inbox 0.3.0 이상이 필요합니다. 설치된 버전은 이를 제공하지 않습니다.",
  "anetLink.remoteTasks.newTask": "새 작업",
  "anetLink.remoteTasks.newTask.title": "다른 컴퓨터의 새 작업",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox는 선택한 컴퓨터에 작업을 전달하고, 해당 스레드를 담당하는 에이전트가 작업을 맡습니다. 그 컴퓨터가 보고하면 작업이 이 목록에 표시됩니다.",
  "anetLink.remoteTasks.newTask.computer": "컴퓨터",
  "anetLink.remoteTasks.newTask.peerNote":
    "다른 사람의 컴퓨터는 소유자가 이 컴퓨터에 작업 제출을 허용한 스레드에서만 새 작업을 받습니다.",
  "anetLink.remoteTasks.newTask.thread": "스레드",
  "anetLink.remoteTasks.newTask.threadHint": "비워 두면 해당 컴퓨터의 기본 스레드를 사용합니다.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "스레드 이름은 1~32자이며 영문자, 숫자 및 . _ : - 를 사용할 수 있습니다",
  "anetLink.remoteTasks.newTask.text": "작업",
  "anetLink.remoteTasks.newTask.submit": "작업 보내기",
  "anetLink.remoteTasks.newTask.sending": "보내는 중",
  "anetLink.remoteTasks.newTask.sent": "작업을 {computer}로 보낼 대기열에 넣었습니다.",
  "anetLink.remoteTasks.detail.reading":
    "{computer}에서 작업을 읽는 중입니다. 최대 20초가 걸릴 수 있습니다.",
  "anetLink.remoteTasks.detail.readAgain": "{computer}에서 다시 읽기",
  "anetLink.remoteTasks.detail.copyShown": "표시된 내용은 마지막으로 받은 사본입니다.",
  "anetLink.remoteTasks.detail.noCopy": "이 컴퓨터에는 이 작업의 사본이 없습니다.",
  "anetLink.remoteTasks.detail.missing":
    "이 컴퓨터에는 이 작업의 사본이 없으며, 다른 컴퓨터도 이 작업을 표시하지 않습니다.",
  "anetLink.remoteTasks.ask.answering": "답변을 보냈습니다. {computer}의 확인을 기다리는 중입니다.",
  "anetLink.remoteTasks.ask.answered": "{computer}이(가) 답변을 수락했습니다.",
  "anetLink.remoteTasks.ask.expired": "요청이 만료되었습니다.",
  "anetLink.remoteTasks.ask.refused": "{computer}은(는) 더 이상 이 컴퓨터의 답변을 받지 않습니다.",
  "anetLink.remoteTasks.ask.closed": "다른 곳에서 결정되었거나 철회되었습니다.",
  "anetLink.remoteTasks.ask.closedBy": "{device}에서 결정되었습니다.",
  "anetLink.remoteTasks.ownerElsewhere": "소유자의 다른 기기에서 보냄",
  "anetLink.remoteTasks.sent.sent": "{computer}로 보낼 대기열에 있음",
  "anetLink.remoteTasks.sent.delivered": "{computer}에 전달됨",
  "anetLink.remoteTasks.sent.refused": "{computer}이(가) 거부함",
  "anetLink.remoteTasks.sent.failed": "{computer}에 전달되지 않음",
  "anetLink.remoteTasks.sent.cancel": "취소 요청됨",
  "anetLink.remoteTasks.message.queued": "메시지를 {computer}로 보낼 대기열에 넣었습니다.",
  "anetLink.remoteTasks.cancel.queued": "취소 요청을 {computer}로 보낼 대기열에 넣었습니다.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox가 {computer}에 작업 취소를 요청합니다. 그 컴퓨터가 요청을 수락하면 해당 에이전트가 중지됩니다.",
  "anetLink.remoteTasks.refusal.unknown_request":
    "ANet Inbox가 이 작업 또는 컴퓨터를 알지 못합니다.",
  "anetLink.remoteTasks.refusal.not_owner": "다른 컴퓨터가 이 컴퓨터의 이 작업을 받지 않습니다.",
  "anetLink.remoteTasks.refusal.task_ended":
    "작업이 끝났으며 다른 컴퓨터는 후속 작업을 시작하지 않습니다.",
  "anetLink.remoteTasks.refusal.timeout": "다른 컴퓨터가 20초 안에 응답하지 않았습니다.",
  "anetLink.remoteTasks.refusal.unreachable": "다른 컴퓨터에 연결할 수 없습니다.",
  "anetLink.remoteTasks.refusal.refused": "다른 컴퓨터가 요청을 거부했습니다.",
  "anetLink.remoteTasks.refusal.node_unavailable": "이 컴퓨터의 anet 노드가 실행 중이 아닙니다.",
  "anetLink.remoteTasks.refusal.bad_text": "텍스트가 비어 있습니다.",
  "anetLink.remoteTasks.refusal.unsupported": "설치된 ANet Inbox는 이 기능을 제공하지 않습니다.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox가 요청을 거부했습니다({reason}).",

  "anetLink.section.collaborators": "협업자",
  "anetLink.collaborators.title": "협업자",
  "anetLink.collaborators.description":
    "협업자 권한은 다른 사람의 컴퓨터가 이 컴퓨터에서 지정한 스레드의 에이전트와 협업할 수 있게 합니다. 작업 보기, 저위험 요청에 1회 답변, 작업에 메시지 보내기, 새 작업 제출이 가능합니다. 권한은 최대 30일 후 종료되며 언제든지 취소할 수 있습니다.",
  "anetLink.collaborators.unsupported":
    "협업자 기능에는 ANet Inbox 0.3.0 이상이 필요합니다. 설치된 버전은 이를 제공하지 않습니다.",
  "anetLink.collaborators.offline": "ANet Inbox를 사용할 수 없습니다. 협업자를 읽을 수 없습니다.",
  "anetLink.collaborators.loading": "협업자를 불러오는 중",
  "anetLink.collaborators.readOnly":
    "권한은 컴퓨터 자체에서 만들고 취소합니다. 목록은 참고용으로 표시됩니다.",
  "anetLink.collaborators.theirSide.title": "협업자의 컴퓨터에서",
  "anetLink.collaborators.theirSide.text":
    "협업자는 이 컴퓨터를 다른 사람의 컴퓨터로 추가합니다. ANet One에서는 ANet > 컴퓨터 > 컴퓨터 추가에서 이 컴퓨터의 AID를 입력하고, ANet Inbox만 있는 경우 다음 명령을 실행합니다.",
  "anetLink.collaborators.add": "협업자 추가",
  "anetLink.collaborators.showAll": "모두 표시",
  "anetLink.collaborators.empty": "유효한 협업자 권한이 없습니다.",
  "anetLink.collaborators.emptyAll": "이 컴퓨터는 협업자 권한을 만든 적이 없습니다.",
  "anetLink.collaborators.threads": "스레드",
  "anetLink.collaborators.mayList": "허용: {may}",
  "anetLink.collaborators.may.view": "작업 보기",
  "anetLink.collaborators.may.answer": "요청에 답변",
  "anetLink.collaborators.may.message": "메시지 보내기",
  "anetLink.collaborators.may.submit": "새 작업 제출",
  "anetLink.collaborators.may.other": "기타",
  "anetLink.collaborators.mayHint.view": "이 스레드의 작업, 대기 중인 요청 및 메시지.",
  "anetLink.collaborators.mayHint.answer": "저위험 요청만, 각 1회.",
  "anetLink.collaborators.mayHint.message":
    "작업에 보내는 메시지. 에이전트는 협업자의 말로 표시된 메시지를 받습니다.",
  "anetLink.collaborators.mayHint.submit":
    "이 스레드의 새 작업. 협업자는 해당 작업을 취소할 수도 있습니다.",
  "anetLink.collaborators.state.active": "{time}까지 유효",
  "anetLink.collaborators.state.expired": "{time}에 만료됨",
  "anetLink.collaborators.state.revoked": "{time}에 취소됨",
  "anetLink.collaborators.revoke": "취소",
  "anetLink.collaborators.revokeConfirm.title": "{name}의 권한을 취소하시겠습니까?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name}은(는) 더 이상 이 스레드를 보거나 작업할 수 없습니다. {name}에게 보낼 대기 중인 전달은 철회되며, 다른 권한이 필요로 하지 않으면 {name}의 컴퓨터는 anet 노드의 허용 목록에서 제외됩니다.",
  "anetLink.collaborators.revokeConfirm.keep": "유지",
  "anetLink.collaborators.revokeConfirm.action": "권한 취소",
  "anetLink.collaborators.revoked": "{name}의 권한을 취소했습니다.",
  "anetLink.collaborators.created": "{name}의 권한이 적용되었습니다.",
  "anetLink.collaborators.actionFailed": "작업을 완료할 수 없습니다. 다시 시도하십시오.",
  "anetLink.collaborators.form.title": "협업자 추가",
  "anetLink.collaborators.form.description":
    "권한은 지정한 스레드에만 적용됩니다. 권한이 유효한 동안 협업자의 컴퓨터는 이 컴퓨터 anet 노드의 허용 목록에 포함됩니다.",
  "anetLink.collaborators.form.aid": "협업자 컴퓨터의 AID",
  "anetLink.collaborators.form.label": "협업자 이름",
  "anetLink.collaborators.form.threads": "스레드",
  "anetLink.collaborators.form.threadsHint":
    "쉼표나 공백으로 구분한 스레드 이름 1~16개(예: claude:anet-card). 각 이름은 1~32자이며 영문자, 숫자 및 . _ : - 를 사용할 수 있습니다",
  "anetLink.collaborators.form.may": "권한",
  "anetLink.collaborators.form.days": "기간",
  "anetLink.collaborators.form.duration.1": "1일",
  "anetLink.collaborators.form.duration.7": "7일",
  "anetLink.collaborators.form.duration.14": "14일",
  "anetLink.collaborators.form.duration.30": "30일",
  "anetLink.collaborators.form.limits":
    "협업자는 저위험 요청만 1회에 한해 허용할 수 있습니다. 더 높은 위험의 요청은 소유자가 결정합니다.",
  "anetLink.collaborators.form.create": "권한 만들기",
  "anetLink.collaborators.form.creating": "만드는 중",
  "anetLink.collaborators.problem.aid": "AID는 59자이며 bafy로 시작합니다.",
  "anetLink.collaborators.problem.aid_own": "이 컴퓨터의 AID입니다.",
  "anetLink.collaborators.problem.aid_device":
    "이 AID는 소유자 기기 그룹의 기기이므로 권한이 필요하지 않습니다.",
  "anetLink.collaborators.problem.label": "이름은 필수입니다.",
  "anetLink.collaborators.problem.thread":
    "{thread}은(는) 스레드 이름이 아닙니다. 스레드 이름은 1~32자이며 영문자, 숫자 및 . _ : - 를 사용할 수 있습니다",
  "anetLink.collaborators.problem.threads": "권한에는 1~16개의 스레드를 지정합니다.",
  "anetLink.collaborators.problem.may": "권한을 하나 이상 선택해야 합니다.",
  "anetLink.collaborators.problem.duration": "권한 기간은 1~30일입니다.",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox가 권한을 받아들이지 않았습니다.",
  "anetLink.collaborators.refusal.node_unavailable": "이 컴퓨터의 anet 노드가 실행 중이 아닙니다.",
  "anetLink.collaborators.refusal.node_refused":
    "이 컴퓨터의 anet 노드가 협업자의 컴퓨터를 받아들이지 않았습니다.",
  "anetLink.collaborators.refusal.unknown_request": "권한이 더 이상 유효하지 않습니다.",
  "anetLink.collaborators.refusal.unsupported":
    "설치된 ANet Inbox는 협업자 기능을 제공하지 않습니다.",
  "anetLink.collaborators.refusal.remote_read_only": "권한은 컴퓨터 자체에서 만들고 취소합니다.",
  "anetLink.collaborators.refusal.other": "ANet Inbox가 요청을 거부했습니다({reason}).",
};

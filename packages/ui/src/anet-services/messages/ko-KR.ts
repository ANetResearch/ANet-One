/** ANet 페이지 '서비스'·'모델' 섹션의 한국어 문구. */
export const anetServicesMessagesKoKR: Record<string, string> = {
  "anetLink.section.overview": "개요",
  "anetServices.section.services": "서비스",
  "anetServices.section.models": "모델",
  "anetServices.checking": "ANet Local에 연결하는 중",
  "anetServices.loading": "불러오는 중",
  "anetServices.change.failed": "변경 사항을 ANet Local에 보내지 못했습니다. 다시 시도하십시오.",

  "anetServices.offline.notInstalled.title": "ANet Local을 사용할 수 없습니다",
  "anetServices.offline.notInstalled.description":
    "이 컴퓨터에서 ANet Local을 찾을 수 없거나 로컬 인터페이스가 꺼져 있습니다. 여기에 표시되는 서비스와 로컬 모델은 ANet Local이 제공합니다. 버전 0.2.0부터 로컬 인터페이스가 기본으로 켜져 있습니다.",
  "anetServices.offline.unsupported.title": "이 시스템에서는 ANet Local을 사용할 수 없습니다",
  "anetServices.offline.unsupported.description":
    "ANet Local은 macOS에서 실행됩니다. 서비스와 로컬 모델은 ANet Local을 실행하는 Mac에서 관리합니다.",
  "anetServices.offline.unavailable.title": "ANet Local이 응답하지 않습니다",
  "anetServices.offline.unavailable.description":
    "ANet Local의 로컬 인터페이스는 있지만 응답이 없습니다. ANet Local이 종료되었거나 아직 시작 중일 수 있습니다.",
  "anetServices.offline.reason": "원인: {reason} ({detail})",
  "anetServices.offline.failure.connection-failed": "연결 실패",
  "anetServices.offline.failure.timeout": "제한 시간 내 응답 없음",
  "anetServices.offline.failure.bad-response": "예상하지 못한 응답",
  "anetServices.offline.failure.core-error": "ANet Local이 오류를 보고함",
  "anetServices.offline.recheck": "다시 확인",

  "anetServices.older.notice":
    "설치된 ANet Local({version})은 로컬 코어 인터페이스 1.0 이전 버전입니다. 지정 사용자, 한도, 호출자별 사용량, 노드 설정은 ANet Local을 업데이트한 후 사용할 수 있습니다.",
  "anetServices.older.unknownVersion": "버전 알 수 없음",
  "anetServices.readOnly": "ANet Local 설정은 컴퓨터 자체에서만 변경할 수 있습니다.",
  "anetServices.older.action":
    "설치된 ANet Local은 이 변경을 지원하지 않습니다. ANet Local을 업데이트한 후 사용할 수 있습니다.",

  "anetServices.confirm.cancel": "취소",
  "anetServices.confirm.public.title": "{service}을(를) 모든 사용자에게 제공",
  "anetServices.confirm.public.consequence":
    "모든 ANet 사용자가 다른 ANet 사용자에 대한 한도 안에서 이 컴퓨터의 이 서비스를 호출할 수 있게 됩니다.",
  "anetServices.confirm.public.action": "모든 사용자에게 제공",
  "anetServices.confirm.revoke.title": "{name}의 접근 권한 철회",
  "anetServices.confirm.revoke.consequence":
    "{name}은(는) 더 이상 이 컴퓨터의 {service}을(를) 호출할 수 없습니다.",
  "anetServices.confirm.revoke.action": "철회",
  "anetServices.confirm.select.title": "{model}(으)로 전환",
  "anetServices.confirm.select.consequence":
    "실행 중인 로컬 모델이 중지됩니다. 이 모델을 사용하는 호출은 새 모델이 시작될 때까지 대기합니다.",
  "anetServices.confirm.select.action": "모델 전환",

  "anetServices.inference.title": "로컬 추론",
  "anetServices.inference.description":
    "ANet Local이 이 컴퓨터에서 실행하는 대규모 언어 모델입니다. 모델 선택과 다운로드는 '모델'에서 합니다.",
  "anetServices.inference.state.absent": "설치되지 않음",
  "anetServices.inference.state.installing": "설치 중",
  "anetServices.inference.state.installed": "중지됨",
  "anetServices.inference.state.starting": "시작 중",
  "anetServices.inference.state.running": "실행 중",
  "anetServices.inference.state.failed": "실패",
  "anetServices.inference.phase.environment": "실행 환경을 만드는 중",
  "anetServices.inference.phase.runtime": "MLX 런타임을 설치하는 중",
  "anetServices.inference.phase.download": "모델을 다운로드하는 중",
  "anetServices.inference.phase.loading": "모델을 불러오는 중",
  "anetServices.inference.model": "모델: {model} ({size})",
  "anetServices.inference.noModel": "선택된 모델 없음",
  "anetServices.inference.start": "시작",
  "anetServices.inference.stop": "중지",
  "anetServices.inference.install": "설치",
  "anetServices.inference.failure": "ANet Local이 보고한 원인: {detail}",
  "anetServices.inference.startAtLogin": "로그인 시 시작",
  "anetServices.inference.startAtLogin.description":
    "ANet Local이 시작될 때 선택한 모델을 불러옵니다. 켜면 ANet Local도 로그인 시 열리도록 설정됩니다.",
  "anetServices.inference.startAtLogin.headless":
    "ANet Local이 시작될 때 선택한 모델을 불러옵니다.",
  "anetServices.inference.chatUsesLocal": "채팅 서비스에 로컬 모델 사용",
  "anetServices.inference.chatUsesLocal.description":
    "채팅 서비스의 엔진을 설정합니다. 끄면 준비된 첫 번째 다른 엔진이 선택됩니다.",
  "anetServices.inference.chatUsesLocal.unavailable":
    "이 ANet Local의 채팅 서비스는 로컬 모델을 제공하지 않습니다.",

  "anetServices.node.title": "ANet에서 제공",
  "anetServices.node.description":
    "이 컴퓨터의 anet 노드입니다. 지정 사용자나 모든 사용자와 공유하는 서비스는 이 노드를 통해 제공됩니다.",
  "anetServices.node.state": "노드",
  "anetServices.node.state.online": "실행 중, 등록됨",
  "anetServices.node.state.connecting": "실행 중, hub에 연결하는 중",
  "anetServices.node.state.running": "실행 중, 등록되지 않음",
  "anetServices.node.state.stopped": "실행되지 않음",
  "anetServices.node.aid": "노드 AID",
  "anetServices.node.noAid": "아직 ID 없음",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "등록됨",
  "anetServices.node.hub.connecting": "연결 중",
  "anetServices.node.hub.unregistered": "등록되지 않음",
  "anetServices.node.hub.none": "hub가 설정되지 않음",
  "anetServices.node.offered": "제공 중인 기능",
  "anetServices.node.setup": "설정하고 온라인으로 전환",
  "anetServices.node.setupRunning": "설정 중",
  "anetServices.node.setupAgain": "다시 설정",
  "anetServices.node.setupComplete":
    "모든 단계가 완료되었습니다. 노드가 ANet에서 온라인 상태입니다.",
  "anetServices.node.setupIncomplete":
    "완료되지 않은 단계가 있습니다. 아래 각 단계에 필요한 조치가 표시됩니다.",
  "anetServices.node.copyCommand": "명령 복사",
  "anetServices.node.commandCopied": "명령을 복사했습니다",
  "anetServices.node.setupOlder":
    "ANet One에서 노드를 설정하려면 최신 ANet Local이 필요합니다. 노드는 ANet Local에서 설정할 수 있습니다.",
  "anetServices.node.outcome.ok": "준비됨",
  "anetServices.node.outcome.done": "완료",
  "anetServices.node.outcome.needs_action": "조치 필요",
  "anetServices.node.outcome.failed": "실패",
  "anetServices.node.outcome.skipped": "건너뜀",
  "anetServices.node.step.installed": "anet 설치",
  "anetServices.node.step.identity": "ID",
  "anetServices.node.step.hub": "hub 등록",
  "anetServices.node.step.running": "노드 실행",
  "anetServices.node.step.capabilities": "기능 선언",
  "anetServices.node.reason.anet_not_installed": "이 컴퓨터에 anet 명령이 설치되어 있지 않습니다.",
  "anetServices.node.reason.hub_required":
    "이 노드는 아직 hub에 참여하지 않았습니다. 아래에 노드 이름과 hub 주소를 입력하십시오.",
  "anetServices.node.reason.name_required":
    "hub에 참여하려면 아래에 이 노드의 이름을 입력하십시오.",
  "anetServices.node.reason.bad_hub": "hub 주소는 https 주소여야 합니다.",
  "anetServices.node.reason.bad_name": "노드 이름은 1~64자여야 합니다.",
  "anetServices.node.reason.hub_pending":
    "노드가 hub에 참여했으며 승인을 기다리고 있습니다. 승인되면 자동으로 완료됩니다.",
  "anetServices.node.reason.hub_admission_pending":
    "이 hub는 AID로 노드를 승인합니다. 아래 줄을 hub 운영자에게 보내십시오. 승인되면 자동으로 완료됩니다.",
  "anetServices.node.reason.node_not_running": "anet 노드를 시작할 수 없습니다.",
  "anetServices.node.hubForm.description":
    "hub에 참여하면 ANet에서 이 노드에 접근할 수 있습니다. 노드 이름과 hub 주소를 입력하십시오.",
  "anetServices.node.hubForm.name": "노드 이름",
  "anetServices.node.hubForm.hub": "hub 주소",
  "anetServices.node.hubForm.hint": "이름은 1~64자, hub 주소는 https 주소입니다.",
  "anetServices.node.hubForm.nameInvalid": "노드 이름은 제어 문자 없이 1~64자여야 합니다.",
  "anetServices.node.hubForm.hubInvalid": "hub 주소는 https 주소여야 합니다.",
  "anetServices.node.hubForm.submit": "hub에 참여하고 계속",

  "anetServices.list.title": "서비스",
  "anetServices.list.description":
    "각 서비스는 ANet Local에서 실행됩니다. 변경 사항은 ANet Local로 전송되며, 표시되는 값은 ANet Local에서 다시 읽은 값입니다.",
  "anetServices.list.empty": "ANet Local이 보고한 서비스가 없습니다.",
  "anetServices.service.off": "꺼짐",
  "anetServices.service.ready": "준비됨",
  "anetServices.service.notReady": "준비되지 않음",
  "anetServices.service.enable": "{service} 제공",
  "anetServices.service.expand": "{service} 설정 표시",
  "anetServices.service.collapse": "{service} 설정 숨기기",
  "anetServices.service.note": "ANet Local 보고: {note}",
  "anetServices.service.engine": "엔진",
  "anetServices.service.engineNotReady": "{engine}(준비되지 않음)",
  "anetServices.service.scope": "공유",
  "anetServices.service.voice.title": "음성 대화",
  "anetServices.service.voice.summary": "한 번의 음성 대화: 인식, 의도 판단, 응답, 문장 단위 읽기.",
  "anetServices.service.chat.title": "채팅 모델",
  "anetServices.service.chat.summary": "설정된 대규모 언어 모델로 질문에 답하고 대화합니다.",
  "anetServices.service.summarize.title": "요약 및 할 일",
  "anetServices.service.summarize.summary": "녹취록이나 긴 글을 제목, 요약, 할 일로 정리합니다.",
  "anetServices.service.vision.title": "이미지 이해",
  "anetServices.service.vision.summary": "멀티모달 모델이 이미지를 설명하고 질문에 답합니다.",
  "anetServices.service.asr.title": "음성 인식",
  "anetServices.service.asr.summary":
    "오디오를 텍스트로 변환합니다. 이 컴퓨터에서 인식할 때는 네트워크를 사용하지 않습니다.",
  "anetServices.service.tts.title": "음성 합성",
  "anetServices.service.tts.summary":
    "텍스트를 16 kHz 음성으로 변환합니다. 이 컴퓨터에서 합성할 때는 네트워크를 사용하지 않습니다.",
  "anetServices.service.intent.title": "의도 인식",
  "anetServices.service.intent.summary":
    "문장이 메모, 알림, 회상, 대화, 작업, 답장, 명령 중 무엇인지 판단합니다.",
  "anetServices.service.embed.title": "텍스트 임베딩",
  "anetServices.service.embed.summary":
    "이 컴퓨터에서 문장 벡터를 계산하여 검색과 클러스터링에 사용합니다.",
  "anetServices.service.memory.title": "개인 메모리",
  "anetServices.service.memory.summary":
    "메모와 일정을 저장하고 질문으로 검색합니다. 데이터는 이 컴퓨터에만 있습니다.",
  "anetServices.service.recordings.title": "녹음 저장",
  "anetServices.service.recordings.summary":
    "카드 녹음과 첨부 파일을 콘텐츠 주소로 저장합니다. 데이터는 이 컴퓨터에만 있습니다.",
  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "로컬 모델(MLX)",
  "anetServices.engine.openai": "OpenAI 호환 인터페이스",
  "anetServices.engine.apple": "이 컴퓨터(Apple)",
  "anetServices.engine.local": "로컬 모델",
  "anetServices.engine.network": "ANet 네트워크",
  "anetServices.engine.pipeline": "로컬 파이프라인",
  "anetServices.scope.mine": "내 카드만",
  "anetServices.scope.mine.description":
    "소유자가 페어링한 ANet Card만 이 서비스를 호출할 수 있습니다.",
  "anetServices.scope.people": "지정 사용자",
  "anetServices.scope.people.description": "소유자의 카드와 '지정 사용자'에 등록된 ANet 사용자.",
  "anetServices.scope.public": "모든 사용자",
  "anetServices.scope.public.description":
    "모든 ANet 사용자. 다른 ANet 사용자에 대한 한도가 적용됩니다.",
  "anetServices.scope.personalData":
    "이 서비스는 개인 데이터를 다룹니다. ANet Local은 모든 사용자에게 제공하지 않습니다.",

  "anetServices.grants.title": "지정 사용자",
  "anetServices.grants.older": "지정 사용자를 관리하려면 최신 ANet Local이 필요합니다.",
  "anetServices.grants.scopeHint":
    "공유가 '지정 사용자'로 설정된 경우에만 지정 사용자가 이 서비스를 호출할 수 있습니다.",
  "anetServices.grants.empty": "지정 사용자가 없습니다.",
  "anetServices.grants.status.active": "활성",
  "anetServices.grants.status.disabled": "비활성",
  "anetServices.grants.status.expired": "{date}에 만료됨",
  "anetServices.grants.status.active.short": "허용 활성",
  "anetServices.grants.status.disabled.short": "허용 비활성",
  "anetServices.grants.status.expired.short": "허용 만료",
  "anetServices.grants.noExpiry": "{state}, 만료 없음",
  "anetServices.grants.expires": "{state}, {date}에 만료",
  "anetServices.grants.ownLimits": "개별 한도",
  "anetServices.grants.enable": "{name} 허용",
  "anetServices.grants.limits": "한도",
  "anetServices.grants.revoke": "철회",
  "anetServices.grants.ownLimits.on": "이 사용자에게는 개별 한도가 있습니다.",
  "anetServices.grants.ownLimits.off":
    "이 사용자에게는 다른 ANet 사용자에 대한 한도가 적용됩니다. 저장하면 개별 한도가 설정됩니다.",
  "anetServices.grants.ownLimits.save": "개별 한도 저장",
  "anetServices.grants.ownLimits.clear": "다른 ANet 사용자에 대한 한도 사용",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "레이블",
  "anetServices.grants.expiry": "만료",
  "anetServices.grants.expiry.never": "만료 없음",
  "anetServices.grants.expiry.day": "1일",
  "anetServices.grants.expiry.days": "{days}일",
  "anetServices.grants.add": "추가",
  "anetServices.grants.invalidAid":
    "AID는 bafy로 시작하며 41~128자의 영문자와 숫자로 이루어집니다.",
  "anetServices.grants.duplicate": "이 사용자는 이미 목록에 있습니다.",
  "anetServices.grants.labelTooLong": "레이블이 60자를 넘습니다.",

  "anetServices.limits.title": "한도",
  "anetServices.limits.older": "한도를 사용하려면 최신 ANet Local이 필요합니다.",
  "anetServices.limits.class.card": "내 카드",
  "anetServices.limits.class.peer": "다른 ANet 사용자",
  "anetServices.limits.perCallerPerMinute": "호출자별, 최근 60초",
  "anetServices.limits.perCallerPerDay": "호출자별, 최근 24시간",
  "anetServices.limits.totalPerMinute": "전체 호출자 합계, 최근 60초",
  "anetServices.limits.concurrent": "동시 호출, 전체 호출자 합계",
  "anetServices.limits.hint":
    "0은 한도 없음을 뜻합니다. 각 기간은 이동 구간으로, 최근 60초 또는 최근 24시간의 호출을 셉니다.",
  "anetServices.limits.invalid": "각 한도는 0에서 1,000,000 사이의 정수입니다.",
  "anetServices.limits.save": "저장",
  "anetServices.limits.reset": "기본값으로 복원",

  "anetServices.usage.title": "최근 24시간",
  "anetServices.usage.older": "호출자별 사용량을 보려면 최신 ANet Local이 필요합니다.",
  "anetServices.usage.calls24h": "호출: {count}",
  "anetServices.usage.empty": "최근 24시간 동안 호출이 없습니다.",
  "anetServices.usage.totals":
    "호출: {calls} · 실패: {failures} · 거부: {refused} · 한도 초과: {limited}",
  "anetServices.usage.caller": "호출자",
  "anetServices.usage.calls": "호출",
  "anetServices.usage.failures": "실패",
  "anetServices.usage.refused": "거부",
  "anetServices.usage.limited": "한도 초과",
  "anetServices.usage.avgMs": "평균 ms",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "ANet 사용자",
  "anetServices.usage.kind.local": "이 컴퓨터",

  "anetServices.try.title": "이 컴퓨터에서 시험",
  "anetServices.try.input": "보낼 텍스트",
  "anetServices.try.placeholder": "텍스트 입력",
  "anetServices.try.run": "실행",
  "anetServices.try.hint": "이 컴퓨터로서 한 번 실행합니다. 결과는 저장되지 않습니다.",
  "anetServices.try.tooLong": "텍스트가 {max}자를 넘습니다.",
  "anetServices.try.duration": "{ms}ms",
  "anetServices.try.intent": "의도: {mode}(신뢰도 {confidence})",
  "anetServices.try.embedding": "벡터: {count}개, 차원 {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local은 개인 데이터를 다루는 서비스를 모든 사용자에게 제공하지 않습니다.",
  "anetServices.refusal.bad_scope": "ANet Local이 이 공유 설정을 받아들이지 않았습니다.",
  "anetServices.refusal.bad_engine": "이 엔진은 이 서비스에서 사용할 수 없습니다.",
  "anetServices.refusal.bad_limits":
    "ANet Local이 이 한도를 받아들이지 않았습니다. 각 한도는 0에서 1,000,000 사이의 정수입니다.",
  "anetServices.refusal.bad_model": "ANet Local이 이 모델을 알지 못합니다.",
  "anetServices.refusal.not_installed": "로컬 모델이 설치되지 않았습니다.",
  "anetServices.refusal.no_such_grant":
    "이 사용자는 더 이상 목록에 없습니다. 목록을 다시 읽었습니다.",
  "anetServices.refusal.bad_grants": "ANet Local이 지정 사용자 목록을 받아들이지 않았습니다.",
  "anetServices.refusal.duplicate_grant": "이 사용자는 이미 목록에 있습니다.",
  "anetServices.refusal.too_many_grants":
    "한 서비스에는 지정 사용자를 최대 500명까지 둘 수 있습니다.",
  "anetServices.refusal.aid_required": "AID가 필요합니다.",
  "anetServices.refusal.bad_aid":
    "ANet Local이 이 AID를 받아들이지 않았습니다. AID는 bafy로 시작하며 41~128자의 영문자와 숫자로 이루어집니다.",
  "anetServices.refusal.bad_label":
    "ANet Local이 이 레이블을 받아들이지 않았습니다. 레이블은 최대 60자입니다.",
  "anetServices.refusal.bad_expires_at": "ANet Local이 이 만료 시각을 받아들이지 않았습니다.",
  "anetServices.refusal.bad_enabled": "ANet Local이 이 사용자의 상태 변경을 받아들이지 않았습니다.",
  "anetServices.refusal.no_such_service": "ANet Local은 더 이상 이 서비스를 제공하지 않습니다.",
  "anetServices.refusal.provider_not_configured":
    "이 엔진의 모델 공급자가 ANet Local에 설정되지 않았습니다.",
  "anetServices.refusal.engine_unavailable": "엔진을 지금 사용할 수 없습니다.",
  "anetServices.refusal.engine_failed": "엔진이 오류를 보고했습니다.",
  "anetServices.refusal.no_such_action":
    "현재 실행 방식의 ANet Local은 이 작업을 지원하지 않습니다.",
  "anetServices.refusal.node_not_running": "anet 노드가 실행되고 있지 않습니다.",
  "anetServices.refusal.not_allowed": "이 서비스의 공유 설정에서는 이 호출이 허용되지 않습니다.",
  "anetServices.refusal.grant_expired": "이 호출자의 허용이 만료되었습니다.",
  "anetServices.refusal.rate_limited":
    "이 서비스의 한도에 도달했습니다. {seconds}초 후에 다시 호출할 수 있습니다.",
  "anetServices.refusal.rate_limited.later":
    "이 서비스의 한도에 도달했습니다. 잠시 후 다시 호출하십시오.",
  "anetServices.refusal.unexpected_result":
    "ANet Local이 예상하지 못한 형식의 결과를 반환했습니다.",
  "anetServices.refusal.other": "ANet Local이 이 변경을 받아들이지 않았습니다({code}).",

  "anetServices.models.title": "로컬 모델",
  "anetServices.models.description":
    "ANet Local이 이 컴퓨터에서 실행할 수 있는 모델입니다. 다운로드와 선택은 ANet Local이 수행합니다.",
  "anetServices.models.source": "다운로드 출처",
  "anetServices.models.sourceUnknown": "설정되지 않음",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Hugging Face 미러",
  "anetServices.models.verify":
    "출처가 SHA-256 체크섬을 제공하면 다운로드한 각 파일을 그 값으로 검증합니다. ModelScope는 체크섬을 제공합니다.",
  "anetServices.models.empty": "ANet Local에 등록된 모델이 없습니다.",
  "anetServices.models.selected": "선택됨",
  "anetServices.models.meta": "다운로드 {size} · 메모리 약 {memory}GB",
  "anetServices.models.state.installed": "설치됨",
  "anetServices.models.state.notInstalled": "설치되지 않음",
  "anetServices.models.state.downloading": "다운로드 중",
  "anetServices.models.download": "다운로드",
  "anetServices.models.select": "선택",

  "anetServices.providers.title": "ANet Local의 모델 공급자",
  "anetServices.providers.description":
    "ANet One은 공급자의 설정 여부만 표시합니다. ANet One은 공급자 키를 읽거나 표시하거나 보내지 않으며, 키는 ANet Local에서 관리합니다.",
  "anetServices.providers.empty": "ANet Local이 보고한 공급자가 없습니다.",
  "anetServices.providers.configured": "설정됨",
  "anetServices.providers.notConfigured": "설정되지 않음",
  "anetServices.providers.open": "ANet Local에서 '모델' 열기",
  "anetServices.providers.openUnavailable":
    "ANet Local이 창을 열지 못했습니다. 창 없이 실행 중일 수 있습니다.",
};

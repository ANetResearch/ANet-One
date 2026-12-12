/** 개발자 모드와 설정 > 개발자 > 프롬프트(docs/anet/developer-mode.rst). 키는 en-US.ts와 같습니다. */
export const developerMessagesKoKR: Record<string, string> = {
  "settings.sidebar.group.developer": "개발자",
  "settings.developer.indicator": "개발자 모드",

  "settings.developer.mode.heading": "개발자 모드",
  "settings.developer.mode.title": "개발자 모드",
  "settings.developer.mode.description":
    "설정 > 개발자 > 프롬프트를 표시합니다. 이곳에서 ANet One이 모델에 보내는 모든 프롬프트를 보고 변경할 수 있습니다. 저장한 변경 사항은 다음 요청부터 적용됩니다.",
  "settings.developer.mode.off":
    "끄면 프롬프트 페이지가 표시되지 않습니다. 저장된 프롬프트 재정의는 기본값을 복원할 때까지 계속 적용됩니다.",
  "settings.developer.mode.openPrompts": "프롬프트 열기",
  "settings.developer.mode.saveFailed": "개발자 모드를 변경할 수 없습니다. 다시 시도하십시오.",

  "settings.developer.enable.title": "개발자 모드를 켜시겠습니까?",
  "settings.developer.enable.intro":
    "개발자 모드에서는 에이전트를 이끄는 프롬프트를 변경할 수 있습니다. 계속하기 전에 다음 영향을 검토하십시오.",
  "settings.developer.enable.risk.safeguards":
    "편집한 프롬프트는 에이전트의 동작을 바꾸며, 권한 관련 문구와 신뢰할 수 없는 콘텐츠에 대한 표시 등 안전 장치를 제거할 수 있습니다.",
  "settings.developer.enable.risk.files":
    "프롬프트 재정의는 이 사용자 계정의 프로필에 일반 텍스트 파일로 저장됩니다. 이 사용자로 실행되는 모든 프로그램이 이를 변경할 수 있으며, 에이전트는 그 내용을 따릅니다.",
  "settings.developer.enable.risk.providers":
    "프롬프트는 요청할 때마다 구성된 모델 제공자에게 전송됩니다.",
  "settings.developer.enable.risk.audience":
    "개발자 모드는 이러한 영향을 이해하는 사용자를 위한 기능입니다.",
  "settings.developer.enable.confirm": "이러한 영향을 이해했습니다.",
  "settings.developer.enable.action": "개발자 모드 켜기",
  "settings.developer.enable.cancel": "취소",

  "settings.developer.disable.title": "개발자 모드를 끄시겠습니까?",
  "settings.developer.disable.description":
    "프롬프트 페이지가 표시되지 않습니다. 모든 기본값을 복원하지 않으면 저장된 프롬프트 재정의는 계속 적용됩니다.",
  "settings.developer.disable.count":
    "{count, plural, other {저장된 프롬프트 재정의가 #개 있습니다.}}",
  "settings.developer.disable.restoreAll": "모든 기본값 복원",
  "settings.developer.disable.restoreAllHint":
    "저장된 모든 프롬프트 재정의를 삭제합니다. 에이전트는 다음 요청부터 기본 프롬프트를 사용합니다.",
  "settings.developer.disable.action": "개발자 모드 끄기",
  "settings.developer.disable.cancel": "취소",
  "settings.developer.disable.restoreFailed":
    "개발자 모드는 꺼졌지만 기본값을 복원할 수 없습니다. 재정의는 저장된 상태로 남아 있습니다.",

  "settings.developer.prompts.title": "프롬프트",
  "settings.developer.prompts.intro":
    "ANet One이 모델에 보내거나 모델 컨텍스트에 기록하는 모든 프롬프트가 여기에 표시됩니다. 저장한 변경 사항은 재정의 파일로 저장되며 다음 요청부터 적용됩니다. 재정의 구성이 바뀌면 세션은 저장된 시스템 프롬프트를 다시 만듭니다.",
  "settings.developer.prompts.directory": "재정의 파일 저장 위치: {path}",
  "settings.developer.prompts.search": "프롬프트 검색",
  "settings.developer.prompts.empty": "검색과 일치하는 프롬프트가 없습니다.",
  "settings.developer.prompts.loading": "프롬프트를 불러오는 중입니다.",
  "settings.developer.prompts.loadFailed": "프롬프트를 읽을 수 없습니다.",
  "settings.developer.prompts.retry": "다시 시도",
  "settings.developer.prompts.select": "확인할 프롬프트를 선택하십시오.",
  "settings.developer.prompts.summary":
    "{count, plural, other {프롬프트 #개}}, {overrides, plural, other {재정의 #개}}",

  "settings.developer.prompts.component.system": "시스템 프롬프트",
  "settings.developer.prompts.component.context": "컨텍스트 알림",
  "settings.developer.prompts.component.reminders": "알림 및 안내",
  "settings.developer.prompts.component.subagents": "하위 에이전트",
  "settings.developer.prompts.component.workflows": "워크플로",
  "settings.developer.prompts.component.tools": "도구 설명",
  "settings.developer.prompts.component.compaction": "압축 및 요약",
  "settings.developer.prompts.component.memory": "메모리",
  "settings.developer.prompts.component.utility": "제목 및 생성 텍스트",
  "settings.developer.prompts.component.desktop": "데스크톱 및 서비스",
  "settings.developer.prompts.component.skills": "번들 스킬",

  "settings.developer.prompts.state.default": "기본값",
  "settings.developer.prompts.state.overridden": "재정의됨",
  "settings.developer.prompts.state.earlier": "이전 기본값 기반",
  "settings.developer.prompts.state.unknownBase": "재정의됨, 기준 기본값 기록 없음",
  "settings.developer.prompts.state.notApplied": "적용되지 않음",
  "settings.developer.prompts.state.unsaved": "저장되지 않은 변경 사항",
  "settings.developer.prompts.state.readOnly": "읽기 전용",

  "settings.developer.prompts.id": "ID",
  "settings.developer.prompts.usedIn": "사용 위치",
  "settings.developer.prompts.placeholders": "자리 표시자",
  "settings.developer.prompts.placeholdersNone": "이 프롬프트에는 자리 표시자가 없습니다.",
  "settings.developer.prompts.placeholdersHint":
    "자리 표시자는 {example} 형식으로 작성하며, 프롬프트를 만들 때 해당 값으로 바뀝니다. 재정의에는 이 프롬프트의 모든 자리 표시자가 포함되어야 하며 다른 자리 표시자는 포함될 수 없습니다.",

  "settings.developer.prompts.notice.earlier":
    "이 재정의는 이전 기본값을 기준으로 저장되었으며, 그 후 기본값이 변경되었습니다. 재정의를 유지하기 전에 각 버전을 비교하십시오.",
  "settings.developer.prompts.notice.unknownBase":
    "이 재정의 파일에는 헤더가 없으므로 기준이 된 기본값을 알 수 없습니다.",
  "settings.developer.prompts.notice.notApplied":
    "자리 표시자가 프롬프트와 일치하지 않아 이 재정의는 적용되지 않습니다. 수정될 때까지 기본 텍스트가 사용됩니다.",

  "settings.developer.prompts.view.edit": "편집",
  "settings.developer.prompts.view.diff": "기본값과의 차이",
  "settings.developer.prompts.view.default": "기본 텍스트",
  "settings.developer.prompts.view.threeWay": "3방향 비교",
  "settings.developer.prompts.threeWay.defaultChanges": "편집 당시 기본값과 현재 기본값 비교",
  "settings.developer.prompts.threeWay.overrideChanges": "편집 당시 기본값과 재정의 비교",
  "settings.developer.prompts.threeWay.current": "현재 기본값과 재정의 비교",
  "settings.developer.prompts.threeWay.unavailable":
    "편집 당시 기본값이 보관되지 않아 현재 기본값과 재정의만 비교할 수 있습니다.",
  "settings.developer.prompts.noChanges": "텍스트가 기본값과 같습니다.",
  "settings.developer.prompts.editor": "프롬프트 텍스트",

  "settings.developer.prompts.missing": "누락된 자리 표시자: {names}.",
  "settings.developer.prompts.unknown": "알 수 없는 자리 표시자: {names}.",
  "settings.developer.prompts.invalid":
    "자리 표시자가 프롬프트와 일치하지 않아 재정의가 저장되지 않았습니다.",

  "settings.developer.prompts.save": "저장",
  "settings.developer.prompts.discard": "변경 사항 취소",
  "settings.developer.prompts.restore": "기본값 복원",
  "settings.developer.prompts.saved": "저장되었습니다. 변경 사항은 다음 요청부터 적용됩니다.",
  "settings.developer.prompts.savedDefault":
    "저장되었습니다. 텍스트가 기본값과 같으므로 재정의는 보관되지 않습니다.",
  "settings.developer.prompts.restored": "기본값이 복원되었습니다. 다음 요청부터 적용됩니다.",
  "settings.developer.prompts.saveFailed": "재정의를 저장할 수 없습니다.",
  "settings.developer.prompts.restoreFailed": "기본값을 복원할 수 없습니다.",
  "settings.developer.prompts.restoreConfirm.title": "기본 텍스트를 복원하시겠습니까?",
  "settings.developer.prompts.restoreConfirm.description":
    "이 프롬프트에 저장된 재정의가 삭제됩니다. 기본 텍스트는 다음 요청부터 적용됩니다.",
  "settings.developer.prompts.restoreConfirm.action": "기본값 복원",
  "settings.developer.prompts.restoreConfirm.cancel": "취소",

  "settings.developer.prompts.skills.intro":
    "번들 스킬은 작업에 필요할 때 에이전트가 불러오는 지침입니다. 여기서는 읽기 전용으로 표시되며 프롬프트 재정의로 변경되지 않습니다.",
  "settings.developer.prompts.skills.overrideNote":
    "{path}에 같은 이름의 스킬을 두면 에이전트가 이름으로 요청할 때 번들 스킬보다 먼저 찾습니다. 번들 스킬은 정규화된 이름으로 계속 사용할 수 있습니다.",
  "settings.developer.prompts.skills.openFolder": "폴더에서 열기",
  "settings.developer.prompts.skills.openFailed": "폴더를 열 수 없습니다.",
  "settings.developer.prompts.skills.noWorkspace":
    "번들 스킬은 현재 작업 공간을 기준으로 표시됩니다. 목록을 보려면 작업 공간을 여십시오.",
  "settings.developer.prompts.skills.empty": "번들 스킬을 찾을 수 없습니다.",
  "settings.developer.prompts.skills.plugin": "플러그인",
  "settings.developer.prompts.skills.path": "파일",
  "settings.developer.prompts.skills.text": "스킬 텍스트",
};

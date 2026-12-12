/** 설정 > 보안 및 제어(docs/anet/control.rst)의 한국어 텍스트. 키는 en-US.ts와 같습니다. */
export const securityControlMessagesKoKR: Record<string, string> = {
  "settings.securityControl.title": "보안 및 제어",
  "settings.securityControl.intro":
    "아래의 각 보호 기능은 기본적으로 켜져 있으며 끌 수 있습니다. 설정은 이 컴퓨터, 즉 데스크톱 애플리케이션과 이 애플리케이션이 시작하는 에이전트에 적용됩니다.",
  "settings.securityControl.remoteNote":
    "SSH 호스트, WSL, 컨테이너 및 독립 실행형 서버의 에이전트는 모든 보호 기능을 켠 상태로 유지합니다.",
  "settings.securityControl.readOnly":
    "여기에서는 이 설정을 볼 수만 있으며, 변경은 데스크톱 애플리케이션에서만 할 수 있습니다.",
  "settings.securityControl.saveFailed": "설정을 저장할 수 없습니다. 다시 시도하십시오.",
  "settings.securityControl.protections": "보호 기능",

  "settings.securityControl.fullControl.title": "전체 제어",
  "settings.securityControl.fullControl.description":
    "이 페이지의 모든 보호 기능을 한 번에 끕니다. 전체 제어를 끄면 각 보호 기능이 이전 설정으로 돌아갑니다.",
  "settings.securityControl.fullControl.active":
    "전체 제어가 켜져 있습니다. 모든 보호 기능이 꺼져 있습니다. 개별 설정은 유지되며 전체 제어를 끄면 다시 적용됩니다.",
  "settings.securityControl.fullControl.confirm.title": "전체 제어를 켜시겠습니까?",
  "settings.securityControl.fullControl.confirm.description":
    "전체 제어를 다시 끌 때까지 다음 보호 기능이 꺼집니다.",
  "settings.securityControl.fullControl.confirm.action": "전체 제어 켜기",
  "settings.securityControl.fullControl.confirm.cancel": "취소",

  "settings.securityControl.permissionPrompts.title": "권한 확인",
  "settings.securityControl.permissionPrompts.description":
    "도구는 대화의 권한 모드(변경 전에 묻기, 자동으로 편집, 자율 모드, 전체 액세스)에 따라 승인을 요청합니다.",
  "settings.securityControl.permissionPrompts.off":
    "끄면 어떤 모드에서도 도구가 승인을 요청하지 않고 즉시 실행됩니다. 계획 모드는 계속 변경을 막고, 에이전트의 질문은 계속 답변을 기다립니다.",

  "settings.securityControl.riskConfirmation.title": "위험 분류",
  "settings.securityControl.riskConfirmation.description":
    "명령을 위험도에 따라 분류합니다. 자율 모드에서 위험한 명령은 별도의 승인이 필요하고, 신뢰할 수 없는 저장소 폴더의 Git 명령은 읽기 전용으로 취급되지 않으며, ANet Inbox를 통해 보낸 고위험 요청은 두 번째 확인이 필요합니다.",
  "settings.securityControl.riskConfirmation.off":
    "끄면 어떤 명령도 고위험으로 분류되지 않으며 추가 확인이 필요하지 않습니다.",

  "settings.securityControl.configurationProtection.title": "구성 보호",
  "settings.securityControl.configurationProtection.description":
    "에이전트가 ANet One의 설정, 자격 증명, 프롬프트 재정의, 에이전트 구성을 변경하려면 모든 권한 모드에서 항상 승인이 필요합니다. 이 파일을 읽는 것은 영향을 받지 않습니다.",
  "settings.securityControl.configurationProtection.off":
    "끄면 이 파일은 작업 공간 밖의 다른 파일과 동일하게 취급되며, 그곳의 파일을 변경할 수 있는 에이전트는 이 페이지의 보호 기능을 포함한 이 설정도 변경할 수 있습니다.",

  "settings.securityControl.remoteHighRiskApproval.title": "휴대폰의 고위험 요청 승인",
  "settings.securityControl.remoteHighRiskApproval.description":
    "모바일 원격 제어에서는 고위험 요청을 거부만 할 수 있습니다. 허용하려면 이 컴퓨터가 필요합니다.",
  "settings.securityControl.remoteHighRiskApproval.off":
    "끄면 원격 제어 중인 휴대폰에서 확인을 거쳐 고위험 요청을 허용할 수 있습니다.",

  "settings.securityControl.privateNetworkGuard.title": "사설 네트워크 보호",
  "settings.securityControl.privateNetworkGuard.description":
    "웹 가져오기는 이 컴퓨터와 로컬 네트워크의 주소(루프백, 링크 로컬, 사설 대역, 클라우드 메타데이터 주소)를 거부합니다.",
  "settings.securityControl.privateNetworkGuard.off":
    "끄면 웹 가져오기가 이러한 주소에 접근할 수 있으며, 해당 주소의 http 주소는 그대로 요청됩니다.",

  "settings.securityControl.promptInjectionFraming.title": "신뢰할 수 없는 콘텐츠 표시",
  "settings.securityControl.promptInjectionFraming.description":
    "다른 에이전트의 메시지, 백그라운드 알림 및 생성된 페이지의 상태는 신뢰할 수 없는 것으로 표시되며, 지시나 승인으로 취급하지 말라는 안내와 함께 모델에 전달됩니다.",
  "settings.securityControl.promptInjectionFraming.off":
    "끄면 이러한 콘텐츠가 이 표시 없이 모델에 전달됩니다.",

  "settings.securityControl.contentIsolation.title": "생성된 페이지 및 플러그인 격리",
  "settings.securityControl.contentIsolation.description":
    "생성된 페이지와 플러그인 보기는 번들 리소스와 인라인 리소스만 불러오며, 플러그인이 선언한 요청 외에는 네트워크 요청을 하지 않습니다.",
  "settings.securityControl.contentIsolation.off":
    "끄면 이러한 페이지가 외부 리소스를 불러오고 네트워크를 사용할 수 있습니다. 애플리케이션이나 Node에 대한 접근 권한은 얻지 못합니다.",

  "settings.securityControl.secretRedaction.title": "비밀 정보 가리기",
  "settings.securityControl.secretRedaction.description":
    "로컬 로그, 진단 정보, 모델 입출력 기록 및 내보낸 로그의 키, 토큰, 비밀번호와 인증 헤더를 대체합니다.",
  "settings.securityControl.secretRedaction.off":
    "끄면 이러한 값이 그대로 기록됩니다. 자격 증명 저장소 파일은 내보낸 로그에 포함되지 않습니다.",

  "settings.securityControl.shareConfirmation.title": "게시 전 확인",
  "settings.securityControl.shareConfirmation.description":
    "공유 대화를 게시하려면 개인 정보를 검토했음을 확인해야 합니다.",
  "settings.securityControl.shareConfirmation.off": "끄면 공유 대화가 이 확인 없이 게시됩니다.",

  "settings.securityControl.updateVerification.title": "업데이트 확인",
  "settings.securityControl.updateVerification.description":
    "업데이트 피드에 체크섬이 있고 Windows에서는 설치 프로그램 서명이 유효한 경우에만 업데이트를 설치합니다.",
  "settings.securityControl.updateVerification.off":
    "끄면 이러한 확인에 실패한 업데이트는 실패한 항목을 알려 주는 대화 상자에서 확인한 후에만 설치됩니다.",

  "settings.securityControl.repetitionGuard.title": "반복 방지",
  "settings.securityControl.repetitionGuard.description":
    "반복 루프에 빠진 응답은 중지되고 다시 요청되며, 에이전트가 같은 도구 호출을 반복하거나 같은 결과를 받으면 알림이 추가됩니다.",
  "settings.securityControl.repetitionGuard.off":
    "끄면 응답이 끝까지 실행되며 반복 알림이 추가되지 않습니다.",

  "settings.securityControl.executableOpenConfirmation.title": "실행 파일을 열기 전 확인",
  "settings.securityControl.executableOpenConfirmation.description":
    "시스템이 프로그램이나 스크립트로 실행할 파일을 열기 전에 확인을 요청합니다.",
  "settings.securityControl.executableOpenConfirmation.off":
    "끄면 이러한 파일이 확인 없이 열립니다.",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "이 컴퓨터의 기록",
  "settings.securityControl.records.intro":
    "아래의 각 기록은 해당 스위치가 켜져 있는 동안에만 보관됩니다. 이 스위치는 데스크톱 애플리케이션, 그 서비스, 애플리케이션이 시작하는 에이전트 및 로컬 코어에 적용됩니다.",
  "settings.securityControl.records.notAffected":
    "이 스위치는 대화, 설정, 자격 증명 및 페어링된 기기에 영향을 주지 않습니다.",
  "settings.securityControl.records.logFiles.title": "애플리케이션 및 에이전트 로그 파일",
  "settings.securityControl.records.logFiles.description":
    "데스크톱 애플리케이션, 그 서비스, 애플리케이션이 시작하는 에이전트 및 로컬 코어는 이 컴퓨터에 진단 로그 파일을 기록합니다. 도움말 > 로그 내보내기에서 문제 보고용으로 수집할 수 있습니다.",
  "settings.securityControl.records.logFiles.off":
    "끄면 로그 파일에 아무것도 기록되지 않으며 로그 내보내기를 사용할 수 없습니다. 치명적인 오류가 발생하면 표준 오류 출력에 짧은 한 줄이 기록될 수 있습니다.",
  "settings.securityControl.records.logFiles.delete":
    "삭제하면 애플리케이션, 에이전트 및 로컬 코어의 로그 파일, 스킬 활성화 로그, 확장 프로그램 활동 로그가 제거됩니다.",
  "settings.securityControl.records.usageRecords.title": "사용량 기록",
  "settings.securityControl.records.usageRecords.description":
    "모델 요청, 턴 및 도구 호출마다 토큰 수와 소요 시간이 기록됩니다. 사용량 페이지와 작업의 토큰 합계는 이 기록을 기반으로 합니다.",
  "settings.securityControl.records.usageRecords.off":
    "끄면 아무것도 기록되지 않으며 사용량 페이지에 데이터가 표시되지 않습니다.",
  "settings.securityControl.records.usageRecords.delete":
    "삭제하면 모델, 턴 및 도구의 사용량 기록이 제거됩니다. 대화는 유지됩니다.",
  "settings.securityControl.records.modelIo.title": "모델 입력 및 출력 기록",
  "settings.securityControl.records.modelIo.description":
    "모델 호출 기록 보기를 위해 모델 요청과 응답을 이 컴퓨터에 저장합니다. 오래된 기록은 자동으로 삭제되며, 비밀 정보 가리기가 켜져 있는 동안에는 비밀 정보가 가려집니다.",
  "settings.securityControl.records.modelIo.off": "끄면 모델 요청과 응답이 저장되지 않습니다.",
  "settings.securityControl.records.modelIo.delete":
    "삭제하면 저장된 모델 요청과 응답이 제거됩니다.",
  "settings.securityControl.records.debugSnapshots.title": "세션 디버그 스냅샷",
  "settings.securityControl.records.debugSnapshots.description":
    "최근 모델 요청의 네트워크 상태, 소요 시간 및 캐시 수치를 대화의 개발자 도구용으로 메모리에 보관합니다. 디스크에는 기록되지 않습니다.",
  "settings.securityControl.records.debugSnapshots.off":
    "끄면 아무것도 보관되지 않으며 지금까지 보관된 스냅샷은 삭제됩니다.",
  "settings.securityControl.records.confirm.title": "이 기록을 끄시겠습니까?",
  "settings.securityControl.records.confirm.description":
    "스위치를 끄면 더 이상 기록되지 않습니다. 지금까지 기록된 내용은 보관하거나 삭제할 수 있습니다.",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "스위치를 끄면 더 이상 기록되지 않습니다. 지금까지 기록된 내용은 보관되며 데스크톱 애플리케이션에서 삭제할 수 있습니다.",
  "settings.securityControl.records.confirm.cancel": "취소",
  "settings.securityControl.records.confirm.keep": "끄고 보관",
  "settings.securityControl.records.confirm.turnOff": "끄기",
  "settings.securityControl.records.confirm.delete": "끄고 삭제",
  "settings.securityControl.records.deleted": "기록된 데이터를 삭제했습니다.",
  "settings.securityControl.records.deleteFailed":
    "스위치는 꺼졌지만 기록된 데이터를 삭제할 수 없습니다.",
  "settings.securityControl.records.usageOff.title": "사용량 기록이 꺼져 있습니다",
  "settings.securityControl.records.usageOff.description":
    "이 페이지는 사용량 기록이 켜져 있는 동안의 사용량만 표시합니다. 켜면 지금부터 사용량이 기록됩니다.",
  "settings.securityControl.records.debugOff":
    "세션 디버그 스냅샷이 꺼져 있습니다. 여기에서 요청 세부 정보를 보려면 설정 > 보안 및 제어에서 켜십시오.",
};

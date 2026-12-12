/** Agent connections card (specs/anet-components.md, "Agent connections"), Korean copy. Keys match en-US.ts. */
export const anetAgentConnectionsMessagesKoKR: Record<string, string> = {
  "anetComponents.agents.title": "에이전트 연결",
  "anetComponents.agents.description":
    "이 컴퓨터의 Claude Code를 ANet Inbox에 연결합니다. 자동으로 설치되는 항목은 없으며, 각 변경 사항은 전체 내용이 표시되고 확인한 후에만 적용됩니다.",
  "anetComponents.agents.loading": "에이전트 연결을 읽는 중",
  "anetComponents.agents.planning": "변경 사항을 준비하는 중",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox가 설치되어 있지 않습니다. 에이전트를 연결하려면 ANet 구성 요소에서 ANet Inbox를 설치하십시오.",
  "anetComponents.agents.availability.inbox-too-old":
    "설치된 ANet Inbox는 에이전트 연결을 제공하지 않습니다. ANet Inbox를 버전 0.2.0 이상으로 업데이트하십시오.",
  "anetComponents.agents.availability.failed": "에이전트 연결을 읽지 못했습니다. {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}(위치: {path}).",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code(위치: {path}).",
  "anetComponents.agents.claude.missing":
    "이 컴퓨터에서 Claude Code를 찾을 수 없습니다. 이 경우에도 Claude Code용 설정은 준비할 수 있습니다.",
  "anetComponents.agents.settings.error": "설정 파일 {path}을(를) 읽지 못했습니다: {detail}",
  "anetComponents.agents.binaryMissing":
    "설치된 훅이 더 이상 존재하지 않는 프로그램을 호출합니다. 훅을 업데이트하여 복구하십시오.",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox가 실행 중이 아닙니다. ANet Inbox가 실행될 때까지 Claude Code는 터미널에서 확인을 요청합니다.",
  "anetComponents.agents.switch.decisions": "페어링된 기기에서 결정",
  "anetComponents.agents.switch.decisions.description":
    "Claude Code의 권한 요청, 질문, 계획 승인이 페어링된 기기로 전송됩니다. 응답이 없으면 Claude Code는 터미널에서 확인을 요청합니다.",
  "anetComponents.agents.switch.progress": "진행 상황 및 메시지",
  "anetComponents.agents.switch.progress.description":
    "Claude Code 세션의 각 턴은 마일스톤과 결과가 포함된 작업이 되며, 소유자의 메시지는 세션에 전달됩니다.",
  "anetComponents.agents.switch.tools": "에이전트용 도구",
  "anetComponents.agents.switch.tools.description":
    "Claude Code용 ANet Inbox MCP 서버를 등록하여 에이전트가 직접 알림을 보내고, 질문하고, 작업을 보고할 수 있게 합니다.",
  "anetComponents.agents.partial": "일부 설치됨",
  "anetComponents.agents.update.description":
    "설치된 연결이 이 버전의 ANet Inbox에서 제공하는 연결과 다릅니다.",
  "anetComponents.agents.update.hooks": "훅 업데이트",
  "anetComponents.agents.update.mcp": "MCP 등록 업데이트",
  "anetComponents.agents.confirm.title.hooksInstall": "ANet Inbox 훅 설치",
  "anetComponents.agents.confirm.title.hooksUninstall": "ANet Inbox 훅 제거",
  "anetComponents.agents.confirm.title.hooksUpdate": "ANet Inbox 훅 업데이트",
  "anetComponents.agents.confirm.title.mcpInstall": "ANet Inbox MCP 서버 등록",
  "anetComponents.agents.confirm.title.mcpUninstall": "ANet Inbox MCP 서버 제거",
  "anetComponents.agents.confirm.title.mcpUpdate": "ANet Inbox MCP 서버 업데이트",
  "anetComponents.agents.confirm.description":
    "다음은 ANet Inbox가 보고한 정확한 변경 사항입니다. 다른 모든 항목과 설정은 유지됩니다.",
  "anetComponents.agents.confirm.replanned":
    "변경 사항을 준비한 후 파일이 변경되어 아무것도 적용되지 않았습니다. 다음은 새 변경 사항입니다.",
  "anetComponents.agents.confirm.apply": "변경 사항 적용",
  "anetComponents.agents.change.file": "파일",
  "anetComponents.agents.change.profiles": "프로필",
  "anetComponents.agents.change.scope": "범위",
  "anetComponents.agents.change.backup": "현재 파일의 사본이 같은 폴더에 보관됩니다.",
  "anetComponents.agents.change.nothing":
    "변경할 내용이 없습니다. 요청한 설정이 이미 적용되어 있습니다.",
  "anetComponents.agents.change.remove": "제거할 항목: {count}",
  "anetComponents.agents.change.add": "추가할 항목: {count}",
  "anetComponents.agents.change.run": "실행할 명령: {count}",
  "anetComponents.agents.change.entry": "프로필 {profile}, 제한 시간 {timeout}초",
  "anetComponents.agents.change.async": "백그라운드에서 실행",
  "anetComponents.agents.outcome.done": "변경 사항이 적용되었습니다.",
  "anetComponents.agents.outcome.failed": "변경 사항이 적용되지 않았습니다. {detail}",
  "anetComponents.agents.outcome.unavailable":
    "ANet Inbox에서 이 변경을 수행할 수 없습니다. {detail}",
  "anetComponents.agents.outcome.busy": "다른 변경이 진행 중입니다. 완료된 후 다시 시도하십시오.",
};

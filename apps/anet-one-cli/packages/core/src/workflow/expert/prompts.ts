import {
  type ExpertWorkflowRunSnapshot,
  type WorkflowDefinition,
  type WorkflowGraph,
  type WorkflowGraphEdge,
  type WorkflowGraphNode,
  type WorkflowNodeStatus,
  type WorkflowPhaseDefinition,
} from "@anet-one/contracts";
import {
  promptText,
  WORKFLOW_ARTIFACTS_PROMPT,
  WORKFLOW_EXPERT_GRAPH_CONTRACT_PROMPT,
  WORKFLOW_EXPERT_NODE_PROMPT,
  WORKFLOW_EXPERT_PHASE_PROMPT,
  WORKFLOW_NO_ARTIFACTS_PROMPT,
  WORKFLOW_NODE_INSTRUCTIONS_PROMPT,
  WORKFLOW_NODE_OBJECTIVE_PROMPT,
} from "@anet-one/shared/prompts";
import { workflowDefinitionPhaseMap } from "../definition.js";
import { phaseNodeId } from "./ids.js";

/** 前序产物清单；没有时给固定的一句（registry 的 workflow.artifacts / workflow.artifacts.none）。 */
function previousArtifactsText(snapshot: ExpertWorkflowRunSnapshot): string {
  const previousArtifacts = snapshot.artifacts
    .map((artifact) => `- ${artifact.label}: ${artifact.path}`)
    .join("\n");
  return previousArtifacts.length > 0
    ? promptText(WORKFLOW_ARTIFACTS_PROMPT, { artifacts: previousArtifacts })
    : promptText(WORKFLOW_NO_ARTIFACTS_PROMPT);
}

export function buildPhasePrompt(
  snapshot: ExpertWorkflowRunSnapshot,
  definition: WorkflowPhaseDefinition,
): string {
  const graphContract =
    definition.seedGraphFromArtifact !== undefined
      ? `\n\n${promptText(WORKFLOW_EXPERT_GRAPH_CONTRACT_PROMPT, {
          targetPhase: definition.seedGraphFromArtifact.targetPhase,
        })}`
      : "";
  return promptText(WORKFLOW_EXPERT_PHASE_PROMPT, {
    phase: definition.phase,
    runId: snapshot.runId,
    cwd: snapshot.cwd,
    task: snapshot.task,
    clarifyMaxRounds: String(snapshot.strategy.clarify.maxRounds),
    clarifyMinRounds: String(snapshot.strategy.clarify.minRounds),
    confidenceThreshold: String(snapshot.strategy.clarify.confidenceThreshold),
    frontierTarget: String(snapshot.strategy.executor.frontierTarget),
    maxConcurrentLoops: String(snapshot.strategy.executor.maxConcurrentLoops),
    maxPlannerRuns: String(snapshot.strategy.executor.maxPlannerRuns),
    reactLoopMaxRounds: String(snapshot.strategy.reactLoop.maxRounds),
    finalCriticMaxIterations: String(snapshot.strategy.finalCritic.maxIterations),
    objective: definition.description,
    artifacts: previousArtifactsText(snapshot),
    graphContract,
  });
}

export function buildScheduledNodePrompt(
  snapshot: ExpertWorkflowRunSnapshot,
  definition: WorkflowPhaseDefinition,
  node: WorkflowGraphNode,
): string {
  if (node.phase === definition.phase && node.kind === "phase") {
    return buildPhasePrompt(snapshot, definition);
  }
  // 节点目标与节点提示可有可无，各占一行，接在 Node id 行之后。
  const details = [
    ...(node.description
      ? [promptText(WORKFLOW_NODE_OBJECTIVE_PROMPT, { objective: node.description })]
      : []),
    ...(node.prompt
      ? [promptText(WORKFLOW_NODE_INSTRUCTIONS_PROMPT, { prompt: node.prompt })]
      : []),
  ]
    .map((line) => `\n${line}`)
    .join("");
  return promptText(WORKFLOW_EXPERT_NODE_PROMPT, {
    phase: definition.phase,
    runId: snapshot.runId,
    cwd: snapshot.cwd,
    task: snapshot.task,
    title: node.title,
    nodeId: node.id,
    details,
    maxConcurrentLoops: String(snapshot.strategy.executor.maxConcurrentLoops),
    reactLoopMaxRounds: String(snapshot.strategy.reactLoop.maxRounds),
    artifacts: previousArtifactsText(snapshot),
  });
}

export function buildScheduledPhaseSummary(
  snapshot: ExpertWorkflowRunSnapshot,
  phase: string,
): string {
  const activities = snapshot.activities.filter((activity) => activity.phase === phase);
  const activityLines = activities.map(
    (activity) =>
      `- ${activity.nodeId ?? activity.activityId}: ${activity.status}${activity.artifactPath ? ` (${activity.artifactPath})` : ""}${activity.error ? ` error=${activity.error}` : ""}`,
  );
  const nodeLines = snapshot.graph.nodes
    .filter((node) => node.phase === phase || node.kind === "task")
    .map(
      (node) =>
        `- ${node.id}: ${node.status}${node.attempts ? ` attempts=${node.attempts}` : ""}${node.error ? ` error=${node.error}` : ""}`,
    );
  return [
    `# ${phase} Scheduler Summary`,
    "",
    `Run: ${snapshot.runId}`,
    `Status: ${snapshot.status}`,
    `Updated: ${snapshot.updatedAt}`,
    "",
    "## Nodes",
    "",
    ...(nodeLines.length > 0 ? nodeLines : ["- No scheduled nodes."]),
    "",
    "## Activities",
    "",
    ...(activityLines.length > 0 ? activityLines : ["- No activities."]),
    "",
  ].join("\n");
}

export function buildReport(snapshot: ExpertWorkflowRunSnapshot): string {
  const phaseLines = snapshot.phases.map(
    (phase) =>
      `- ${phase.phase}: ${phase.status}${phase.artifactPath ? ` (${phase.artifactPath})` : ""}`,
  );
  return [
    `# Workflow Report`,
    "",
    `Run: ${snapshot.runId}`,
    `Task: ${snapshot.task}`,
    `Status: ${snapshot.status}`,
    `Directory: ${snapshot.cwd}`,
    `Created: ${snapshot.createdAt}`,
    `Updated: ${snapshot.updatedAt}`,
    "",
    "## Phases",
    "",
    ...phaseLines,
    "",
    "## Activities",
    "",
    ...snapshot.activities.map(
      (activity) =>
        `- ${activity.phase}: ${activity.status} (${activity.activityId})${activity.sessionId ? ` session=${activity.sessionId}` : ""}${activity.turnId ? ` turn=${activity.turnId}` : ""}`,
    ),
    "",
    "## Artifacts",
    "",
    ...snapshot.artifacts.map((artifact) => `- ${artifact.label}: ${artifact.path}`),
    "",
  ].join("\n");
}

export function createPhaseGraph(definition: WorkflowDefinition): WorkflowGraph {
  const phaseDefinitions = workflowDefinitionPhaseMap(definition);
  const nodes: WorkflowGraphNode[] = definition.phaseOrder.map((phase) => {
    const phaseDefinition = phaseDefinitions.get(phase);
    if (!phaseDefinition) {
      throw new Error(`${definition.title} definition is missing phase: ${phase}`);
    }
    return {
      dependsOn: [],
      description: phaseDefinition.description,
      id: phaseNodeId(phaseDefinition.phase),
      kind: "phase",
      phase: phaseDefinition.phase,
      status: "pending",
      title: phaseDefinition.title,
    };
  });
  const edges: WorkflowGraphEdge[] = [];
  for (let index = 1; index < definition.phaseOrder.length; index++) {
    const previous = definition.phaseOrder[index - 1]!;
    const current = definition.phaseOrder[index]!;
    edges.push({
      from: phaseNodeId(previous),
      to: phaseNodeId(current),
    });
    const node = nodes[index]!;
    node.dependsOn = [phaseNodeId(previous)];
  }
  return { collections: [], edges, nodes };
}

export function updateGraphNodeStatus(
  graph: WorkflowGraph,
  phase: string,
  status: WorkflowNodeStatus | undefined,
): WorkflowGraph {
  if (!status) return graph;
  const targetNodeId = phaseNodeId(phase);
  return {
    collections: graph.collections,
    edges: graph.edges,
    nodes: graph.nodes.map((node) =>
      node.id === targetNodeId && node.kind === "phase"
        ? {
            ...node,
            status,
          }
        : node,
    ),
  };
}

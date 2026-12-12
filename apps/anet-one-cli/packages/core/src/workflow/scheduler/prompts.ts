import type {
  WorkflowGraphCollection,
  WorkflowGraphNode,
  WorkflowRunSnapshot,
} from "@anet-one/contracts";
import {
  promptText,
  WORKFLOW_ARTIFACTS_PROMPT,
  WORKFLOW_NO_ARTIFACTS_PROMPT,
  WORKFLOW_NODE_INSTRUCTIONS_PROMPT,
  WORKFLOW_NODE_OBJECTIVE_PROMPT,
  WORKFLOW_SCHEDULER_NODE_PROMPT,
  WORKFLOW_SCHEDULER_PLANNER_GOAL_PROMPT,
  WORKFLOW_SCHEDULER_PLANNER_METRIC_PROMPT,
  WORKFLOW_SCHEDULER_PLANNER_NO_NODES_PROMPT,
  WORKFLOW_SCHEDULER_PLANNER_NODES_PROMPT,
  WORKFLOW_SCHEDULER_PLANNER_PROMPT,
} from "@anet-one/shared/prompts";
import { collectionNodeIdsForGraph, nodeById } from "./graph.js";

export function buildDefaultNodePrompt(
  snapshot: WorkflowRunSnapshot,
  node: WorkflowGraphNode,
  phase: string,
): string {
  const previousArtifacts = snapshot.artifacts
    .map((artifact) => `- ${artifact.label}: ${artifact.path}`)
    .join("\n");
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
  return promptText(WORKFLOW_SCHEDULER_NODE_PROMPT, {
    phase,
    runId: snapshot.runId,
    cwd: snapshot.cwd,
    task: snapshot.task,
    title: node.title,
    nodeId: node.id,
    details,
    artifacts:
      previousArtifacts.length > 0
        ? promptText(WORKFLOW_ARTIFACTS_PROMPT, { artifacts: previousArtifacts })
        : promptText(WORKFLOW_NO_ARTIFACTS_PROMPT),
  });
}

export function buildDefaultPlannerPrompt(
  snapshot: WorkflowRunSnapshot,
  collection: WorkflowGraphCollection,
  phase: string,
): string {
  const collectionNodes = collectionNodeIdsForGraph(collection, snapshot.graph)
    .map((nodeId) => nodeById(snapshot.graph, nodeId))
    .filter((node): node is WorkflowGraphNode => node !== undefined)
    .map(
      (node) =>
        `- ${node.id} [${node.status}]: ${node.title}${node.description ? ` - ${node.description}` : ""}`,
    )
    .join("\n");
  // 集合目标与指标可有可无，各占一行，接在 Collection id 行之后。
  const details = [
    ...(collection.goal
      ? [promptText(WORKFLOW_SCHEDULER_PLANNER_GOAL_PROMPT, { goal: collection.goal })]
      : []),
    ...(collection.metric
      ? [promptText(WORKFLOW_SCHEDULER_PLANNER_METRIC_PROMPT, { metric: collection.metric })]
      : []),
  ]
    .map((line) => `\n${line}`)
    .join("");
  return promptText(WORKFLOW_SCHEDULER_PLANNER_PROMPT, {
    phase,
    runId: snapshot.runId,
    cwd: snapshot.cwd,
    task: snapshot.task,
    collection: collection.title ?? collection.collectionId,
    collectionId: collection.collectionId,
    details,
    nodes:
      collectionNodes.length > 0
        ? promptText(WORKFLOW_SCHEDULER_PLANNER_NODES_PROMPT, { nodes: collectionNodes })
        : promptText(WORKFLOW_SCHEDULER_PLANNER_NO_NODES_PROMPT),
  });
}

export function safeArtifactName(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "node";
}

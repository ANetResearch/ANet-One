import {
  anetOneWorkspaceUpdateRecordsParamsSchema,
  getRecordState,
  setRecordState,
} from "@anet-one/shared";
import { clearSessionDebug } from "./session-debug.js";
import { parseParams, type ANetOneProtocolAgentServerContext } from "./server-types.js";

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst). The switches
 * are app settings of the desktop; the Host that started this agent sends their state when the
 * agent is ready and on every change. The state is process-wide: the log file, the usage ledger,
 * the model input and output files and the session debug snapshots read it through
 * `isRecordEnabled` at the point of writing. An agent that never receives the request records
 * nothing, except that the standalone command line keeps its own log file.
 *
 * Session debug snapshots live only in this process; turning the switch off drops them at once.
 */
export function updateRecords(context: ANetOneProtocolAgentServerContext, rawParams: unknown) {
  const params = parseParams(anetOneWorkspaceUpdateRecordsParamsSchema, rawParams);
  setRecordState(params.records);
  if (!params.records.debugSnapshots) {
    for (const record of context.sessions.values()) clearSessionDebug(record);
  }
  return {
    workspace: params.workspace,
    records: { ...getRecordState() },
  };
}

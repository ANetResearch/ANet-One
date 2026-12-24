import { describe, expect, it } from "vitest";
import { RemoteServiceAccess } from "../../client/src/remoteServiceAccess.js";

/* The coordinator of this computer (svc:agent-host) reaches the window only through the desktop
   base attachment, which declares it (ia-spec 2.12.1: subtasks never notify). Other connections
   (remote workspaces, the web, the phone relay) do not create the proxy. */

function fakeClient(requested: string[]) {
  return {
    getChannel(name: string) {
      requested.push(name);
      return {
        call: async () => undefined,
        listen: () => () => undefined,
      };
    },
  };
}

describe("the agent host service of the window", () => {
  it("is created only when the connection declares it", () => {
    const declared: string[] = [];
    const desktop = new RemoteServiceAccess(fakeClient(declared) as never, {
      anetInboxService: true,
      agentHostService: true,
    });
    expect(desktop.agentHostService).toBeDefined();
    expect(declared).toContain("agent-host");
    expect(typeof desktop.agentHostService?.getTaskActivity).toBe("function");

    const other: string[] = [];
    const remote = new RemoteServiceAccess(fakeClient(other) as never, { anetInboxService: true });
    expect(remote.agentHostService).toBeUndefined();
    expect(other).not.toContain("agent-host");
  });
});

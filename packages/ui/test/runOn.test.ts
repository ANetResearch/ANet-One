// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import type { RunOnComputerInput, RunOnInput, RunOnTarget } from "@/task-screen/contract.js";
import {
  isRunOnTargetAvailable,
  parseRunOnChoice,
  restoreRunOnChoice,
  RUN_ON_DEFAULT_TARGET,
  runOnChipParts,
  runOnSectionsOf,
  serializeRunOnChoice,
} from "@/task-screen/domain/runOn.js";
import { RUN_ON_STORAGE_KEY, useRunOnChoice } from "@/task-screen/app/runOnComputers.js";
import { runOnProjectGroups } from "@/project-sidebar/runOnProjectGroups.js";

/** Run on of New task (ia-spec 2.7): sections, gates, unreachable computers, the last choice. */
function computer(overrides: Partial<RunOnComputerInput> = {}): RunOnComputerInput {
  return {
    aid: "aid-mini",
    name: "Mac mini",
    peer: false,
    reachable: true,
    features: ["task", "start"],
    projects: [
      { id: "p-anet", name: "ANet Tasks" },
      { id: "p-one", name: "anet-one", usedAt: 2_000 },
    ],
    ...overrides,
  };
}

function input(overrides: Partial<RunOnInput> = {}): RunOnInput {
  return {
    thisComputer: [
      { id: "reports", name: "Reports", usedAt: 3_000 },
      { id: "one", name: "anet-one", usedAt: 5_000 },
    ],
    remoteHosts: [{ id: "build-01", name: "build-01" }],
    connections: true,
    computers: [computer()],
    query: "",
    ...overrides,
  };
}

describe("Run on sections", () => {
  it("lists this computer's ten most recently used projects, No project and Choose a folder", () => {
    const projects = Array.from({ length: 14 }, (_, index) => ({
      id: `p${index}`,
      name: `Project ${index}`,
      usedAt: index * 10,
    }));
    const sections = runOnSectionsOf(input({ thisComputer: projects }));
    expect(sections.thisComputer.projects.map((project) => project.id)).toEqual([
      "p13",
      "p12",
      "p11",
      "p10",
      "p9",
      "p8",
      "p7",
      "p6",
      "p5",
      "p4",
    ]);
    expect(sections.thisComputer.noProject).toBe(true);
    expect(sections.thisComputer.chooseFolder).toBe(true);
  });

  it("shows Remote hosts only with Connections on and at least one host", () => {
    expect(runOnSectionsOf(input()).remoteHosts).toEqual([{ id: "build-01", name: "build-01" }]);
    expect(runOnSectionsOf(input({ connections: false })).remoteHosts).toBeNull();
    expect(runOnSectionsOf(input({ remoteHosts: [] })).remoteHosts).toBeNull();
  });

  it("offers another computer's projects only with feature start and its projects read", () => {
    const withProjects = runOnSectionsOf(input()).otherComputers!;
    expect(withProjects[0]!.projects?.map((project) => project.name)).toEqual([
      "anet-one",
      "ANet Tasks",
    ]);
    const older = runOnSectionsOf(input({ computers: [computer({ features: ["task"] })] }));
    expect(older.otherComputers![0]!.projects).toBeNull();
    const unknown = runOnSectionsOf(input({ computers: [computer({ features: null })] }));
    expect(unknown.otherComputers![0]!.projects).toBeNull();
    const unread = runOnSectionsOf(input({ computers: [computer({ projects: null })] }));
    expect(unread.otherComputers![0]!.projects).toBeNull();
  });

  it("lists a computer that does not respond, but not as selectable, and leaves out peers", () => {
    const sections = runOnSectionsOf(
      input({
        computers: [
          computer({ aid: "aid-linux", name: "Linux server", reachable: false }),
          computer({ aid: "aid-peer", name: "Colleague", peer: true }),
          computer({ aid: "aid-new", name: "New laptop", reachable: null, features: null }),
        ],
      }),
    );
    expect(sections.otherComputers).toEqual([
      expect.objectContaining({ aid: "aid-linux", selectable: false, notResponding: true }),
      expect.objectContaining({ aid: "aid-new", selectable: true, notResponding: false }),
    ]);
    expect(runOnSectionsOf(input({ computers: [] })).otherComputers).toBeNull();
    expect(
      runOnSectionsOf(input({ computers: [computer({ peer: true })] })).otherComputers,
    ).toBeNull();
  });

  it("filters every section by the search text", () => {
    const sections = runOnSectionsOf(input({ query: "anet" }));
    expect(sections.thisComputer.projects.map((project) => project.name)).toEqual(["anet-one"]);
    expect(sections.remoteHosts).toEqual([]);
    expect(sections.otherComputers![0]!.projects?.map((project) => project.name)).toEqual([
      "anet-one",
      "ANet Tasks",
    ]);
    expect(runOnSectionsOf(input({ query: "mini" })).otherComputers).toHaveLength(1);
    expect(runOnSectionsOf(input({ query: "zzz" })).otherComputers).toEqual([]);
  });
});

describe("the last Run on choice", () => {
  const onMini: RunOnTarget = {
    kind: "computer",
    aid: "aid-mini",
    name: "Mac mini",
    project: { id: "p-one", name: "anet-one" },
  };

  it("round-trips through storage and rejects broken values", () => {
    for (const target of [
      RUN_ON_DEFAULT_TARGET,
      { kind: "this", project: { id: "reports", name: "Reports" } } as RunOnTarget,
      { kind: "remote-host", host: { id: "build-01", name: "build-01" } } as RunOnTarget,
      onMini,
    ]) {
      expect(parseRunOnChoice(serializeRunOnChoice(target))).toEqual(target);
    }
    expect(parseRunOnChoice(null)).toBeNull();
    expect(parseRunOnChoice("not json")).toBeNull();
    expect(parseRunOnChoice(JSON.stringify({ v: 2, target: RUN_ON_DEFAULT_TARGET }))).toBeNull();
    expect(parseRunOnChoice(JSON.stringify({ v: 1, target: { kind: "elsewhere" } }))).toBeNull();
  });

  it("keeps the last choice while it can still be chosen, else falls back to This computer", () => {
    expect(restoreRunOnChoice(onMini, input())).toEqual(onMini);
    expect(restoreRunOnChoice(onMini, null)).toEqual(onMini);
    expect(restoreRunOnChoice(null, input())).toEqual(RUN_ON_DEFAULT_TARGET);
    expect(
      restoreRunOnChoice(onMini, input({ computers: [computer({ reachable: false })] })),
    ).toEqual(RUN_ON_DEFAULT_TARGET);
    expect(restoreRunOnChoice(onMini, input({ computers: [] }))).toEqual(RUN_ON_DEFAULT_TARGET);
    expect(
      isRunOnTargetAvailable(
        { kind: "remote-host", host: { id: "build-01", name: "build-01" } },
        input({ connections: false }),
      ),
    ).toBe(false);
    expect(
      isRunOnTargetAvailable({ kind: "this", project: { id: "gone", name: "Gone" } }, input()),
    ).toBe(false);
  });

  it("names the chip by place and project", () => {
    expect(runOnChipParts(RUN_ON_DEFAULT_TARGET)).toEqual({ place: null, project: null });
    expect(runOnChipParts(onMini)).toEqual({ place: "Mac mini", project: "anet-one" });
  });

  describe("in the window", () => {
    afterEach(() => localStorage.clear());

    it("remembers the choice for the next New task", async () => {
      let current: readonly [RunOnTarget, (target: RunOnTarget) => void] | null = null;
      function Probe() {
        current = useRunOnChoice();
        return null;
      }
      const first = createRoot(document.createElement("div"));
      await act(async () => first.render(createElement(Probe)));
      expect(current![0]).toEqual(RUN_ON_DEFAULT_TARGET);
      await act(async () => current![1](onMini));
      expect(parseRunOnChoice(localStorage.getItem(RUN_ON_STORAGE_KEY))).toEqual(onMini);
      await act(async () => first.unmount());
      const second = createRoot(document.createElement("div"));
      await act(async () => second.render(createElement(Probe)));
      expect(current![0]).toEqual(onMini);
      await act(async () => second.unmount());
    });
  });
});

describe("the project groups of the draft's menu", () => {
  const projects = [
    { id: "reports", hostId: null },
    { id: "build", hostId: "host-1" },
    { id: "listed", hostId: null },
  ] as const;
  const options = {
    hostId: null,
    entryIdOf: (project: (typeof projects)[number]) => (project.id === "listed" ? "e1" : null),
    hosts: [{ id: "host-1" }],
  };

  it("lists This computer, then the remote hosts with Connections", () => {
    const groups = runOnProjectGroups(projects, { ...options, connections: true });
    expect(groups.thisComputer.map((project) => project.id)).toEqual(["reports"]);
    expect(groups.remoteHosts.map((project) => project.id)).toEqual(["build", "listed"]);
  });

  it("offers no remote host without Connections, unless the task is already on one", () => {
    expect(runOnProjectGroups(projects, { ...options, connections: false }).remoteHosts).toEqual(
      [],
    );
    expect(
      runOnProjectGroups(projects, { ...options, connections: false, hostId: "host-1" })
        .remoteHosts,
    ).toHaveLength(2);
  });
});

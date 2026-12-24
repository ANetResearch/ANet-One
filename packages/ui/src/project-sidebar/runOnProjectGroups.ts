/**
 * The two project groups of the draft's project menu under Run on (ia-spec 2.7): This computer,
 * then the remote hosts. A remote host's projects are offered only with Connections on
 * (ia-spec 2.10.2), unless the task being drafted is already on a remote host.
 */
export function runOnProjectGroups<P extends { readonly hostId?: string | null }>(
  projects: readonly P[],
  options: {
    readonly connections: boolean;
    /** The remote host of the task being drafted, or null on this computer. */
    readonly hostId: string | null;
    /** The project's entry in the remote directory, when it has one. */
    readonly entryIdOf: (project: P) => string | null | undefined;
    readonly hosts: readonly { readonly id: string }[];
  },
): { readonly thisComputer: P[]; readonly remoteHosts: P[] } {
  const remote = (project: P) =>
    Boolean(options.entryIdOf(project)) || options.hosts.some((host) => host.id === project.hostId);
  const offered =
    options.connections || options.hostId
      ? projects
      : projects.filter((project) => !remote(project));
  return {
    thisComputer: offered.filter((project) => !remote(project)),
    remoteHosts: offered.filter(remote),
  };
}

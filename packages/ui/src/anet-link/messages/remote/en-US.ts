/**
 * English copy (source language) of the ANet page's other computers (specs/anet-inbox-link.md,
 * "Other computers"). The keys of every locale file must match these.
 */
export const anetLinkRemoteMessagesEnUS: Record<string, string> = {
  "anetLink.section.computers": "Computers",

  "anetLink.computers.title": "Other computers",
  "anetLink.computers.description":
    "Computers whose ANet Inbox this computer has joined. Their agents' tasks appear in the Tasks section and their requests in Pending approvals; the ANet Inbox of each computer decides its own requests.",
  "anetLink.computers.loading": "Loading the other computers",
  "anetLink.computers.offline": "ANet Inbox is not available. The other computers cannot be read.",
  "anetLink.computers.unsupported":
    "Other computers require ANet Inbox 0.3.0 or later. The installed version does not offer them.",
  "anetLink.computers.empty": "This computer has not joined another computer.",
  "anetLink.computers.readOnly":
    "Computers are added, checked and removed on the computer itself. The list is shown for reference.",
  "anetLink.computers.add": "Add a computer",
  "anetLink.computers.kind.own": "My computer",
  "anetLink.computers.kind.peer": "Another person's computer",
  "anetLink.computers.openTasks": "Open tasks: {count}",
  "anetLink.computers.waiting": "Waiting for a decision: {count}",
  "anetLink.computers.joinedAt": "Joined {time}",
  "anetLink.computers.ownAid": "AID of this computer",
  "anetLink.computers.copyAid": "Copy AID",
  "anetLink.computers.aidCopied": "AID copied",
  "anetLink.computers.copyCommands": "Copy commands",
  "anetLink.computers.commandsCopied": "Commands copied",
  "anetLink.computers.check": "Check",
  "anetLink.computers.checkHint":
    "Contacts the computer and declares this computer to it as a computer of contract 1.1.",
  "anetLink.computers.checking": "Contacting the computer. This can take up to 20 seconds.",
  "anetLink.computers.checked": "Reachable: ANet Inbox {version}, contract {contract}.",
  "anetLink.computers.registered": "This computer is registered there with contract {contract}.",
  "anetLink.computers.unknownValue": "not stated",
  "anetLink.computers.refresh": "Refresh tasks",
  "anetLink.computers.refreshing": "Reading the computer's tasks. This can take up to 20 seconds.",
  "anetLink.computers.refreshed": "Tasks read: {count}.",
  "anetLink.computers.remove": "Remove",
  "anetLink.computers.removeConfirm.title": "Remove {name}?",
  "anetLink.computers.removeConfirm.description":
    "This computer leaves the device group of {name}. Its copy of the tasks and conversations of {name} is deleted, and answers and messages not yet delivered are withdrawn. {name} keeps this computer in its group until it is removed there as well.",
  "anetLink.computers.removeConfirm.keep": "Keep",
  "anetLink.computers.removeConfirm.action": "Remove computer",
  "anetLink.computers.removed": "{name} is removed.",
  "anetLink.computers.actionFailed": "The action could not be completed. Try again.",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox did not accept the pairing text. It is malformed or belongs to this computer.",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox did not accept the AID. It is malformed or belongs to this computer.",
  "anetLink.computers.refusal.no_window":
    "The pairing window has closed. Run anet-inbox pair on the other computer again.",
  "anetLink.computers.refusal.node_unavailable": "The anet node on this computer is not running.",
  "anetLink.computers.refusal.node_refused":
    "The anet node on this computer did not accept the other computer.",
  "anetLink.computers.refusal.timeout":
    "The other computer did not answer within 20 seconds. Check that its anet node and ANet Inbox are running.",
  "anetLink.computers.refusal.unreachable":
    "The other computer cannot be reached. Check that its anet node and ANet Inbox are running.",
  "anetLink.computers.refusal.refused":
    "The other computer refused. A pairing text is accepted only while its pairing window is open.",
  "anetLink.computers.refusal.unknown_request": "This computer no longer belongs to that computer.",
  "anetLink.computers.refusal.unsupported": "The installed ANet Inbox does not offer this.",
  "anetLink.computers.refusal.remote_read_only": "This can be changed on the computer itself.",
  "anetLink.computers.refusal.other": "ANet Inbox refused the request ({reason}).",

  "anetLink.computers.addDialog.description":
    "This computer joins the ANet Inbox of another computer and then shows the tasks and requests of its agents.",
  "anetLink.computers.addDialog.own": "My computer",
  "anetLink.computers.addDialog.peer": "Another person's computer",
  "anetLink.computers.addDialog.install.title": "1. Install ANet Inbox on the other computer",
  "anetLink.computers.addDialog.install.text":
    "On a Linux computer without ANet One, these commands download the installation script and the checksum file of the release, check the script against the checksums, show it for reading and run it. Continue only when the check reports OK. The script verifies the program it downloads in the same way and asks before it installs anything. The computer needs an anet node, version 0.3.9 or later, that is initialised and running.",
  "anetLink.computers.addDialog.install.setup":
    "Then declare ANet Inbox on the node and start it at login:",
  "anetLink.computers.addDialog.install.withANetOne":
    "On a computer with ANet One, ANet Inbox is installed from the Components section of the ANet page.",
  "anetLink.computers.addDialog.pair.title": "2. Show the pairing text on the other computer",
  "anetLink.computers.addDialog.pair.text":
    "The command opens a pairing window for three minutes and prints the pairing text. With --minutes 10 the window stays open for ten minutes.",
  "anetLink.computers.addDialog.paste.title": "3. Paste the pairing text",
  "anetLink.computers.addDialog.paste.label": "Pairing text",
  "anetLink.computers.addDialog.problem.format": "This is not an ANet Inbox pairing text.",
  "anetLink.computers.addDialog.problem.expired":
    "The pairing window has closed. Run anet-inbox pair on the other computer again.",
  "anetLink.computers.addDialog.problem.own": "This is the pairing text of this computer.",
  "anetLink.computers.addDialog.confirm.title": "Computer to join",
  "anetLink.computers.addDialog.confirm.name": "Name",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "No name given",
  "anetLink.computers.addDialog.confirm.remaining": "The pairing window closes {time}.",
  "anetLink.computers.addDialog.confirm.compare":
    "Compare the name and the AID with those shown on the other computer before joining.",
  "anetLink.computers.addDialog.confirm.already":
    "This computer already belongs to {name}. Joining again renews the membership.",
  "anetLink.computers.addDialog.join": "Join",
  "anetLink.computers.addDialog.joining": "Joining",
  "anetLink.computers.joined": "This computer joined {name}.",
  "anetLink.computers.addDialog.peer.text":
    "Another person can let this computer work with the agents of chosen threads on their computer through a collaborator grant. Give that person the AID of this computer. Once the grant is made, enter the AID of their computer and a name for it.",
  "anetLink.computers.addDialog.peer.aid": "AID of the other computer",
  "anetLink.computers.addDialog.peer.aidInvalid": "An AID has 59 characters and starts with bafy.",
  "anetLink.computers.addDialog.peer.aidOwn": "This is the AID of this computer.",
  "anetLink.computers.addDialog.peer.aidAlready":
    "This computer already lists {name} with this AID.",
  "anetLink.computers.addDialog.peer.name": "Name",
  "anetLink.computers.addDialog.peer.nameInvalid": "A name has 1 to 32 bytes.",
  "anetLink.computers.addDialog.peer.limits":
    "Requests of another person's computer can be allowed here only at low risk and only once. The ANet Inbox of that person decides what this computer sees and may do.",
  "anetLink.computers.addDialog.peer.add": "Add computer",
  "anetLink.computers.addDialog.peer.added": "{name} is added.",

  "anetLink.approvals.peerLowRiskOnly":
    "This request comes from another person's computer. Only low-risk requests from it can be allowed, and only once.",
  "anetLink.remoteTasks.filter.label": "Computer",
  "anetLink.remoteTasks.filter.all": "All computers",
  "anetLink.remoteTasks.filter.this": "This computer",
  "anetLink.remoteTasks.unsupported":
    "Tasks of other computers require ANet Inbox 0.3.0 or later. The installed version does not offer them.",
  "anetLink.remoteTasks.newTask": "New task",
  "anetLink.remoteTasks.newTask.title": "New task on another computer",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox delivers the task to the chosen computer, whose agents for the thread take it up. The task appears in this list once that computer reports it.",
  "anetLink.remoteTasks.newTask.computer": "Computer",
  "anetLink.remoteTasks.newTask.peerNote":
    "Another person's computer accepts a new task only in the threads for which its owner allows this computer to submit tasks.",
  "anetLink.remoteTasks.newTask.thread": "Thread",
  "anetLink.remoteTasks.newTask.threadHint":
    "Leave empty to use the default thread of that computer.",
  "anetLink.remoteTasks.newTask.threadInvalid":
    "A thread name has 1 to 32 characters: letters, digits and . _ : -",
  "anetLink.remoteTasks.newTask.text": "Task",
  "anetLink.remoteTasks.newTask.submit": "Send task",
  "anetLink.remoteTasks.newTask.sending": "Sending",
  "anetLink.remoteTasks.newTask.sent": "The task has been queued for {computer}.",
  "anetLink.remoteTasks.detail.reading":
    "Reading the task from {computer}. This can take up to 20 seconds.",
  "anetLink.remoteTasks.detail.readAgain": "Read again from {computer}",
  "anetLink.remoteTasks.detail.copyShown": "The copy shown is the last one received.",
  "anetLink.remoteTasks.detail.noCopy": "This computer has no copy of the task.",
  "anetLink.remoteTasks.detail.missing":
    "This computer has no copy of the task, and the other computer does not list it.",
  "anetLink.remoteTasks.ask.answering": "Answer sent. Awaiting confirmation from {computer}.",
  "anetLink.remoteTasks.ask.answered": "{computer} accepted the answer.",
  "anetLink.remoteTasks.ask.expired": "The request has expired.",
  "anetLink.remoteTasks.ask.refused": "{computer} no longer accepts answers from this computer.",
  "anetLink.remoteTasks.ask.closed": "Decided or withdrawn elsewhere.",
  "anetLink.remoteTasks.ask.closedBy": "Decided on {device}.",
  "anetLink.remoteTasks.ownerElsewhere": "Sent from another of the owner's devices",
  "anetLink.remoteTasks.sent.sent": "Queued for {computer}",
  "anetLink.remoteTasks.sent.delivered": "Delivered to {computer}",
  "anetLink.remoteTasks.sent.refused": "Refused by {computer}",
  "anetLink.remoteTasks.sent.failed": "Not delivered to {computer}",
  "anetLink.remoteTasks.sent.cancel": "Cancellation requested",
  "anetLink.remoteTasks.message.queued": "The message has been queued for {computer}.",
  "anetLink.remoteTasks.cancel.queued": "The cancellation request has been queued for {computer}.",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox asks {computer} to cancel the task. The agent there stops once that computer accepts the request.",
  "anetLink.remoteTasks.refusal.unknown_request": "ANet Inbox does not know this task or computer.",
  "anetLink.remoteTasks.refusal.not_owner":
    "The other computer does not accept this from this computer.",
  "anetLink.remoteTasks.refusal.task_ended":
    "The task has ended, and the other computer does not start follow-up tasks.",
  "anetLink.remoteTasks.refusal.timeout": "The other computer did not answer within 20 seconds.",
  "anetLink.remoteTasks.refusal.unreachable": "The other computer cannot be reached.",
  "anetLink.remoteTasks.refusal.refused": "The other computer refused the request.",
  "anetLink.remoteTasks.refusal.node_unavailable": "The anet node of this computer is not running.",
  "anetLink.remoteTasks.refusal.bad_text": "The text is empty.",
  "anetLink.remoteTasks.refusal.unsupported": "The installed ANet Inbox does not offer this.",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox refused the request ({reason}).",

  "anetLink.section.collaborators": "Collaborators",
  "anetLink.collaborators.title": "Collaborators",
  "anetLink.collaborators.description":
    "A collaborator grant lets another person's computer work with the agents of named threads on this computer: view their tasks, answer their low-risk requests once, send messages to their tasks or give them new tasks. A grant ends after at most 30 days and can be revoked at any time.",
  "anetLink.collaborators.unsupported":
    "Collaborators require ANet Inbox 0.3.0 or later. The installed version does not offer them.",
  "anetLink.collaborators.offline":
    "ANet Inbox is not available. The collaborators cannot be read.",
  "anetLink.collaborators.loading": "Loading the collaborators",
  "anetLink.collaborators.readOnly":
    "Grants are made and revoked on the computer itself. The list is shown for reference.",
  "anetLink.collaborators.theirSide.title": "On the collaborator's computer",
  "anetLink.collaborators.theirSide.text":
    "The collaborator adds this computer as another person's computer: in ANet One under ANet > Computers > Add a computer, with this computer's AID, or with ANet Inbox alone by running this command.",
  "anetLink.collaborators.add": "Add a collaborator",
  "anetLink.collaborators.showAll": "Show all",
  "anetLink.collaborators.empty": "No collaborator grant is in force.",
  "anetLink.collaborators.emptyAll": "This computer has made no collaborator grant.",
  "anetLink.collaborators.threads": "Threads",
  "anetLink.collaborators.mayList": "Permitted: {may}",
  "anetLink.collaborators.may.view": "View tasks",
  "anetLink.collaborators.may.answer": "Answer requests",
  "anetLink.collaborators.may.message": "Send messages",
  "anetLink.collaborators.may.submit": "Give new tasks",
  "anetLink.collaborators.may.other": "Other",
  "anetLink.collaborators.mayHint.view":
    "The tasks, pending requests and messages of these threads.",
  "anetLink.collaborators.mayHint.answer": "Low-risk requests only, once each.",
  "anetLink.collaborators.mayHint.message":
    "Messages to their tasks; the agent receives them marked as a collaborator's words.",
  "anetLink.collaborators.mayHint.submit":
    "New tasks in these threads, which the collaborator can also cancel.",
  "anetLink.collaborators.state.active": "In force until {time}",
  "anetLink.collaborators.state.expired": "Expired on {time}",
  "anetLink.collaborators.state.revoked": "Revoked on {time}",
  "anetLink.collaborators.revoke": "Revoke",
  "anetLink.collaborators.revokeConfirm.title": "Revoke the grant for {name}?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} can no longer view or act on these threads. Deliveries still waiting for {name} are withdrawn, and the computer of {name} leaves the anet node's allow list when no other grant needs it.",
  "anetLink.collaborators.revokeConfirm.keep": "Keep",
  "anetLink.collaborators.revokeConfirm.action": "Revoke grant",
  "anetLink.collaborators.revoked": "The grant for {name} has been revoked.",
  "anetLink.collaborators.created": "The grant for {name} is in force.",
  "anetLink.collaborators.actionFailed": "The action could not be completed. Try again.",
  "anetLink.collaborators.form.title": "Add a collaborator",
  "anetLink.collaborators.form.description":
    "The grant applies to the named threads only. While it is in force, the collaborator's computer is on the allow list of this computer's anet node.",
  "anetLink.collaborators.form.aid": "AID of the collaborator's computer",
  "anetLink.collaborators.form.label": "Name of the collaborator",
  "anetLink.collaborators.form.threads": "Threads",
  "anetLink.collaborators.form.threadsHint":
    "1 to 16 thread names, separated by commas or spaces, such as claude:anet-card. Each name has 1 to 32 characters: letters, digits and . _ : -",
  "anetLink.collaborators.form.may": "Permissions",
  "anetLink.collaborators.form.days": "Duration",
  "anetLink.collaborators.form.duration.1": "1 day",
  "anetLink.collaborators.form.duration.7": "7 days",
  "anetLink.collaborators.form.duration.14": "14 days",
  "anetLink.collaborators.form.duration.30": "30 days",
  "anetLink.collaborators.form.limits":
    "A collaborator can allow low-risk requests only, and only once. Requests of higher risk remain the owner's to decide.",
  "anetLink.collaborators.form.create": "Create grant",
  "anetLink.collaborators.form.creating": "Creating",
  "anetLink.collaborators.problem.aid": "An AID has 59 characters and starts with bafy.",
  "anetLink.collaborators.problem.aid_own": "This is the AID of this computer.",
  "anetLink.collaborators.problem.aid_device":
    "This AID belongs to a device of the owner's group, which needs no grant.",
  "anetLink.collaborators.problem.label": "A name is required.",
  "anetLink.collaborators.problem.thread":
    "{thread} is not a thread name. A thread name has 1 to 32 characters: letters, digits and . _ : -",
  "anetLink.collaborators.problem.threads": "A grant names 1 to 16 threads.",
  "anetLink.collaborators.problem.may": "At least one permission is required.",
  "anetLink.collaborators.problem.duration": "A grant lasts 1 to 30 days.",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox did not accept the grant.",
  "anetLink.collaborators.refusal.node_unavailable":
    "The anet node of this computer is not running.",
  "anetLink.collaborators.refusal.node_refused":
    "The anet node of this computer did not accept the collaborator's computer.",
  "anetLink.collaborators.refusal.unknown_request": "The grant is no longer in force.",
  "anetLink.collaborators.refusal.unsupported":
    "The installed ANet Inbox does not offer collaborators.",
  "anetLink.collaborators.refusal.remote_read_only":
    "Grants are made and revoked on the computer itself.",
  "anetLink.collaborators.refusal.other": "ANet Inbox refused the request ({reason}).",
};

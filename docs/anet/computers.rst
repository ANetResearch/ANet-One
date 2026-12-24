=================================
Other computers and collaborators
=================================

ANet Inbox on one computer can join ANet Inbox on another computer. The
joining computer then sees the other computer's tasks and requests beside its
own, can answer those requests, send messages, cancel tasks and give the other
computer new tasks. The other computer's ANet Inbox decides every request of
its own agents; the joining computer only offers answers.

Two arrangements exist:

* The owner's own computers, for example a build server that runs agents
  without a screen. Joining uses a pairing text, which the other computer
  shows for a few minutes.
* Another person's computer. That person grants this computer access to
  named threads for a limited time (a collaborator grant), and this computer
  adds the other computer by its AID.

The ANet page offers both in its *Computers* and *Collaborators* sections,
and the task list of the sidebar holds the tasks and sessions of other
computers beside this computer's own (:doc:`tasks`). ANet Inbox keeps the memberships, the grants and a
copy of the other computers' tasks, and ANet One reads them while the page is
open. The only copy that ANet One keeps is the conversation log store of the
owner's own computers, within its size limit (*Conversation log store* in
:doc:`tasks`); removing a computer deletes its stored logs.

The ANet page
=============

*ANet* in the sidebar opens one page without tabs: four sections in one
column, at most 880 pixels wide, with *Pair a device* at the top.

This computer
    One row with the name of this computer, its state, the number of paired
    devices and collaborators, and the version of ANet. Its panel holds the
    connection details of ANet Inbox.

Computers
    The owner's other computers and other people's computers that this
    computer has joined, each with its state, for example "Connected · 2
    tasks working" or "Not responding since 09:12", and *Add a computer*.

Devices
    Every paired ANet Hi phone and ANet Card, once each, with what it
    receives, for example "ANet Hi · receives requests and results". The
    devices of ANet Inbox and those paired with the local core are joined by
    device.

Collaborators
    The collaborator grants of this computer, with what each permits and
    until when, and *Add a collaborator*.

The page shows state words only on its rows. While ANet Inbox does not
answer, the page keeps its last known content, headed by the line "ANet is
not responding. The information below may be out of date.", and offers no
changes. The *ANet* entry of the sidebar then shows *Not responding*. On
macOS and Linux without ANet Inbox, the page reads "ANet links this computer
with phones, ANet Cards and other computers." with *Set up ANet*, which
installs ANet Inbox, and the entry shows *Not set up*. On Windows the page
reads "ANet is not yet available on Windows." and the entry shows
*Unavailable*. Command lines are behind a *Command line* disclosure
everywhere on the page.

The settings of ANet are not on this page: they are the pages *Sharing*,
*Delivery*, *Services*, *Components* and *Diagnostics* of the ANet group in
Settings, and *ANet messages* in the Advanced features group with
Connections on.

Pair a device
-------------

*Pair a device* opens a dialog with two tabs.

ANet Hi
    A QR code to scan in ANet Hi under *ANet > Pair a computer*. The code
    comes from the local ANet Inbox and expires in 10 minutes; *Copy pairing
    text* copies it as text, and the *Command line* disclosure shows
    ``anet-inbox pair --minutes 10``. When the code expires, it is replaced by
    *Show a new code*. When the phone has paired, the dialog reads "<name> is
    paired." with *Done*. The pairing code is never written to a log.

ANet Card
    The card pairing of the local core. The tab is present where the local
    core runs.

The button is not shown while ANet Inbox does not answer, and it is not
offered to a phone in remote control.

The detail panel
----------------

Selecting a row opens its detail panel, 400 pixels wide at the right of the
page, or a sheet over the page in a narrow window. Escape or *Close* closes
it.

Computer
    The state and the version of ANet, the AID with *Copy ID*, *Check*,
    *Refresh tasks* and the *Command line* disclosure (`Computers`_), and:

    * *New task on <name>*, which opens New task with *Run on* set to that
      computer where the window offers it, and otherwise the *New task*
      dialog of the computer;
    * *Show its tasks*, which sets the computer filter of the task list,
      shown only when the task list of the window can take the filter;
    * *Accept subtasks from <name>*, off by default and shown only when the
      ANet Inbox of this computer offers it, never for another person's
      computer: "Agents on <name> may start subtasks on this computer. The
      protections and approvals of this computer still apply.";
    * *Remove*, with one confirmation: "Remove <name>? Its tasks stay on
      <name>. This computer stops receiving its requests."

Device
    When it was paired, "Receives: …" and "Can read: …" according to the
    delivery rules, the controls of the local core for a card (name, card
    settings), and *Remove*, with one confirmation: "Remove <name>? It stops
    receiving requests and results from this computer."

Collaborator
    The details of the grant and *Revoke* (`Collaborators`_).

Requirements
============

* ANet Inbox 0.3.0 or later on both computers. With an earlier version, the
  parts described on this page state that the installed ANet Inbox does not
  offer them (see `With ANet Inbox 0.2.0 or stopped`_).
* An initialised anet node, version 0.3.9 or later, running on both
  computers.

Adding one of the owner's computers
===================================

*Add a computer* in the Computers section, with *My computer* selected, shows the
*Pairing text* field first. The text is pasted there; *Join* is available
once the text has been read. The section *Prepare the other computer*,
collapsed by default, holds the two steps that produce the text on a
computer that is not yet set up.

1. **Install ANet Inbox on the other computer.** On a computer with ANet One,
   ANet Inbox is installed with *Set up ANet* on the ANet page, or in
   Settings > ANet > Components. On a
   Linux computer without ANet One, the installation script and the checksum
   file of the release are downloaded, the script is checked against the
   checksums and read, and only then run:

   .. code-block:: sh

      curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.4.1/install.sh
      curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.4.1/SHA256SUMS
      sha256sum --check --ignore-missing SHA256SUMS
      less install.sh
      sh install.sh

   The installation continues only when the check reports ``OK``. The script
   verifies the program it downloads in the same way and asks before it
   installs anything. ANet Inbox is then declared to the node and started at
   login:

   .. code-block:: sh

      anet-inbox install
      systemctl --user daemon-reload && systemctl --user enable --now anet-inbox

2. **Show the pairing text on the other computer.**

   .. code-block:: sh

      anet-inbox pair

   The command opens a pairing window of three minutes and prints the
   pairing text, which begins with ``anet-inbox:1;``. With ``--minutes 10``
   the window stays open for ten minutes.

**Pasting the pairing text.** ANet One reads the text before anything is
sent: a text in another format, a text whose pairing window has closed, and
this computer's own text are named as such. Otherwise the other computer's
name and AID are shown with the time left in its pairing window, to be
compared with what the other computer printed. *Join* sends the text to ANet
Inbox, which contacts the other computer and waits for it at most 20 seconds.
A pairing window closes once one device has paired; each further device
needs a new text.

The pairing code in the text is never shown and never leaves it.

Adding another person's computer
================================

With *Another person's computer* selected, *Add a computer* shows this
computer's AID, to be handed to the other person. Once that person has made a
collaborator grant for it (see `Collaborators`_), the other computer's AID and
a name for it are entered here, and the computer is added.

What this computer may see and do there is decided by the other person's ANet
Inbox, through the grant. In addition, a request of another person's computer
can be allowed here only when its risk is low, and only once (see
`Requests of another person's computer`_).

Computers
=========

Each joined computer is listed with its name, whether it is one of the
owner's computers or another person's (told by its icon), and its state: a
state word is shown only when it is known. The list is read again every ten
seconds while the page is visible. The detail panel of a computer offers the
following actions, besides those of `The detail panel`_.

*Check*
    Contacts the computer and reports its ANet Inbox version and contract,
    and the contract it has recorded for this computer. It also declares this
    computer there as a computer of contract 1.2, with the features
    ``session``, ``transcript`` and ``resume``.

*Refresh tasks*
    Reads the computer's task list into ANet Inbox's copy.

*Remove*
    After a confirmation, this computer leaves the other computer's device
    group: its copy of the other computer's tasks and conversations is
    deleted, the conversation logs of that computer stored by ANet One are
    deleted, and answers and messages not yet delivered are withdrawn. The
    other computer keeps this computer in its group until it is removed there
    as well.

*Check* and *Refresh tasks* may take up to 20 seconds; their progress and
result are shown in the panel, and the result is kept only while the page is
open. A computer that cannot be reached is reported with the reason, and
nothing else on the page waits for it.

Tasks of other computers
========================

The task list of the sidebar holds the tasks of every joined computer beside
this computer's own, with the computer named as the place of each row. The
computer filter of *View options* shows all computers, this computer only, or
one computer. The list comes from ANet
Inbox's copy, which ANet Inbox keeps current as the other computers report
their tasks; ANet One reads the copy again as soon as ANet Inbox signals a
change.

Opening a task of another computer shows its task screen (:doc:`tasks`) with
the copy at once, and reads the task again from that computer, which may take
up to 20 seconds. If the computer cannot be reached, the reason is stated and
the copy remains; *Read again from* the computer repeats the reading. The
screen shows:

* the agent's messages and latest status;
* the owner's words written on other devices;
* each request, at the end of the conversation: open requests with their
  answer forms, and for the others
  whether the computer accepted the answer, whether the request was decided
  or withdrawn elsewhere, whether it expired, or that the computer no longer
  accepts answers from this computer;
* what this computer sent, with its delivery: queued, delivered, refused with
  the reason, or not delivered;
* a message field, when that computer accepts messages to the task.

Claude Code sessions of the owner's other computers are grouped and opened as
on this computer (:doc:`tasks`, "Claude Code sessions"). Every reading goes to
that computer through ANet Inbox, which waits for it at most 20 seconds; a
computer that does not answer is shown as *Not responding*, with the
sessions read at the last successful reading. *Continue on <computer>* is
queued like a message, and the new turn appears once that computer starts it.
Sessions of another person's computer are not read.

A joined computer receives a new task in two ways: from *New task*, with *Run
on* set to that computer, or from the *New task* dialog of the computer, which
asks for the computer, a thread and the text. A computer that offers its
projects (ANet Inbox contract 1.3) lists them under its name in *Run on*; the
task is then sent to the chosen project. Otherwise the task goes to the
computer through the remote-task path of ANet Inbox, to the default thread of
that computer when it is sent from *Run on*. In the dialog, an empty thread
uses the default thread; otherwise the thread name has 1 to 32 characters
(letters, digits and ``. _ : -``). After sending, a message states whether
the computer accepted the task, and an accepted task opens in *Tasks*; a
refusal states the reason. Answers,
messages, cancellations and new tasks are queued by ANet Inbox for the other
computer, and their result appears in the task once that computer
acknowledges them.

Requests of another person's computer
=====================================

A request that comes from another person's computer can be allowed only when
its risk is low, and only once. For any other request only the declining
option is offered, with that reason, in *Needs you* and at the end of the
task. *Allow for the rest of this task* is never offered for such a request. The rule
follows from the collaborator grant, which permits no more; ANet Inbox on this
computer also forwards an answer to another person's computer only once.

Collaborators
=============

The Collaborators section lists the collaborator grants of this computer. A grant
lets another person's computer work with the agents of named threads on this
computer, within the permissions it gives:

.. list-table::
   :header-rows: 1
   :widths: 25 75

   * - Permission
     - Effect
   * - View tasks
     - The tasks, pending requests and messages of the named threads.
   * - Answer requests
     - Low-risk requests only, each once.
   * - Send messages
     - Messages to the tasks; the agent receives them marked as the words of
       a collaborator, not of the owner.
   * - Give new tasks
     - New tasks in the named threads, which the collaborator can also
       cancel.

The section shows, behind *Command line*, what the collaborator does on their side: in ANet One, *Add a
computer* with *Another person's computer* and this computer's AID; with ANet
Inbox alone, the command shown, for example:

.. code-block:: sh

   anet-inbox upstreams add <AID of this computer> --name 'Desk' --peer

*Add a collaborator* opens a form. The rules of ANet Inbox are applied as the
form is filled in, and the grant is sent only when it meets all of them:

* the AID of the collaborator's computer: 59 characters beginning with
  ``bafy``; neither this computer's own node nor a device of the owner's
  group, which needs no grant;
* a name for the collaborator, of at most 32 bytes;
* 1 to 16 threads, named one by one (patterns are not accepted);
* at least one permission;
* a duration of 1, 7, 14 or 30 days. A grant never lasts longer than 30
  days.

A collaborator can never allow a request above low risk. If ANet Inbox
refuses the grant, the reason is stated: a rule it applies, the anet node not
running, or the node not accepting the collaborator's computer.

Grants in force are listed first, with their threads, permissions and the
time they end. *Show ended grants* adds expired and revoked grants. *Revoke*, after a
confirmation, ends the grant at once: the collaborator can no longer view or
act on the threads, deliveries still waiting for the collaborator are
withdrawn, and the collaborator's computer leaves the node's allow list when
no other grant needs it.

Mobile remote control
=====================

The released build of ANet One does not offer mobile remote control: it
configures no relay and has no pairing method for phones
(:doc:`fork/services`). On the phone, ANet Hi receives and answers the
requests that ANet Inbox routes to the owner's phones, including those of the
computers joined here.

A build that configures a relay would show the Computers and Collaborators
sections and the tasks of other computers to a phone, and the Host enforces the
following limits for a phone's attachment in any build.

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Action
     - On the phone
   * - List computers, *Refresh tasks*
     - Allowed.
   * - *Add a computer*, *Pair a device*, *Check*, *Remove*, *Accept subtasks
       from <name>*
     - Not offered. Joining and removing change this computer's
       memberships and its node's allow list, and *Check* declares this
       computer to the other one; these are decisions for the computer
       itself, like the other settings of the ANet page.
   * - Read tasks of other computers, send messages, cancel
     - Allowed.
   * - Answer their requests
     - As for this computer's requests: high-risk requests can only be
       declined unless *Phone approval of high-risk requests* is off
       (:doc:`control`), answers apply once, and requests of another
       person's computer can be allowed only at low risk.
   * - List collaborator grants
     - Allowed; the section is shown for reference.
   * - *Add a collaborator*, *Revoke*
     - Not offered. A grant decides who may use this computer's agents.

The Host refuses the actions that are not offered even if they are requested,
without passing them to ANet Inbox.

With ANet Inbox 0.2.0 or stopped
================================

ANet Inbox 0.2.0 has no copy of other computers' tasks and no collaborator
grants. With it, the Computers and Collaborators sections state that the
installed ANet Inbox does not offer them, and the task list holds no tasks of
other computers; everything else works as before.

When ANet Inbox is stopped, the ANet page heads its last known content with
the line that ANet is not responding, and offers no changes.
ANet One makes no connection and the window is never delayed, also when a
joined computer cannot be reached.

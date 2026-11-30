# Notification inbox review prototype

Decision question: how should Cadence's notification inbox look and behave?

Throwaway asset for [Review the notification inbox experience](https://github.com/higginsevpsp/cohort-005-project/issues/5). Human review is pending. Do not merge this branch or treat its proposed behavior as an agreed decision.

From this checkout, run `npm run dev -- --host 127.0.0.1 --port 5175`, then visit:

- [A — Quick popover](http://127.0.0.1:5175/courses?variant=A): a compact list over the current course page.
- [B — Side drawer](http://127.0.0.1:5175/courses?variant=B): a larger, focused panel with the course page visible behind it.
- [C — Full inbox](http://127.0.0.1:5175/courses?variant=C): an inbox workspace in the main content area.

The bottom arrows (or left/right keys outside editable controls) switch layouts without resetting read state. Close the drawer before switching. The prototype is gated by development mode and a valid variant query parameter. No login is needed to preview; the preview persona is simulated and separate from the actual DevUI user.

## Review scenarios

1. Open the inbox: the unread count should stay unchanged.
2. Open a notification: it becomes read and a simulated destination appears. Nothing navigates to or mutates real course content.
3. Try Mark read, Mark unread, Mark all read, and the Unread filter.
4. Switch preview personas to inspect the agreed Student, Instructor, Platform Admin, and Team Admin event examples. Fixtures are illustrative, not an exhaustive event or role model.
5. Select Empty, Loading, or Error in the prototype controls. Error's Try again restores the normal fixture view.
6. Check Simulate destination unavailable and open an item. This demonstrates the message when content was deleted or access changed. Refund Request decisions normally remain reachable in Settings after Enrollment ends.
7. Reset demo restores the persona's fixtures. Reload resets all in-memory state.

## Proposed behavior to discuss

- Show an unread count at the inbox entry point; newest notifications first.
- Opening the inbox alone does not mark items read; opening an item does.
- Explicit per-item read/unread controls and Mark all read.
- All and Unread views; no archive, preference settings, or event grouping proposed in this prototype.
- Distinguish Refund Request approval from an issued Refund.

## Simulation and verification boundary

No Novu account, SDK, workflow, network delivery, or persistence is connected. The controls simulate recipient views, destination handling, loading/failure/recovery, and read state. Delivery order, retention, identity isolation, authorization, exact deep links, read persistence across sessions/devices, React Router SDK compatibility, and real Novu error behavior remain integration verification work. This is a Cadence layout exploration, not evidence of Novu's default appearance or supported customization.

The main app's existing sidebar and course list provide visual context. The simulated full inbox overlays that content; production routing, accessibility, responsive behavior, and loading need proper implementation after the decision. The existing DevUI can be collapsed if it overlaps the bottom switcher in a narrow browser.

## Verification

- `npm run typecheck`: passed.
- `npm run test`: 403 passed; two request-logger tests fail on Windows because they invoke the absent `/bin/sh`. No notification test failures.
- Browser smoke check: opened all three layouts; opening the popover kept the count at two, opening an item reduced it to one and displayed the simulated lesson destination; Mark all read plus Unread showed the caught-up state; simulated error and retry worked.

Local setup: this isolated worktree uses a junction to the parent checkout's installed `node_modules` and a disposable copy of its SQLite database. The Vite filesystem allowance supports that local dependency arrangement. A fresh clone can install dependencies normally and seed its own local database using the repository's documented setup.

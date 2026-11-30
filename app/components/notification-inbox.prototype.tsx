// THROWAWAY: three inbox layouts on /courses?variant=A|B|C. No Novu connection.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Dialog, Popover } from "radix-ui";
import {
  Bell,
  ArrowLeft,
  ArrowRight,
  X,
  MessageSquare,
  Receipt,
  Check,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

type Persona = "Student" | "Instructor" | "Platform Admin" | "Team Admin";
type Notice = {
  id: number;
  title: string;
  detail: string;
  time: string;
  target: string;
  kind: "lesson" | "refund";
  read: boolean;
};
const fixtures: Record<Persona, Notice[]> = {
  Student: [
    {
      id: 1,
      title: "Maya replied to your question",
      detail: "React Foundations · Understanding effects",
      time: "2 minutes ago",
      target: "Lesson conversation · your question and Maya's reply",
      kind: "lesson",
      read: false,
    },
    {
      id: 2,
      title: "Refund Request approved",
      detail:
        "TypeScript Essentials · Your request has been approved. This does not confirm that money has been sent.",
      time: "1 hour ago",
      target:
        "Settings · the approved Refund Request (available after Enrollment ends)",
      kind: "refund",
      read: false,
    },
    {
      id: 3,
      title: "Refund Request declined",
      detail: "Design Systems · View the decision and reason in Settings.",
      time: "Yesterday",
      target: "Settings · the declined Refund Request and decision reason",
      kind: "refund",
      read: true,
    },
  ],
  Instructor: [
    {
      id: 4,
      title: "Alex posted a lesson question",
      detail: "Your course: React Foundations · Understanding effects",
      time: "3 minutes ago",
      target: "Lesson · Alex's question",
      kind: "lesson",
      read: false,
    },
    {
      id: 5,
      title: "Sam replied to a lesson question",
      detail: "Your course: React Foundations · Component patterns",
      time: "20 minutes ago",
      target: "Lesson · the question and Sam's reply",
      kind: "lesson",
      read: false,
    },
  ],
  "Platform Admin": [
    {
      id: 6,
      title: "New Refund Request from Alex",
      detail: "React Foundations · Individual Purchase",
      time: "4 minutes ago",
      target: "Refund Request review · Alex's request",
      kind: "refund",
      read: false,
    },
    {
      id: 7,
      title: "New Refund Request from Morgan",
      detail: "TypeScript Essentials · Team Licence",
      time: "1 hour ago",
      target: "Refund Request review · Morgan's request",
      kind: "refund",
      read: false,
    },
    {
      id: 8,
      title: "Maya replied to your question",
      detail:
        "A question you authored · no general lesson alerts for this role",
      time: "Yesterday",
      target: "Lesson · your question and Maya's reply",
      kind: "lesson",
      read: true,
    },
  ],
  "Team Admin": [
    {
      id: 9,
      title: "Refund Request approved",
      detail:
        "TypeScript Essentials · Team Licence. This does not confirm that money has been sent.",
      time: "10 minutes ago",
      target: "Settings · your Team Licence Refund Request",
      kind: "refund",
      read: false,
    },
    {
      id: 10,
      title: "Refund Request declined",
      detail: "Design Systems · Team Licence",
      time: "Yesterday",
      target: "Settings · your declined Refund Request",
      kind: "refund",
      read: true,
    },
  ],
};
const variants = ["A", "B", "C"];
const names = ["Quick popover", "Side drawer", "Full inbox"];

export function NotificationPrototype() {
  const [params, setParams] = useSearchParams();
  const variant = params.get("variant") ?? "";
  const [persona, setPersona] = useState<Persona>("Student");
  const [notices, setNotices] = useState(fixtures.Student);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [scenario, setScenario] = useState("normal");
  const [destination, setDestination] = useState<Notice | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const enabled = variants.includes(variant);
  const unread = notices.filter((n) => !n.read).length;
  const cycle = (delta: number) => {
    setParams(
      (p) => {
        p.set("variant", variants[(variants.indexOf(variant) + delta + 3) % 3]);
        return p;
      },
      { replace: true, preventScrollReset: true }
    );
    setOpen(false);
    setDestination(null);
  };
  useEffect(() => {
    if (!enabled) return;
    const keydown = (event: KeyboardEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(
          "input, textarea, select, [contenteditable], [role=dialog]"
        )
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        cycle(event.key === "ArrowLeft" ? -1 : 1);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  if (!enabled || !import.meta.env.DEV) return null;

  function visit(notice: Notice) {
    setNotices((rows) =>
      rows.map((n) => (n.id === notice.id ? { ...n, read: true } : n))
    );
    setDestination(notice);
    setOpen(false);
  }
  const bell = (
    <Button
      variant="outline"
      className="gap-2"
      aria-label={`Notifications, ${unread} unread`}
    >
      <Bell className="size-4" /> Notifications
      {unread > 0 && (
        <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
          {unread}
        </span>
      )}
    </Button>
  );
  const list = (
    <>
      <div className="flex items-center justify-between gap-3 border-b p-5">
        <div>
          <h2 className="text-lg font-semibold">Notifications</h2>
          <p className="text-xs text-muted-foreground">
            {unread} unread · newest first
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          disabled={!unread || scenario !== "normal"}
          onClick={() =>
            setNotices((rows) => rows.map((n) => ({ ...n, read: true })))
          }
        >
          Mark all read
        </Button>
      </div>
      <div className="flex gap-2 border-b px-5 py-3">
        {["all", "unread"].map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "secondary" : "ghost"}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : "Unread"}
          </Button>
        ))}
      </div>
      <div className="max-h-[52vh] overflow-y-auto">
        {scenario === "loading" ? (
          <div role="status" className="space-y-4 p-6">
            <p>Loading notifications…</p>
            <div className="h-16 animate-pulse rounded bg-muted" />
            <div className="h-16 animate-pulse rounded bg-muted" />
          </div>
        ) : scenario === "error" ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-medium">Notifications could not load</p>
            <p className="my-2 text-sm text-muted-foreground">
              Try again. Your courses are still available.
            </p>
            <Button variant="outline" onClick={() => setScenario("normal")}>
              Try again
            </Button>
          </div>
        ) : !notices.some((n) => filter === "all" || !n.read) ? (
          <div className="p-10 text-center">
            <Check className="mx-auto mb-3 size-6 text-muted-foreground" />
            <p className="font-medium">
              {filter === "unread" && notices.length
                ? "You're all caught up"
                : "No notifications yet"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {notices.length
                ? "Your read notifications are in All."
                : "Relevant updates will appear here."}
            </p>
          </div>
        ) : (
          notices
            .filter((n) => filter === "all" || !n.read)
            .map((n) => (
              <article
                key={n.id}
                className={cn(
                  "border-b p-4 last:border-0",
                  !n.read && "bg-primary/5"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-full bg-muted p-2">
                    {n.kind === "lesson" ? (
                      <MessageSquare className="size-4" />
                    ) : (
                      <Receipt className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      className="w-full text-left focus-visible:outline-2 focus-visible:outline-primary"
                      onClick={() => visit(n)}
                    >
                      <p className={cn("text-sm", !n.read && "font-semibold")}>
                        {n.title}
                        {!n.read && (
                          <span
                            aria-label="Unread"
                            className="ml-2 inline-block size-2 rounded-full bg-primary"
                          />
                        )}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {n.detail}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {n.time}
                      </p>
                    </button>
                    <button
                      className="mt-2 text-xs underline underline-offset-4"
                      onClick={() =>
                        setNotices((rows) =>
                          rows.map((row) =>
                            row.id === n.id ? { ...row, read: !row.read } : row
                          )
                        )
                      }
                    >
                      Mark {n.read ? "unread" : "read"}
                    </button>
                  </div>
                </div>
              </article>
            ))
        )}
      </div>
      <p className="border-t px-5 py-3 text-xs text-muted-foreground">
        Opening the inbox keeps items unread. Opening an item marks it read.
      </p>
    </>
  );

  return (
    <section
      className="relative border-b bg-background"
      aria-label="Notification experience prototype"
    >
      <div className="flex flex-wrap items-center gap-3 bg-amber-100 px-6 py-3 text-xs text-amber-950">
        <strong>THROWAWAY PROTOTYPE · simulated Novu inbox</strong>
        <label>
          Preview as{" "}
          <select
            className="ml-2 rounded border bg-white p-1"
            value={persona}
            onChange={(e) => {
              const p = e.target.value as Persona;
              setPersona(p);
              setNotices(fixtures[p]);
              setDestination(null);
              setScenario("normal");
              setFilter("all");
            }}
          >
            {Object.keys(fixtures).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          State{" "}
          <select
            className="ml-2 rounded border bg-white p-1"
            value={scenario}
            onChange={(e) => {
              const s = e.target.value;
              setScenario(s);
              if (s === "empty") setNotices([]);
              else setNotices(fixtures[persona]);
              setDestination(null);
            }}
          >
            <option value="normal">Normal</option>
            <option value="empty">Empty</option>
            <option value="loading">Loading</option>
            <option value="error">Error</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={unavailable}
            onChange={(e) => setUnavailable(e.target.checked)}
          />
          Simulate destination unavailable
        </label>
        <button
          className="underline"
          onClick={() => {
            setNotices(fixtures[persona]);
            setScenario("normal");
            setFilter("all");
            setDestination(null);
            setOpen(false);
          }}
        >
          Reset demo
        </button>
      </div>
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <p className="text-sm text-muted-foreground">
          {names[variants.indexOf(variant)]} · previewing {persona}
        </p>
        {variant === "A" ? (
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger asChild>{bell}</Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                aria-label="Notifications"
                sideOffset={10}
                align="end"
                className="z-40 w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-xl border bg-background text-foreground shadow-xl"
              >
                {list}
                <Popover.Close className="mx-5 mb-3 text-xs underline">
                  Close inbox
                </Popover.Close>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        ) : variant === "B" ? (
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>{bell}</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/25" />
              <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-lg overflow-y-auto border-l bg-background text-foreground shadow-xl">
                <div className="flex items-center justify-between border-b px-5 py-4">
                  <Dialog.Title className="font-semibold">
                    Your updates
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close inbox"
                    >
                      <X className="size-4" />
                    </Button>
                  </Dialog.Close>
                </div>
                <Dialog.Description className="px-5 pt-4 text-xs text-muted-foreground">
                  Catch up without leaving your course.
                </Dialog.Description>
                {list}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        ) : (
          <Button
            variant="outline"
            onClick={() => {
              setOpen(!open);
              setDestination(null);
            }}
          >
            <Bell className="mr-2 size-4" />
            {open ? "Back to courses" : `Open inbox (${unread} unread)`}
          </Button>
        )}
      </div>
      {variant === "C" && open && (
        <div className="absolute inset-x-0 top-full z-20 min-h-[calc(100vh-170px)] bg-background p-6 pb-32">
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[180px_1fr]">
            <aside>
              <h1 className="text-2xl font-bold">Your inbox</h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Conversations and Refund Request decisions in one place.
              </p>
              <p className="mt-4 text-xs text-muted-foreground">
                Keep your place in the course; come back when you're ready.
              </p>
            </aside>
            <div className="overflow-hidden rounded-xl border">{list}</div>
          </div>
        </div>
      )}
      {destination && (
        <div
          role="status"
          className="relative z-30 mx-6 mb-4 rounded-lg border bg-background p-5 shadow-sm"
        >
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            Simulated destination · no real navigation
          </p>
          <h2 className="mt-2 font-semibold">
            {unavailable
              ? "This content is no longer available to you"
              : destination.target}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {unavailable
              ? "It may have been deleted, or your access may have changed. A notification never grants access."
              : destination.detail}
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => {
              setDestination(null);
              setOpen(true);
            }}
          >
            Back to notifications
          </Button>
        </div>
      )}
      <div className="fixed bottom-5 left-1/2 z-40 w-[min(560px,calc(100vw-24px))] -translate-x-1/2 rounded-xl bg-slate-950 p-3 text-white shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <button
            aria-label="Previous variant"
            className="rounded p-2 hover:bg-slate-800"
            onClick={() => cycle(-1)}
          >
            <ArrowLeft className="size-4" />
          </button>
          <span className="text-center text-sm">
            {variant} · {names[variants.indexOf(variant)]}
          </span>
          <button
            aria-label="Next variant"
            className="rounded p-2 hover:bg-slate-800"
            onClick={() => cycle(1)}
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
        <p className="text-center text-xs text-slate-300" aria-live="polite">
          {persona} · {notices.length} items · {unread} unread · {filter} ·{" "}
          {scenario} · {open ? "inbox open" : "inbox closed"}
        </p>
        <p className="mt-1 text-center text-[11px] text-slate-400">
          Memory only. Refresh resets. Identity, delivery, persistence and
          permissions unverified.
        </p>
      </div>
    </section>
  );
}

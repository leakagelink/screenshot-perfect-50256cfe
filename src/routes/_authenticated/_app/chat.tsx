import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BellOff, Check, CheckCheck, Flag, ImagePlus, MessageCircle, Mic, MoreVertical, Send, ShieldBan, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState, Page, PageTitle } from "@/components/page-parts";
import { PersonLink, PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { pageMeta } from "@/lib/head";
import { PREVIEW_CHATS, type PreviewChat, type PreviewMessage } from "@/lib/preview-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/chat")({
  validateSearch: (search: Record<string, unknown>): { c?: string; box?: "requests" } => {
    const c = search["c"];
    return {
      ...(typeof c === "string" && c ? { c } : {}),
      ...(search["box"] === "requests" ? { box: "requests" as const } : {}),
    };
  },
  head: () => pageMeta("Chat", "Private messages and message requests between members."),
  component: Chat,
});

function Chat() {
  const { c, box } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [chats, setChats] = useState<PreviewChat[]>(PREVIEW_CHATS);
  const active = chats.find((chat) => chat.id === c) ?? null;
  const requests = chats.filter((chat) => chat.request);
  const shown = chats.filter((chat) => chat.request === (box === "requests"));

  const update = (id: string, change: (chat: PreviewChat) => PreviewChat) =>
    setChats((list) => list.map((chat) => (chat.id === id ? change(chat) : chat)));

  const open = (id: string) => {
    update(id, (chat) => ({ ...chat, unread: 0 }));
    void navigate({ to: ".", search: (prev) => ({ ...prev, c: id }) });
  };

  const close = () => void navigate({ to: ".", search: (prev) => ({ ...(prev.box ? { box: prev.box } : {}) }) });

  return (
    <Page className="max-w-4xl">
      <div className={cn(active && "hidden lg:block")}>
        <PageTitle title="Chat" />
        <PreviewNotice text="Sample preview: these are example conversations. Messages you type here are not sent or saved yet." />
      </div>
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section aria-label="Conversations" className={cn(active && "hidden lg:block")}>
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-sm">
            <Link
              to="."
              from={Route.fullPath}
              search={{}}
              className={cn("rounded-lg py-1.5 text-center", box ? "text-muted-foreground" : "bg-background font-semibold shadow-xs")}
            >
              Inbox
            </Link>
            <Link
              to="."
              from={Route.fullPath}
              search={{ box: "requests" }}
              className={cn("rounded-lg py-1.5 text-center", box ? "bg-background font-semibold shadow-xs" : "text-muted-foreground")}
            >
              Requests{requests.length ? ` (${requests.length})` : ""}
            </Link>
          </div>
          {shown.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title={box ? "No message requests" : "No conversations yet"}
              text={box ? "Messages from people you don't follow appear here first." : "Start one from a creator's profile."}
            />
          ) : (
            <ul className="space-y-1">
              {shown.map((chat) => {
                const last = chat.messages.at(-1);
                return (
                  <li key={chat.id}>
                    <button
                      type="button"
                      onClick={() => open(chat.id)}
                      className={cn(
                        "grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-accent",
                        active?.id === chat.id && "bg-accent",
                      )}
                    >
                      <span className="relative">
                        <UserAvatar person={chat.person} className="size-12" />
                        {chat.online ? (
                          <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-success" aria-label="Online" />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1">
                          <span className="truncate font-semibold">{chat.person.display_name}</span>
                          {chat.person.is_verified ? <VerifiedBadge /> : null}
                        </span>
                        <span className={cn("block truncate text-sm", chat.unread ? "font-medium text-foreground" : "text-muted-foreground")}>
                          {last ? `${last.mine ? "You: " : ""}${last.text || (last.image ? "Photo" : "Voice note")}` : "No messages yet"}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground">{last?.time}</span>
                        {chat.unread ? (
                          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                            {chat.unread}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {active ? (
          <Thread
            key={active.id}
            chat={active}
            onBack={close}
            onAdd={(message) =>
              update(active.id, (chat) => ({
                ...chat,
                messages: [...chat.messages, { ...message, id: `new-${chat.messages.length + 1}`, time: "Now" }],
              }))
            }
            onAccept={() => {
              update(active.id, (chat) => ({ ...chat, request: false }));
              void navigate({ to: ".", search: { c: active.id } });
            }}
            onDecline={() => {
              setChats((list) => list.filter((chat) => chat.id !== active.id));
              close();
            }}
          />
        ) : (
          <div className="hidden lg:block">
            <EmptyState icon={MessageCircle} title="Pick a conversation" text="Choose someone on the left to read and reply." />
          </div>
        )}
      </div>
    </Page>
  );
}

type NewMessage = Omit<PreviewMessage, "id" | "time">;

function Thread({
  chat,
  onBack,
  onAdd,
  onAccept,
  onDecline,
}: {
  chat: PreviewChat;
  onBack: () => void;
  onAdd: (message: NewMessage) => void;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const replyTimer = useRef<number | null>(null);
  const count = chat.messages.length;
  const lastTheirs = chat.messages.reduce((last, message, index) => (message.mine ? last : index), -1);
  const isRecording = recording !== null;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [count, typing]);

  useEffect(() => {
    return () => {
      if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const tick = window.setInterval(() => setRecording((seconds) => (seconds === null ? null : seconds + 1)), 1000);
    return () => window.clearInterval(tick);
  }, [isRecording]);

  const send = (message: NewMessage) => {
    onAdd(message);
    setTyping(true);
    if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
    replyTimer.current = window.setTimeout(() => {
      setTyping(false);
      onAdd({ mine: false, text: "This is a sample reply. Real replies arrive once chat is switched on." });
    }, 1800);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    send({ mine: true, text: clean });
    setText("");
  };

  const sample = (what: string) => toast("Sample only", { description: `${what} isn't switched on yet.` });

  return (
    <section
      aria-label={`Conversation with ${chat.person.display_name}`}
      className="flex h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card md:h-[calc(100dvh-3rem)] lg:h-[calc(100dvh-12rem)]"
    >
      <header className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border p-3 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onBack} aria-label="Back to conversations">
          <ArrowLeft />
        </Button>
        <UserAvatar person={chat.person} />
        <div className="min-w-0">
          <PersonLink person={chat.person} className="flex items-center gap-1 font-semibold hover:underline">
            <span className="truncate">{chat.person.display_name}</span>
            {chat.person.is_verified ? <VerifiedBadge /> : null}
          </PersonLink>
          <p className="truncate text-xs text-muted-foreground">
            {typing ? "typing…" : chat.online ? "Online now" : `@${chat.person.username}`}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Conversation options">
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => sample("Muting a conversation")}>
              <BellOff /> Mute
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => sample("Blocking from chat")}>
              <ShieldBan /> Block
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => sample("Reporting a conversation")}>
              <Flag /> Report
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {chat.messages.map((message, index) => (
          <div key={message.id} className={cn("flex", message.mine ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                message.mine ? "rounded-br-md bg-brand-gradient text-primary-foreground" : "rounded-bl-md bg-secondary text-secondary-foreground",
              )}
            >
              {message.image ? (
                <img src={message.image} alt="Photo you attached" className="mb-1 max-h-56 rounded-xl object-cover" />
              ) : null}
              {message.voice ? (
                <p className="flex items-center gap-2">
                  <Mic className="size-4 shrink-0" />
                  <span className="h-1 w-24 rounded-full bg-current opacity-50" aria-hidden />
                  <span>Voice note · {message.voice}</span>
                </p>
              ) : null}
              {message.text ? <p className="break-words whitespace-pre-wrap">{message.text}</p> : null}
              <p className={cn("mt-0.5 flex items-center gap-1 text-[10px]", message.mine ? "justify-end text-primary-foreground/75" : "text-muted-foreground")}>
                {message.time}
                {message.mine ? (
                  index < lastTheirs ? (
                    <>
                      <CheckCheck className="size-3" /> Seen
                    </>
                  ) : (
                    <>
                      <Check className="size-3" /> Sent
                    </>
                  )
                ) : null}
              </p>
            </div>
          </div>
        ))}
        {typing ? (
          <div className="flex justify-start">
            <p className="rounded-2xl rounded-bl-md bg-secondary px-3.5 py-2 text-sm text-muted-foreground">
              {chat.person.display_name} is typing…
            </p>
          </div>
        ) : null}
        <div ref={end} />
      </div>

      {chat.request ? (
        <div className="border-t border-border p-3 text-center">
          <p className="text-sm text-muted-foreground">
            {chat.person.display_name} isn't someone you follow. Accept to reply.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onDecline}>
              <X /> Delete
            </Button>
            <Button className="bg-brand-gradient" onClick={onAccept}>
              <Check /> Accept
            </Button>
          </div>
        </div>
      ) : recording !== null ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-t border-border p-3">
          <Button variant="ghost" size="icon" aria-label="Discard voice note" onClick={() => setRecording(null)}>
            <Trash2 />
          </Button>
          <p className="flex items-center gap-2 text-sm" role="status">
            <span className="size-2.5 animate-pulse rounded-full bg-destructive" aria-hidden />
            Recording voice note · 0:{String(Math.min(recording, 59)).padStart(2, "0")}
          </p>
          <Button
            size="icon"
            className="rounded-full bg-brand-gradient"
            aria-label="Send voice note"
            onClick={() => {
              send({ mine: true, text: "", voice: `0:${String(Math.max(1, Math.min(recording, 59))).padStart(2, "0")}` });
              setRecording(null);
            }}
          >
            <Send />
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-t border-border p-3">
          <label
            htmlFor="chat-photo"
            className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ImagePlus className="size-5" />
            <span className="sr-only">Attach a photo</span>
          </label>
          <input
            id="chat-photo"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) send({ mine: true, text: "", image: URL.createObjectURL(file) });
            }}
          />
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Write a message"
            aria-label="Message"
            maxLength={1000}
            className="rounded-full"
          />
          {text.trim() ? (
            <Button type="submit" size="icon" className="rounded-full bg-brand-gradient" aria-label="Send message">
              <Send />
            </Button>
          ) : (
            <Button type="button" size="icon" variant="secondary" className="rounded-full" aria-label="Record a voice note" onClick={() => setRecording(0)}>
              <Mic />
            </Button>
          )}
        </form>
      )}
    </section>
  );
}

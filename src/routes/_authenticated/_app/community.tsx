import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, Check, ThumbsUp, Trophy } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Page, PageTitle } from "@/components/page-parts";
import { PersonLink, PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { pageMeta } from "@/lib/head";
import {
  PREVIEW_AMAS,
  PREVIEW_CHALLENGES,
  PREVIEW_POLLS,
  PREVIEW_QUESTIONS,
  type PreviewChallenge,
  type PreviewPerson,
  type PreviewPoll,
} from "@/lib/preview-data";
import { formatCount } from "@/lib/rules";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "polls", label: "Polls" },
  { id: "questions", label: "Q&A" },
  { id: "ama", label: "Ask me anything" },
  { id: "challenges", label: "Challenges" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/_app/community")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = TABS.find((item) => item.id === search["tab"])?.id;
    return tab && tab !== "polls" ? { tab } : {};
  },
  head: () => pageMeta("Community", "Vote in creator polls and challenges, ask questions and join ask-me-anything sessions."),
  component: Community,
});

function Community() {
  const tab = Route.useSearch().tab ?? "polls";
  return (
    <Page>
      <PageTitle title="Community" />
      <PreviewNotice text="Sample preview: polls, questions and sessions here are examples. Votes and questions are not saved yet." />
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto rounded-xl bg-muted p-1 text-sm">
        {TABS.map((item) => (
          <Link
            key={item.id}
            to="."
            from={Route.fullPath}
            search={item.id === "polls" ? {} : { tab: item.id }}
            className={cn("shrink-0 grow rounded-lg px-3 py-1.5 text-center whitespace-nowrap", tab === item.id ? "bg-background font-semibold shadow-xs" : "text-muted-foreground")}
          >
            {item.label}
          </Link>
        ))}
      </div>
      {tab === "polls" ? <Polls /> : tab === "questions" ? <Questions /> : tab === "ama" ? <Amas /> : <Challenges />}
    </Page>
  );
}

function Byline({ person, note }: { person: PreviewPerson; note: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
      <UserAvatar person={person} />
      <PersonLink person={person} className="min-w-0 hover:underline">
        <span className="flex items-center gap-1">
          <span className="truncate text-sm font-semibold">{person.display_name}</span>
          {person.is_verified ? <VerifiedBadge /> : null}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{note}</span>
      </PersonLink>
    </div>
  );
}

function Polls() {
  const [votes, setVotes] = useState<Record<string, string>>({});
  return (
    <ul className="space-y-3">
      {PREVIEW_POLLS.map((poll) => (
        <PollCard key={poll.id} poll={poll} choice={votes[poll.id] ?? null} onVote={(option) => setVotes((map) => ({ ...map, [poll.id]: option }))} />
      ))}
    </ul>
  );
}

function PollCard({ poll, choice, onVote }: { poll: PreviewPoll; choice: string | null; onVote: (option: string) => void }) {
  const total = poll.options.reduce((sum, option) => sum + option.votes, 0) + (choice ? 1 : 0);
  return (
    <li className="rounded-2xl border border-border bg-card p-4">
      <Byline person={poll.person} note={poll.ends} />
      <h2 className="mt-3 font-semibold">{poll.question}</h2>
      <div className="mt-3 space-y-2">
        {poll.options.map((option) => {
          const count = option.votes + (choice === option.id ? 1 : 0);
          const share = Math.round((count / total) * 100);
          return (
            <button
              key={option.id}
              type="button"
              disabled={choice !== null}
              onClick={() => onVote(option.id)}
              className={cn(
                "relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm",
                choice === option.id ? "border-primary" : "border-border",
                choice === null && "cursor-pointer hover:bg-accent",
              )}
            >
              {choice ? <span className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${share}%` }} aria-hidden /> : null}
              <span className="relative flex min-w-0 items-center gap-1.5">
                {choice === option.id ? <Check className="size-4 shrink-0 text-primary" aria-label="Your vote" /> : null}
                <span className="truncate">{option.label}</span>
              </span>
              {choice ? <span className="relative font-semibold">{share}%</span> : null}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{formatCount(total)} votes</p>
    </li>
  );
}

function Questions() {
  const [upvoted, setUpvoted] = useState<string[]>([]);
  const [text, setText] = useState("");
  return (
    <>
      <form
        className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          setText("");
          toast("Sample only", { description: "Your question was not posted. Q&A isn't switched on yet." });
        }}
      >
        <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask a creator a question" aria-label="Your question" maxLength={280} />
        <Button type="submit" disabled={!text.trim()} className="bg-brand-gradient">
          Ask
        </Button>
      </form>
      <ul className="space-y-3">
        {PREVIEW_QUESTIONS.map((item) => {
          const mine = upvoted.includes(item.id);
          return (
            <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
              <Byline person={item.asker} note={`asked @${item.creator.username} · ${item.time} ago`} />
              <h2 className="mt-3 font-semibold">{item.text}</h2>
              {item.answer ? (
                <div className="mt-3 rounded-xl bg-accent/60 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-accent-foreground">
                    {item.creator.display_name} {item.creator.is_verified ? <VerifiedBadge /> : null} answered
                  </p>
                  <p>{item.answer}</p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Waiting for {item.creator.display_name} to answer.</p>
              )}
              <Button
                variant={mine ? "default" : "secondary"}
                size="sm"
                className="mt-3 rounded-full"
                aria-pressed={mine}
                onClick={() => setUpvoted((list) => (mine ? list.filter((id) => id !== item.id) : [...list, item.id]))}
              >
                <ThumbsUp /> {item.upvotes + (mine ? 1 : 0)}
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Amas() {
  const [going, setGoing] = useState<string[]>([]);
  return (
    <ul className="space-y-3">
      {PREVIEW_AMAS.map((item) => {
        const mine = going.includes(item.id);
        return (
          <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
            <Byline person={item.host} note={`@${item.host.username}`} />
            <h2 className="mt-3 font-semibold">{item.title}</h2>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarClock className="size-4 shrink-0" />
                <span className="truncate">
                  {item.when} · {item.interested + (mine ? 1 : 0)} interested
                </span>
              </p>
              <Button
                size="sm"
                className="rounded-full"
                variant={mine ? "secondary" : "default"}
                aria-pressed={mine}
                onClick={() => setGoing((list) => (mine ? list.filter((id) => id !== item.id) : [...list, item.id]))}
              >
                {mine ? "Interested" : "Remind me"}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Challenges() {
  const [votes, setVotes] = useState<Record<string, string>>({});
  return (
    <ul className="space-y-3">
      {PREVIEW_CHALLENGES.map((challenge) => (
        <ChallengeCard
          key={challenge.id}
          challenge={challenge}
          choice={votes[challenge.id] ?? null}
          onVote={(entry) => setVotes((map) => ({ ...map, [challenge.id]: entry }))}
        />
      ))}
    </ul>
  );
}

function ChallengeCard({ challenge, choice, onVote }: { challenge: PreviewChallenge; choice: string | null; onVote: (entry: string) => void }) {
  const ranked = challenge.entries
    .map((entry) => ({ ...entry, votes: entry.votes + (choice === entry.id ? 1 : 0) }))
    .sort((a, b) => b.votes - a.votes);
  return (
    <li className="rounded-2xl border border-border bg-card p-4">
      <Byline person={challenge.host} note={challenge.ends} />
      <h2 className="mt-3 font-semibold">{challenge.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{challenge.text}</p>
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
        <Trophy className="size-3.5" /> Prize: {challenge.prize}
      </p>
      <h3 className="mt-4 text-xs font-semibold text-muted-foreground">{challenge.finished ? "Final results" : "Entries so far"}</h3>
      <ol className="mt-2 space-y-2">
        {ranked.map((entry, index) => (
          <li key={entry.id} className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border px-3 py-2">
            <span className={cn("w-5 text-center text-sm font-bold", index === 0 ? "text-primary" : "text-muted-foreground")}>{index + 1}</span>
            <UserAvatar person={entry.person} className="size-8" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{entry.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                @{entry.person.username} · {formatCount(entry.votes)} votes
              </span>
            </span>
            {challenge.finished ? (
              index === 0 ? <span className="text-xs font-semibold text-primary">Winner</span> : <span />
            ) : (
              <Button
                size="sm"
                className="rounded-full"
                variant={choice === entry.id ? "default" : "secondary"}
                disabled={choice !== null}
                onClick={() => onVote(entry.id)}
              >
                {choice === entry.id ? "Voted" : "Vote"}
              </Button>
            )}
          </li>
        ))}
      </ol>
    </li>
  );
}

import { Plus, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const DURATIONS = ["1 day", "3 days", "7 days"] as const;

function Duration({ id, label }: { id: string; label: string }) {
  const [value, setValue] = useState<string>(DURATIONS[1]);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {DURATIONS.map((item) => (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SampleForm({ what, ready, submitLabel, children }: { what: string; ready: boolean; submitLabel: string; children: ReactNode }) {
  return (
    <form
      className="space-y-5"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        toast("Sample only", { description: `Your ${what} was not posted. This isn't switched on yet.` });
      }}
    >
      <PreviewNotice text={`Sample preview: you can try this form, but your ${what} is not posted or saved yet.`} />
      {children}
      <Button type="submit" disabled={!ready} className="h-12 w-full rounded-full bg-brand-gradient text-base">
        {submitLabel}
      </Button>
    </form>
  );
}

export function PollForm() {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const filled = options.filter((option) => option.trim()).length;

  return (
    <SampleForm what="poll" ready={question.trim().length > 0 && filled >= 2} submitLabel="Post poll">
      <div className="space-y-2">
        <Label htmlFor="poll-question">Question</Label>
        <Input id="poll-question" value={question} maxLength={140} placeholder="What should I make next?" onChange={(event) => setQuestion(event.target.value)} />
      </div>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Options (2 to 4)</legend>
        {options.map((option, index) => (
          <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              value={option}
              maxLength={60}
              aria-label={`Option ${index + 1}`}
              placeholder={`Option ${index + 1}`}
              onChange={(event) => setOptions((list) => list.map((item, at) => (at === index ? event.target.value : item)))}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={options.length <= 2}
              aria-label={`Remove option ${index + 1}`}
              onClick={() => setOptions((list) => list.filter((_, at) => at !== index))}
            >
              <X />
            </Button>
          </div>
        ))}
        {options.length < 4 ? (
          <Button type="button" variant="secondary" size="sm" className="rounded-full" onClick={() => setOptions((list) => [...list, ""])}>
            <Plus /> Add option
          </Button>
        ) : null}
      </fieldset>
      <Duration id="poll-length" label="Voting stays open for" />
    </SampleForm>
  );
}

export function QaForm() {
  const [topic, setTopic] = useState("");
  const [anonymous, setAnonymous] = useState(true);

  return (
    <SampleForm what="Q&A" ready={topic.trim().length > 0} submitLabel="Open Q&A">
      <div className="space-y-2">
        <Label htmlFor="qa-topic">What can people ask you about?</Label>
        <Textarea id="qa-topic" rows={3} value={topic} maxLength={280} placeholder="Ask me anything about home recording" onChange={(event) => setTopic(event.target.value)} />
      </div>
      <Duration id="qa-length" label="Take questions for" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-border bg-card p-4">
        <Label htmlFor="qa-anonymous" className="cursor-pointer">
          <span className="block text-sm font-medium">Allow anonymous questions</span>
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Askers can hide their name from other members.</span>
        </Label>
        <Switch id="qa-anonymous" checked={anonymous} onCheckedChange={setAnonymous} />
      </div>
    </SampleForm>
  );
}

export function CollabVideoForm() {
  const [partner, setPartner] = useState("");
  const [caption, setCaption] = useState("");
  const [share, setShare] = useState(50);

  return (
    <SampleForm what="collaboration video" ready={partner.trim().length > 2} submitLabel="Send invite">
      <div className="space-y-2">
        <Label htmlFor="collab-partner">Creator to invite</Label>
        <Input id="collab-partner" value={partner} maxLength={25} placeholder="@username" onChange={(event) => setPartner(event.target.value)} />
        <p className="text-xs text-muted-foreground">The video is posted on both profiles once they accept.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="collab-caption">Caption</Label>
        <Textarea id="collab-caption" rows={3} value={caption} maxLength={2200} onChange={(event) => setCaption(event.target.value)} />
      </div>
      <div className="space-y-3">
        <Label htmlFor="collab-share">Your share of what this video earns</Label>
        <Slider id="collab-share" min={10} max={90} step={5} value={[share]} onValueChange={(value) => setShare(value[0] ?? 50)} />
        <p className="text-sm text-muted-foreground">
          You {share}% · Partner {100 - share}%
        </p>
      </div>
    </SampleForm>
  );
}

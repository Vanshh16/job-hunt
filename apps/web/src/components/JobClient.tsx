"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { deleteJob, generateForJob, rescoreJob, updateJob } from "@/app/actions";

const KINDS = [
  { k: "cover", label: "Cover letter" },
  { k: "referral", label: "Referral request" },
  { k: "recruiter", label: "Recruiter email" },
  { k: "followup", label: "Follow-up" },
  { k: "thankyou", label: "Thank-you" },
] as const;

export function AiWriter({ jobId, initialCover }: { jobId: string; initialCover: string | null }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["k"]>("cover");
  const [extra, setExtra] = useState("");
  const [text, setText] = useState(initialCover ?? "");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);

  return (
    <section className="card">
      <header className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
        <Sparkles className="size-4 text-brand-600" />
        <h2 className="h2">AI writer</h2>
      </header>
      <div className="space-y-3 p-5">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {KINDS.map((x) => (
            <button
              key={x.k}
              onClick={() => setKind(x.k)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${kind === x.k ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="input" placeholder="Optional: anything to emphasise (e.g. my hackathon win, keep it short)" value={extra} onChange={(e) => setExtra(e.target.value)} />
          <button
            className="btn-primary shrink-0"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setErr("");
                try {
                  setText(await generateForJob(jobId, kind, extra));
                } catch (e) {
                  setErr(e instanceof Error ? e.message : "Failed");
                }
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {pending ? "Writing…" : "Generate"}
          </button>
        </div>
        {err && <p className="text-sm text-rose-600">{err}</p>}
        {text && (
          <div className="relative">
            <textarea className="textarea min-h-72" value={text} onChange={(e) => setText(e.target.value)} />
            <button
              className="btn-secondary btn-sm absolute top-2 right-2"
              onClick={() => {
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function JobEditor(props: { id: string; notes: string | null; followUpAt: string | null; deadline: string | null; url: string | null }) {
  const [notes, setNotes] = useState(props.notes ?? "");
  const [followUpAt, setFollow] = useState(props.followUpAt ?? "");
  const [deadline, setDeadline] = useState(props.deadline ?? "");
  const [url, setUrl] = useState(props.url ?? "");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  return (
    <section className="card">
      <header className="border-b border-slate-100 px-5 py-3.5">
        <h2 className="h2">Notes & reminders</h2>
      </header>
      <div className="space-y-4 p-5">
        <div>
          <label className="label">Apply link</label>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Follow up on</label>
            <input type="date" className="input" value={followUpAt} onChange={(e) => setFollow(e.target.value)} />
          </div>
          <div>
            <label className="label">Deadline</label>
            <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="textarea min-h-28" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Referrer, recruiter, interview rounds…" />
        </div>
        <button
          className="btn-secondary w-full"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await updateJob(props.id, { notes, followUpAt: followUpAt || null, deadline: deadline || null, url });
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            })
          }
        >
          {saved ? <Check className="size-4 text-emerald-600" /> : pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {saved ? "Saved" : pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </section>
  );
}

export function RescoreButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button className="btn-ghost btn-sm" disabled={pending} onClick={() => start(() => rescoreJob(id))}>
      <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
      {pending ? "Analyzing…" : "Re-analyze"}
    </button>
  );
}

export function DeleteJobButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button className="btn-ghost btn-sm text-rose-600! hover:bg-rose-50!" disabled={pending} onClick={() => confirm("Delete this job permanently?") && start(() => deleteJob(id))}>
      <Trash2 className="size-3.5" /> Delete job
    </button>
  );
}

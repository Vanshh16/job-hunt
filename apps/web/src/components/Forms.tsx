"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Check, CheckCircle2, FileText, Loader2, Plus, RefreshCw, Sparkles, Star, Trash2, Upload, X } from "lucide-react";
import {
  addManualJob, deleteAnswer, deleteResume, findTelegramChats, importText, renameResume,
  rescoreOpenJobs, saveAnswer, savePreferences, saveProfile, setDefaultResume, testTelegram, uploadResume,
} from "@/app/actions";
import type { ProfileFieldDef, Preferences } from "@/lib/profile";
import { ScoreBadge } from "./ui";

function Status({ state }: { state: { ok?: boolean; error?: string } | null }) {
  if (state?.error) return <span className="text-sm text-rose-600">{state.error}</span>;
  if (state?.ok)
    return (
      <span className="inline-flex items-center gap-1 text-sm text-emerald-600">
        <CheckCircle2 className="size-4" /> Saved
      </span>
    );
  return null;
}

function Spin({ on }: { on: boolean }) {
  return on ? <Loader2 className="size-4 animate-spin" /> : null;
}

function Section({ title, description, children, footer }: { title: string; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="card">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="h2">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
      </header>
      <div className="p-5">{children}</div>
      {footer && <footer className="flex items-center gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{footer}</footer>}
    </section>
  );
}

// ---------- Import ----------

export function ImportForm() {
  const [state, action, pending] = useActionState(importText, null);
  return (
    <form action={action}>
      <Section
        title="Paste a job post"
        description="Telegram or WhatsApp forwards, LinkedIn posts, emails — anything. Posts listing several jobs are split automatically."
        footer={
          <>
            <button className="btn-primary" disabled={pending}>
              {pending ? <Spin on /> : <Sparkles className="size-4" />}
              {pending ? "Extracting & scoring…" : "Extract jobs"}
            </button>
            {state?.error && <span className="text-sm text-rose-600">{state.error}</span>}
          </>
        }
      >
        <textarea name="text" className="textarea min-h-56" placeholder="Company X is hiring Frontend Interns! Batch 2025/26. Apply: https://…" required />
        {state?.results && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {state.results.length === 0 && <li className="p-3 text-sm text-slate-500">No job openings found in that text.</li>}
            {state.results.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <ScoreBadge score={r.score} />
                <Link href={`/jobs/${r.id}`} className="flex-1 font-medium text-slate-900 hover:text-brand-700">
                  {r.title} <span className="font-normal text-slate-500">· {r.company}</span>
                </Link>
                <span className={`text-xs ${r.created ? "text-emerald-600" : "text-slate-400"}`}>{r.created ? "Added" : "Already saved"}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </form>
  );
}

export function ManualJobForm() {
  const [state, action, pending] = useActionState(addManualJob, null);
  return (
    <form action={action}>
      <Section
        title="Add a job manually"
        description="For roles you found elsewhere. Paste the description to get a fit score."
        footer={
          <>
            <button className="btn-secondary" disabled={pending}>
              {pending ? <Spin on /> : <Plus className="size-4" />}
              {pending ? "Adding…" : "Add job"}
            </button>
            {state?.error && <span className="text-sm text-rose-600">{state.error}</span>}
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Job title <span className="text-rose-500">*</span></label><input name="title" className="input" required /></div>
          <div><label className="label">Company <span className="text-rose-500">*</span></label><input name="company" className="input" required /></div>
          <div><label className="label">Apply link</label><input name="url" className="input" type="url" placeholder="https://" /></div>
          <div><label className="label">Location</label><input name="location" className="input" /></div>
          <div className="sm:col-span-2"><label className="label">Job description</label><textarea name="description" className="textarea min-h-28" /></div>
        </div>
      </Section>
    </form>
  );
}

// ---------- Resumes ----------

export function ResumeUpload() {
  const [state, action, pending] = useActionState(uploadResume, null);
  return (
    <form action={action} key={state?.at}>
      <Section
        title="Upload a resume"
        description="Text-based PDF, up to 4 MB. Give each version a clear label."
        footer={
          <>
            <button className="btn-primary" disabled={pending}>
              {pending ? <Spin on /> : <Upload className="size-4" />}
              {pending ? "Uploading…" : "Upload resume"}
            </button>
            <Status state={state} />
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Label</label><input name="label" className="input" placeholder="e.g. Frontend, Backend, Analytics" /></div>
          <div>
            <label className="label">PDF file</label>
            <input name="file" type="file" accept=".pdf,.txt" required className="block w-full text-sm text-slate-600 file:mr-3 file:h-9 file:rounded-lg file:border file:border-slate-200 file:bg-white file:px-3 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-50" />
          </div>
        </div>
      </Section>
    </form>
  );
}

export function ResumeRow({ r }: { r: { id: string; label: string; fileName: string; isDefault: boolean; chars: number; createdAt: string } }) {
  const [label, setLabel] = useState(r.label);
  const [pending, start] = useTransition();
  return (
    <li className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center ${pending ? "opacity-50" : ""}`}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 ring-1 ring-rose-100">
        <FileText className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <input
          className="-ml-1.5 w-full max-w-xs rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium text-slate-900 outline-none hover:border-slate-200 focus:border-brand-500"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={() => label.trim() && label !== r.label && start(() => renameResume(r.id, label.trim()))}
          aria-label="Resume label"
        />
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          <a href={`/api/resumes/${r.id}/file`} target="_blank" className="hover:text-brand-700 hover:underline">{r.fileName}</a>
          <span className="text-slate-300">·</span>
          <span>{r.chars.toLocaleString("en-IN")} characters read</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {r.isDefault ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 ring-inset">
            <Star className="size-3 fill-current" /> Default
          </span>
        ) : (
          <button className="btn-ghost btn-sm" onClick={() => start(() => setDefaultResume(r.id))}>Make default</button>
        )}
        <button className="btn-ghost btn-sm text-rose-600! hover:bg-rose-50!" aria-label="Delete resume" onClick={() => confirm("Delete this resume?") && start(() => deleteResume(r.id))}>
          <Trash2 className="size-4" />
        </button>
      </div>
    </li>
  );
}

export function RescoreAll() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="btn-secondary" disabled={pending} onClick={() => start(async () => setMsg(`Re-scored ${(await rescoreOpenJobs()).rescored} jobs`))}>
        <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} />
        {pending ? "Re-scoring…" : "Re-score open jobs"}
      </button>
      <span className="text-sm text-slate-500">{msg || "Run after uploading or replacing a resume."}</span>
    </div>
  );
}

// ---------- Profile ----------

export function ProfileForm({ defs, values }: { defs: ProfileFieldDef[]; values: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveProfile, null);
  const known = new Set(defs.map((d) => d.key));
  const [extras, setExtras] = useState(Object.entries(values).filter(([k]) => !known.has(k)));
  const groups = [...new Set(defs.map((d) => d.group))];
  return (
    <form action={action} className="space-y-6">
      {groups.map((g) => (
        <Section key={g} title={g}>
          <div className="grid gap-4 sm:grid-cols-2">
            {defs.filter((d) => d.group === g).map((d) => (
              <div key={d.key} className={d.type === "textarea" ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={d.key}>{d.label}</label>
                {d.type === "textarea" ? (
                  <textarea id={d.key} name={d.key} defaultValue={values[d.key] ?? ""} placeholder={d.placeholder} className="textarea min-h-20" />
                ) : (
                  <input id={d.key} name={d.key} type={d.type === "date" ? "date" : "text"} defaultValue={values[d.key] ?? ""} placeholder={d.placeholder} className="input" />
                )}
              </div>
            ))}
          </div>
        </Section>
      ))}
      <Section title="Custom fields" description={<>Anything else forms keep asking — e.g. &ldquo;Father&apos;s name&rdquo; or &ldquo;HackerRank ID&rdquo;. Autofill and the AI use these too.</>}>
        <div className="space-y-2">
          {extras.map(([k, v], i) => (
            <div key={i} className="flex gap-2">
              <input name="extra_key" defaultValue={k} placeholder="Field name" className="input max-w-60" />
              <input name="extra_value" defaultValue={v} placeholder="Value" className="input" />
              <button type="button" className="btn-ghost px-2.5!" aria-label="Remove field" onClick={() => setExtras(extras.filter((_, j) => j !== i))}>
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button type="button" className="btn-ghost btn-sm text-brand-700!" onClick={() => setExtras([...extras, ["", ""]])}>
            <Plus className="size-4" /> Add field
          </button>
        </div>
      </Section>
      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-5">
        <button className="btn-primary" disabled={pending}>
          <Spin on={pending} /> {pending ? "Saving…" : "Save profile"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function PreferencesForm({ prefs }: { prefs: Preferences }) {
  const [state, action, pending] = useActionState(savePreferences, null);
  const f = (name: keyof Preferences, label: string, hint?: string, type = "text") => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={String(prefs[name])} className="input" />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
  return (
    <form action={action}>
      <Section
        title="Job preferences"
        description="Used to score every job's fit for you."
        footer={
          <>
            <button className="btn-primary" disabled={pending}>
              <Spin on={pending} /> {pending ? "Saving…" : "Save preferences"}
            </button>
            <Status state={state} />
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {f("targetRoles", "Target roles")}
          {f("locations", "Preferred locations")}
          {f("experienceLevel", "Your experience level")}
          {f("mustHaveKeywords", "Boost keywords", "Jobs mentioning these score higher")}
          {f("excludeKeywords", "Exclude keywords", "Jobs mentioning these score lower")}
          <div className="grid grid-cols-2 gap-4">
            {f("minScoreToNotify", "Notify at score ≥", undefined, "number")}
            {f("followUpDays", "Follow up after (days)", undefined, "number")}
          </div>
        </div>
      </Section>
    </form>
  );
}

// ---------- Answers ----------

export function AnswerForm({ a }: { a?: { id: string; question: string; answer: string; uses: number } }) {
  const [state, action, pending] = useActionState(saveAnswer, null);
  const [del, startDel] = useTransition();
  return (
    <form action={action} key={a ? a.id : state?.at} className={`card p-4 ${del ? "opacity-50" : ""} ${a ? "" : "border-dashed"}`}>
      <input type="hidden" name="id" value={a?.id ?? ""} />
      <input name="question" defaultValue={a?.question} placeholder="Question, e.g. Why do you want to work here?" className="input font-medium" required />
      <textarea name="answer" defaultValue={a?.answer} placeholder="Your answer" className="textarea mt-2 min-h-24" required />
      <div className="mt-3 flex items-center gap-3">
        <button className="btn-secondary btn-sm" disabled={pending}>
          {pending ? <Spin on /> : a ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
          {pending ? "Saving…" : a ? "Save" : "Add answer"}
        </button>
        {a && <span className="text-xs text-slate-400">Used {a.uses} time{a.uses === 1 ? "" : "s"}</span>}
        <Status state={state} />
        {a && (
          <button type="button" className="btn-ghost btn-sm ml-auto text-rose-600! hover:bg-rose-50!" onClick={() => confirm("Delete this answer?") && startDel(() => deleteAnswer(a.id))}>
            <Trash2 className="size-3.5" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}

// ---------- Settings ----------

export function TelegramTools() {
  const [msg, setMsg] = useState("");
  const [chats, setChats] = useState<{ id: number; name: string }[]>([]);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary" disabled={pending} onClick={() => start(async () => { const r = await findTelegramChats(); setChats(r.chats); setMsg(r.error ?? (r.chats.length ? "" : "No chats found. Send /start to your bot first, then try again.")); })}>
          Detect my chat ID
        </button>
        <button className="btn-secondary" disabled={pending} onClick={() => start(async () => { const r = await testTelegram(); setMsg(r.error ?? "Test message sent."); })}>
          <Spin on={pending} /> Send test message
        </button>
      </div>
      {chats.map((c) => (
        <div key={c.id} className="font-mono text-sm text-slate-700">
          {c.name}: <b>{c.id}</b>
        </div>
      ))}
      {msg && <p className="text-sm text-slate-600">{msg}</p>}
    </div>
  );
}

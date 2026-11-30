import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { AnswerForm } from "@/components/Forms";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Answer bank" };

const STARTERS = [
  "Why do you want to join our company?",
  "Tell us about yourself",
  "Describe a challenging project you worked on",
  "What are your strengths?",
  "Are you willing to work from office 5 days a week?",
  "Are you comfortable with a service agreement / bond?",
];

export default async function AnswersPage() {
  const answers = await prisma.answer.findMany({ orderBy: [{ uses: "desc" }, { updatedAt: "desc" }] });
  const have = new Set(answers.map((a) => a.question.toLowerCase()));
  const missing = STARTERS.filter((s) => !have.has(s.toLowerCase()));
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Answer bank"
        description={<>Reusable answers to screening questions. Autofill uses a saved answer when a question closely matches, and the AI uses them as reference. Save good answers from the extension with &ldquo;Save answers to bank&rdquo;.</>}
      />
      {missing.length > 0 && (
        <div className="mb-4">
          <div className="eyebrow mb-2">Worth writing</div>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span key={m} className="rounded-md bg-white px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-200">{m}</span>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-3">
        <AnswerForm />
        {answers.map((a) => (
          <AnswerForm key={a.id} a={a} />
        ))}
      </div>
    </div>
  );
}

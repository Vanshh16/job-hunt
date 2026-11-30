import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { RescoreAll, ResumeRow, ResumeUpload } from "@/components/Forms";
import { Card, Empty, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resumes" };

export default async function ResumesPage() {
  const resumes = await prisma.resume.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, label: true, fileName: true, isDefault: true, text: true, createdAt: true } });
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Resumes"
        description="Keep 2–3 focused versions. For every job, the AI scores each one, recommends the best, and suggests edits when none fit well. The extension attaches the recommended file."
      />
      <div className="space-y-6">
        <Card title="Your resumes" description={`${resumes.length} uploaded`} bodyClassName="" actions={resumes.length > 0 ? undefined : null}>
          {resumes.length ? (
            <ul className="divide-y divide-slate-100">
              {resumes.map((r) => (
                <ResumeRow key={r.id} r={{ id: r.id, label: r.label, fileName: r.fileName, isDefault: r.isDefault, chars: r.text.length, createdAt: r.createdAt.toISOString() }} />
              ))}
            </ul>
          ) : (
            <Empty icon={FileText} title="No resumes yet">Upload your first resume below.</Empty>
          )}
        </Card>
        <ResumeUpload />
        {resumes.length > 0 && <RescoreAll />}
      </div>
    </div>
  );
}

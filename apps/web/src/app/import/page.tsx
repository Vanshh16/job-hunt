import type { Metadata } from "next";
import { ImportForm, ManualJobForm } from "@/components/Forms";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Add jobs" };

export default function ImportPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Add jobs" description="Your Telegram groups sync automatically. Use this for anything you find elsewhere." />
      <div className="space-y-6">
        <ImportForm />
        <ManualJobForm />
      </div>
    </div>
  );
}

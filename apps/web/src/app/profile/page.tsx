import type { Metadata } from "next";
import { PROFILE_FIELDS, getProfile } from "@/lib/profile";
import { PreferencesForm, ProfileForm } from "@/components/Forms";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { fields, preferences } = await getProfile();
  // RegExps can't cross the server/client boundary.
  const defs = PROFILE_FIELDS.map(({ patterns: _p, ...d }) => d);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Profile" description="Fill this in once. The extension uses it to autofill applications, and the AI uses it to answer screening questions." />
      <div className="space-y-6">
        <PreferencesForm prefs={preferences} />
        <ProfileForm defs={defs} values={fields} />
      </div>
    </div>
  );
}

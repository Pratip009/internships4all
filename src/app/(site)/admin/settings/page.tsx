import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/dash-shell";
import { SettingsForm } from "./form";

export const metadata: Metadata = { title: "Platform settings" };

export default async function PlatformSettings() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Platform settings" />
      <SettingsForm
        v={{
          requireInternshipApproval: s.requireInternshipApproval,
          autoApproveVerifiedCompanies: s.autoApproveVerifiedCompanies,
          allowStudentSignups: s.allowStudentSignups,
          allowEmployerSignups: s.allowEmployerSignups,
          supportEmail: s.supportEmail,
          maintenanceMessage: s.maintenanceMessage,
        }}
      />
    </>
  );
}

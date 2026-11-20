import { Badge } from "./badge";
import { STATUS_META, type ApplicationStatus } from "@/lib/constants";

export function StatusPill({ status }: { status: string }) {
  const meta = STATUS_META[status as ApplicationStatus] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const LISTING: Record<string, { label: string; tone: "neutral" | "info" | "good" | "warn" | "bad" }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending: { label: "In review", tone: "warn" },
  published: { label: "Live", tone: "good" },
  closed: { label: "Closed", tone: "neutral" },
  rejected: { label: "Needs changes", tone: "bad" },
};
export function ListingStatus({ status }: { status: string }) {
  const m = LISTING[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

const VERIFY: Record<string, { label: string; tone: "neutral" | "info" | "good" | "warn" | "bad" }> = {
  incomplete: { label: "Profile incomplete", tone: "neutral" },
  pending: { label: "Awaiting verification", tone: "warn" },
  approved: { label: "Verified", tone: "good" },
  rejected: { label: "Changes requested", tone: "bad" },
};
export function VerifyStatus({ status }: { status: string }) {
  const m = VERIFY[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

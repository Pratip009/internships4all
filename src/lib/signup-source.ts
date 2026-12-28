import "server-only";
import { cookies } from "next/headers";
import { SOURCE_COOKIE } from "./source-cookie";

/** Read the first-visit source saved by <SourceTracker>, for storing on a new account. */
export async function signupSource() {
  try {
    const v = new URLSearchParams((await cookies()).get(SOURCE_COOKIE)?.value ?? "");
    const clean = (k: string) => (v.get(k) ?? "").toLowerCase().replace(/[^\w.\- ]/g, "").trim().slice(0, 120);
    return { signupSource: clean("s") || "direct", signupCampaign: clean("c") };
  } catch {
    return { signupSource: "direct", signupCampaign: "" };
  }
}

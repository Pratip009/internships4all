import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ActionError } from "@/lib/session";
import type { ActionState } from "@/lib/validation";

/** Wraps a server action body: turns known errors into form state, re-throws redirects. */
export async function safe(fn: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ActionError) return { ok: false, error: e.message };
    if (e && typeof e === "object" && "code" in e && (e as { code: number }).code === 11000) {
      return { ok: false, error: "That already exists." };
    }
    console.error("[action] unexpected error", e);
    return { ok: false, error: "Something went wrong on our side. Try again in a moment." };
  }
}

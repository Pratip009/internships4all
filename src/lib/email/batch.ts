import "server-only";
import { Resend } from "resend";
import { renderEmail, type EmailBlock } from "./layout";
import { appName } from "@/lib/utils";

/** Sends up to 100 emails per API call (Resend batch). */
export async function sendBatch(items: { to: string; subject: string; preview: string; heading: string; blocks: EmailBlock[] }[]) {
  if (!items.length) return 0;
  if (!process.env.RESEND_API_KEY) {
    console.warn(`[email] RESEND_API_KEY missing — skipped ${items.length} batch emails`);
    return 0;
  }
  const r = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.EMAIL_FROM ?? `${appName()} <onboarding@resend.dev>`;
  let sent = 0;
  for (let i = 0; i < items.length; i += 100) {
    const chunk = items.slice(i, i + 100).map((it) => {
      const { html, text } = renderEmail(it);
      return { from, to: it.to, subject: it.subject, html, text };
    });
    const { error } = await r.batch.send(chunk);
    if (error) console.error("[email] batch error", error);
    else sent += chunk.length;
    await new Promise((res) => setTimeout(res, 600));
  }
  return sent;
}

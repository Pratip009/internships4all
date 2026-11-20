import { appName, appUrl } from "@/lib/utils";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type EmailBlock =
  | { kind: "p"; text: string }
  | { kind: "button"; label: string; href: string }
  | { kind: "facts"; rows: [string, string][] }
  | { kind: "small"; text: string };

/** Table-based, inline-styled layout that renders consistently in Gmail, Outlook and Apple Mail. */
export function renderEmail(opts: { preview: string; heading: string; blocks: EmailBlock[] }) {
  const name = appName();
  const body = opts.blocks
    .map((b) => {
      switch (b.kind) {
        case "p":
          return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#2B3A5E">${esc(b.text)}</p>`;
        case "small":
          return `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#5B6478">${esc(b.text)}</p>`;
        case "button":
          return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="border-radius:10px;background:#F2B705"><a href="${esc(b.href)}" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#16213E;text-decoration:none;border-radius:10px">${esc(b.label)}</a></td></tr></table>`;
        case "facts":
          return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border:1px solid #DCE0EA;border-radius:12px">${b.rows
            .map(
              ([k, v]) =>
                `<tr><td style="padding:10px 14px;font-size:13px;color:#5B6478;width:38%;border-bottom:1px solid #ECEEF4">${esc(k)}</td><td style="padding:10px 14px;font-size:14px;color:#16213E;border-bottom:1px solid #ECEEF4">${esc(v)}</td></tr>`,
            )
            .join("")}</table>`;
      }
    })
    .join("");

  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>${esc(opts.heading)}</title></head>
<body style="margin:0;background:#F5F6FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(opts.preview)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6FA;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 18px"><a href="${appUrl()}" style="text-decoration:none"><img src="${appUrl()}/brand/logo.png" width="200" height="36" alt="${esc(name)}" style="display:block;border:0;height:auto;max-width:200px;font-size:20px;font-weight:800;color:#16213E"></a></td></tr>
<tr><td style="background:#ffffff;border-radius:18px;padding:32px 28px;border:1px solid #DCE0EA">
<h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#16213E;letter-spacing:-0.01em">${esc(opts.heading)}</h1>
${body}
</td></tr>
<tr><td style="padding:18px 4px;font-size:12px;color:#5B6478;line-height:1.5">You’re getting this because you have an account on ${esc(name)}. Manage email preferences in <a href="${appUrl()}/settings" style="color:#2F5BD3">Settings</a>.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [opts.heading, "", ...opts.blocks.map((b) => (b.kind === "button" ? `${b.label}: ${b.href}` : b.kind === "facts" ? b.rows.map((r) => `${r[0]}: ${r[1]}`).join("\n") : b.text))].join("\n\n");
  return { html, text };
}

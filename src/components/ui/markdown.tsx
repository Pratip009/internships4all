import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/** Renders admin-authored Markdown, sanitized. */
export function Markdown({ source, className }: { source: string; className?: string }) {
  const raw = marked.parse(source ?? "", { async: false, gfm: true, breaks: true }) as string;
  const html = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2"]),
    allowedAttributes: { a: ["href", "title", "target", "rel"], img: ["src", "alt", "title"] },
    allowedSchemes: ["https", "http", "mailto"],
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }) },
  });
  return <div className={`prose-brand ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

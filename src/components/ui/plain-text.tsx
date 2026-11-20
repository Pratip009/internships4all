/** Renders user-written plain text with paragraphs and line breaks preserved. Never HTML. */
export function PlainText({ text, className }: { text?: string | null; className?: string }) {
  if (!text) return null;
  return (
    <div className={className}>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="mb-3 whitespace-pre-line last:mb-0">
          {p}
        </p>
      ))}
    </div>
  );
}

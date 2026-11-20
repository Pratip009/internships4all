"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { saveContentAction, deleteContentAction } from "@/lib/actions/admin";
import { Input, Textarea, Select, Checkbox } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { FileUpload } from "@/components/ui/file-upload";
import { ConfirmAction } from "@/components/ui/confirm-action";

export type Kind = "banner" | "testimonial" | "faq" | "page" | "post";
type R = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));

export function ContentForm({ kind, id, initial }: { kind: Kind; id: string | null; initial: R }) {
  const [state, action] = useActionState(saveContentAction.bind(null, kind, id), {});
  const fe = state.fieldErrors ?? {};
  const [image, setImage] = useState(s((initial.photo as R)?.url ?? (initial.cover as R)?.url));
  const active = initial.active ?? initial.published ?? true;

  return (
    <form action={action} className="space-y-5">
      {kind === "banner" && (
        <>
          <Input name="message" label="Message" defaultValue={s(initial.message)} required maxLength={200} error={fe.message} />
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr_100px]">
            <Input name="linkLabel" label="Link text" optional defaultValue={s(initial.linkLabel)} />
            <Input name="link" label="Link" optional defaultValue={s(initial.link)} placeholder="/internships?mode=remote" />
            <Input name="order" label="Order" type="number" defaultValue={s(initial.order) || "0"} />
          </div>
        </>
      )}
      {kind === "testimonial" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="name" label="Name" defaultValue={s(initial.name)} required error={fe.name} />
            <Input name="role" label="Role" optional defaultValue={s(initial.role)} placeholder="Interned at Kitebird Labs" />
          </div>
          <Textarea name="quote" label="Quote" defaultValue={s(initial.quote)} required rows={4} maxLength={600} error={fe.quote} />
          <ImageField value={image} onChange={setImage} name="photoUrl" label="Photo" />
          <Input name="order" label="Order" type="number" defaultValue={s(initial.order) || "0"} wrapperClassName="max-w-[120px]" />
        </>
      )}
      {kind === "faq" && (
        <>
          <Input name="question" label="Question" defaultValue={s(initial.question)} required error={fe.question} />
          <Textarea name="answer" label="Answer" defaultValue={s(initial.answer)} required rows={5} error={fe.answer} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select name="audience" label="Audience" defaultValue={s(initial.audience) || "all"}>
              <option value="all">Everyone</option>
              <option value="student">Students</option>
              <option value="employer">Employers</option>
            </Select>
            <Input name="order" label="Order" type="number" defaultValue={s(initial.order) || "0"} />
          </div>
        </>
      )}
      {kind === "page" && (
        <>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Input name="title" label="Title" defaultValue={s(initial.title)} required error={fe.title} />
            <Input name="slug" label="URL slug" defaultValue={s(initial.slug)} required placeholder="privacy" error={fe.slug} hint="Lives at /p/slug" />
          </div>
          <Textarea name="body" label="Content (Markdown)" defaultValue={s(initial.body)} rows={20} className="font-mono text-sm" />
        </>
      )}
      {kind === "post" && (
        <>
          <Input name="title" label="Title" defaultValue={s(initial.title)} required error={fe.title} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="slug" label="URL slug" optional defaultValue={s(initial.slug)} hint="Generated from the title if empty." />
            <Input name="tags" label="Tags" optional defaultValue={Array.isArray(initial.tags) ? initial.tags.join(", ") : ""} placeholder="Resumes, Interviews" />
          </div>
          <Textarea name="excerpt" label="Excerpt" defaultValue={s(initial.excerpt)} rows={2} maxLength={300} />
          <ImageField value={image} onChange={setImage} name="coverUrl" label="Cover image" />
          <Textarea name="body" label="Article (Markdown)" defaultValue={s(initial.body)} rows={22} className="font-mono text-sm" />
        </>
      )}
      <Checkbox name="active" defaultChecked={Boolean(active)} label={kind === "post" || kind === "page" ? "Published" : "Active"} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">Save</SubmitButton>
    </form>
  );
}

function ImageField({ value, onChange, name, label }: { value: string; onChange: (v: string) => void; name: string; label: string }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">
        {label} <span className="font-normal text-ink-muted">optional</span>
      </p>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-4">
        {value && <Image src={value} alt="" width={96} height={64} className="h-16 w-24 rounded-field object-cover" />}
        <FileUpload kind="content" accept="image/png,image/jpeg,image/webp" maxMb={3} label={value ? "Replace" : "Upload image"} onUploaded={(f) => onChange(f.url)} />
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-sm text-rose hover:underline">
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export function DeleteContent({ kind, id }: { kind: Kind; id: string }) {
  return (
    <ConfirmAction action={() => deleteContentAction(kind, id)} variant="ghost" confirm={{ title: "Delete this item?", confirmLabel: "Delete", danger: true }}>
      <Trash2 size={15} />
      <span className="sr-only">Delete</span>
    </ConfirmAction>
  );
}

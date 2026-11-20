import { z } from "zod";

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
};

export function fieldErrorsFrom(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function invalid(err: z.ZodError): ActionState {
  return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(err) };
}

export const str = (max = 200) => z.string().trim().max(max, `Keep it under ${max} characters.`);
export const reqStr = (label: string, max = 200) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `Keep it under ${max} characters.`);
export const optUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "Enter a full link starting with https://")
  .optional()
  .default("");

export const emailField = z.string().trim().toLowerCase().max(254).email("Enter a valid email address.");

export const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use 128 characters or fewer.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use at least one letter and one number.");

/** Read FormData entries, collapsing repeated keys into arrays when listed in `arrays`. */
export function formToObject(fd: FormData, arrays: string[] = []) {
  const obj: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = fd.getAll(key).filter((v) => typeof v === "string") as string[];
    obj[key] = arrays.includes(key) ? all.filter((v) => v.trim() !== "") : all[0];
  }
  return obj;
}

/** Parse a JSON-encoded hidden field safely. */
export function jsonField<T>(fd: FormData, key: string, fallback: T): T {
  const raw = fd.get(key);
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

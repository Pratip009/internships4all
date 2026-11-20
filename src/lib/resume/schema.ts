import { z } from "zod";

const s = (max: number) => z.string().trim().max(max).catch("").default("");
const year = z.coerce.number().int().min(1950).max(2100).optional().catch(undefined);
const ym = z
  .string()
  .trim()
  .regex(/^\d{4}(-\d{2})?$/)
  .optional()
  .catch(undefined);
const list = <T extends z.ZodTypeAny>(item: T, max: number) =>
  z
    .array(z.unknown())
    .catch([])
    .default([])
    .transform((a) => a.map((x) => item.safeParse(x)).filter((r) => r.success).map((r) => r.data as z.infer<T>).slice(0, max));

/** Lenient validator: anything malformed is dropped instead of failing the whole import. */
export const parsedResumeSchema = z.object({
  name: s(120),
  headline: s(140),
  about: s(2000),
  email: s(254),
  phone: s(20),
  location: s(120),
  links: z.object({ linkedin: s(300), github: s(300), portfolio: s(300) }).catch({ linkedin: "", github: "", portfolio: "" }).default({ linkedin: "", github: "", portfolio: "" }),
  skills: list(z.string().trim().min(1).max(60), 40),
  education: list(z.object({ institution: z.string().trim().min(1).max(160), degree: z.string().trim().min(1).max(120), field: s(120), startYear: year, endYear: year, grade: s(40) }), 8),
  experience: list(z.object({ title: z.string().trim().min(1).max(120), company: z.string().trim().min(1).max(120), startDate: ym, endDate: ym, current: z.boolean().catch(false).default(false), description: s(1500) }), 12),
  projects: list(z.object({ title: z.string().trim().min(1).max(120), link: s(300), description: s(1500) }), 12),
  certifications: list(z.object({ name: z.string().trim().min(1).max(160), issuer: s(120), year }), 15),
  achievements: list(z.string().trim().min(1).max(300), 15),
});
export type ParsedResume = z.infer<typeof parsedResumeSchema>;

export const feedbackSchema = z.object({
  score: z.coerce.number().int().min(0).max(100).catch(50),
  strengths: list(z.string().trim().min(1).max(240), 5),
  improvements: list(z.string().trim().min(1).max(240), 6),
});
export type ResumeFeedback = z.infer<typeof feedbackSchema>;

/** JSON Schema given to the model (mirrors the zod schema above). */
export const PARSE_TOOL_SCHEMA = {
  properties: {
    resume: {
      type: "object",
      properties: {
        name: { type: "string" },
        headline: { type: "string", description: "One line, under 140 chars, e.g. 'Final-year CSE student building full-stack web apps'. Write it from the resume if none is given." },
        about: { type: "string", description: "2–4 sentence first-person summary based only on the resume." },
        email: { type: "string" },
        phone: { type: "string" },
        location: { type: "string", description: "City, State" },
        links: { type: "object", properties: { linkedin: { type: "string" }, github: { type: "string" }, portfolio: { type: "string" } } },
        skills: { type: "array", items: { type: "string" }, description: "Concrete skills, tools and languages. Short canonical names (e.g. 'React', 'Python', 'Figma'). No soft-skill filler." },
        education: { type: "array", items: { type: "object", properties: { institution: { type: "string" }, degree: { type: "string" }, field: { type: "string" }, startYear: { type: "integer" }, endYear: { type: "integer" }, grade: { type: "string", description: "e.g. '8.4 CGPA' or '86%'" } }, required: ["institution", "degree"] } },
        experience: { type: "array", items: { type: "object", properties: { title: { type: "string" }, company: { type: "string" }, startDate: { type: "string", description: "YYYY-MM" }, endDate: { type: "string", description: "YYYY-MM, empty if current" }, current: { type: "boolean" }, description: { type: "string" } }, required: ["title", "company"] } },
        projects: { type: "array", items: { type: "object", properties: { title: { type: "string" }, link: { type: "string" }, description: { type: "string" } }, required: ["title"] } },
        certifications: { type: "array", items: { type: "object", properties: { name: { type: "string" }, issuer: { type: "string" }, year: { type: "integer" } }, required: ["name"] } },
        achievements: { type: "array", items: { type: "string" } },
      },
      required: ["name", "skills", "education", "experience", "projects"],
    },
    feedback: {
      type: "object",
      properties: {
        score: { type: "integer", description: "0–100: how well this resume would perform for internship applications (clarity, evidence of skills, quantified impact, contact info, length)." },
        strengths: { type: "array", items: { type: "string" }, description: "Up to 3 specific strengths." },
        improvements: { type: "array", items: { type: "string" }, description: "Up to 5 specific, actionable fixes, most important first." },
      },
      required: ["score", "strengths", "improvements"],
    },
  },
  required: ["resume", "feedback"],
};

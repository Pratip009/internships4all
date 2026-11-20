import { Schema, type Types, type InferSchemaType } from "mongoose";
import { model, fileSchemaDef } from "./_helpers";

const education = new Schema(
  {
    institution: { type: String, required: true, maxlength: 160 },
    degree: { type: String, required: true, maxlength: 120 },
    field: { type: String, default: "", maxlength: 120 },
    startYear: Number,
    endYear: Number,
    grade: { type: String, default: "", maxlength: 40 },
  },
  { _id: true },
);
const experience = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    company: { type: String, required: true, maxlength: 120 },
    startDate: String,
    endDate: String,
    current: { type: Boolean, default: false },
    description: { type: String, default: "", maxlength: 1500 },
  },
  { _id: true },
);
const project = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    link: { type: String, default: "" },
    description: { type: String, default: "", maxlength: 1500 },
  },
  { _id: true },
);
const certification = new Schema(
  {
    name: { type: String, required: true, maxlength: 160 },
    issuer: { type: String, default: "", maxlength: 120 },
    year: Number,
    link: { type: String, default: "" },
  },
  { _id: true },
);

const studentProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    headline: { type: String, default: "", maxlength: 140 },
    about: { type: String, default: "", maxlength: 2000 },
    phone: { type: String, default: "", maxlength: 20 },
    location: { type: String, default: "", maxlength: 120 },
    college: { type: String, default: "", maxlength: 160 },
    graduationYear: Number,
    skills: { type: [String], default: [], index: true },
    education: { type: [education], default: [] },
    experience: { type: [experience], default: [] },
    projects: { type: [project], default: [] },
    certifications: { type: [certification], default: [] },
    achievements: { type: [String], default: [] },
    links: {
      linkedin: { type: String, default: "" },
      github: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },
    resume: { ...fileSchemaDef, uploadedAt: Date, text: { type: String, default: "", select: false } },
    /** Result of reading the uploaded resume. The student reviews it before anything is imported. */
    resumeImport: {
      status: { type: String, enum: ["none", "pending", "ready", "failed", "applied", "dismissed"], default: "none" },
      source: { type: String, enum: ["ai", "basic", ""], default: "" },
      parsed: { type: Schema.Types.Mixed, default: null },
      feedback: { type: Schema.Types.Mixed, default: null },
      error: { type: String, default: "" },
      at: Date,
      appliedAt: Date,
    },
    preferences: {
      workModes: { type: [String], default: [] },
      locations: { type: [String], default: [] },
      categories: { type: [String], default: [] },
    },
    saved: [{ type: Schema.Types.ObjectId, ref: "Internship" }],
    recentlyViewed: [
      {
        _id: false,
        internship: { type: Schema.Types.ObjectId, ref: "Internship" },
        at: { type: Date, default: Date.now },
      },
    ],
    completion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type StudentProfileDoc = InferSchemaType<typeof studentProfileSchema> & { _id: Types.ObjectId };
export const StudentProfile = model("StudentProfile", studentProfileSchema);

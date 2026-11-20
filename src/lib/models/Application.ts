import { Schema, type Types, type InferSchemaType } from "mongoose";
import { model } from "./_helpers";
import { APPLICATION_STATUSES } from "@/lib/constants";

const applicationSchema = new Schema(
  {
    internship: { type: Schema.Types.ObjectId, ref: "Internship", required: true, index: true },
    company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resume: { url: String, publicId: String, name: String, custom: { type: Boolean, default: false } },
    /** Plain text of the resume, so employers can search inside resumes. */
    resumeText: { type: String, default: "", select: false },
    matchScore: { type: Number, default: 0, index: true },
    coverLetter: { type: String, default: "", maxlength: 4000 },
    answers: [
      { _id: false, questionId: String, prompt: String, answer: { type: String, maxlength: 3000 } },
    ],
    /** Snapshot so employers see what was submitted even if the profile changes later. */
    snapshot: {
      name: String,
      email: String,
      phone: String,
      headline: String,
      college: String,
      skills: [String],
      location: String,
    },
    status: { type: String, enum: APPLICATION_STATUSES, default: "submitted", index: true },
    timeline: [{ _id: false, status: String, at: { type: Date, default: Date.now }, note: String }],
    notes: [
      { author: { type: Schema.Types.ObjectId, ref: "User" }, text: { type: String, maxlength: 2000 }, at: { type: Date, default: Date.now } },
    ],
    interview: {
      at: Date,
      durationMins: Number,
      mode: { type: String, enum: ["video", "phone", "in-person", ""], default: "" },
      link: String,
      location: String,
      instructions: String,
    },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    unreadForStudent: { type: Number, default: 0 },
    unreadForEmployer: { type: Number, default: 0 },
  },
  { timestamps: true },
);
applicationSchema.index({ internship: 1, student: 1 }, { unique: true });
applicationSchema.index({ company: 1, status: 1, createdAt: -1 });

export type ApplicationDoc = InferSchemaType<typeof applicationSchema> & { _id: Types.ObjectId };
export const Application = model("Application", applicationSchema);

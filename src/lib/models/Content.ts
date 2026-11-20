import { Schema } from "mongoose";
import { model, fileSchemaDef } from "./_helpers";

const bannerSchema = new Schema(
  {
    message: { type: String, required: true, maxlength: 200 },
    linkLabel: { type: String, default: "" },
    link: { type: String, default: "" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const Banner = model("Banner", bannerSchema);

const testimonialSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    role: { type: String, default: "", maxlength: 120 },
    quote: { type: String, required: true, maxlength: 600 },
    photo: fileSchemaDef,
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const Testimonial = model("Testimonial", testimonialSchema);

const faqSchema = new Schema(
  {
    question: { type: String, required: true, maxlength: 300 },
    answer: { type: String, required: true, maxlength: 3000 },
    audience: { type: String, enum: ["all", "student", "employer"], default: "all" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const Faq = model("Faq", faqSchema);

const pageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true, maxlength: 160 },
    body: { type: String, default: "" },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Page = model("Page", pageSchema);

const postSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true, maxlength: 160 },
    excerpt: { type: String, default: "", maxlength: 300 },
    body: { type: String, default: "" },
    cover: fileSchemaDef,
    tags: { type: [String], default: [] },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    published: { type: Boolean, default: false, index: true },
    publishedAt: Date,
    readMinutes: { type: Number, default: 3 },
  },
  { timestamps: true },
);
export const Post = model("Post", postSchema);

const settingsSchema = new Schema(
  {
    key: { type: String, default: "global", unique: true },
    requireInternshipApproval: { type: Boolean, default: true },
    autoApproveVerifiedCompanies: { type: Boolean, default: true },
    allowStudentSignups: { type: Boolean, default: true },
    allowEmployerSignups: { type: Boolean, default: true },
    supportEmail: { type: String, default: "" },
    maintenanceMessage: { type: String, default: "" },
  },
  { timestamps: true },
);
export const Settings = model("Settings", settingsSchema);

import { Schema, type Types, type InferSchemaType } from "mongoose";
import { model, fileSchemaDef } from "./_helpers";

const companySchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    logo: fileSchemaDef,
    tagline: { type: String, default: "", maxlength: 140 },
    description: { type: String, default: "", maxlength: 4000 },
    website: { type: String, default: "" },
    socials: {
      linkedin: { type: String, default: "" },
      twitter: { type: String, default: "" },
      instagram: { type: String, default: "" },
    },
    industry: { type: String, default: "" },
    size: { type: String, default: "" },
    foundedYear: Number,
    location: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    verificationStatus: { type: String, enum: ["incomplete", "pending", "approved", "rejected"], default: "incomplete", index: true },
    verificationNote: { type: String, default: "" },
    verifiedAt: Date,
    featured: { type: Boolean, default: false, index: true },
    suspended: { type: Boolean, default: false },
  },
  { timestamps: true },
);
companySchema.index({ name: "text", industry: "text", location: "text" });

export type CompanyDoc = InferSchemaType<typeof companySchema> & { _id: Types.ObjectId };
export const Company = model("Company", companySchema);

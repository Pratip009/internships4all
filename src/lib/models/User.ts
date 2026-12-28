import { Schema, type Types, type InferSchemaType } from "mongoose";
import { model } from "./_helpers";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    image: { type: String, default: "" },
    imagePublicId: { type: String, default: "" },
    role: { type: String, enum: ["student", "employer", "admin", null], default: null },
    emailVerified: { type: Date, default: null },
    providers: { type: [String], default: [] },
    status: { type: String, enum: ["active", "blocked"], default: "active", index: true },
    blockedReason: { type: String, default: "" },
    /** Where they first came from: a campaign tag, the referring site, or "direct". */
    signupSource: { type: String, default: "", maxlength: 120 },
    signupCampaign: { type: String, default: "", maxlength: 120 },
    lastLoginAt: Date,
    passwordChangedAt: Date,
    notificationPrefs: {
      emailStatusUpdates: { type: Boolean, default: true },
      emailNewApplications: { type: Boolean, default: true },
      emailInternshipAlerts: { type: Boolean, default: true },
      emailDeadlineReminders: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ name: "text", email: "text" });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const User = model("User", userSchema);

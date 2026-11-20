import { Schema } from "mongoose";
import { model } from "./_helpers";

const reportSchema = new Schema(
  {
    targetType: { type: String, enum: ["internship", "application", "company"], required: true },
    target: { type: Schema.Types.ObjectId, required: true, index: true },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, required: true },
    details: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open", index: true },
    resolution: { type: String, default: "" },
  },
  { timestamps: true },
);
reportSchema.index({ reporter: 1, target: 1 }, { unique: true });

export const Report = model("Report", reportSchema);

import { Schema } from "mongoose";
import { model } from "./_helpers";

const taxonomySchema = new Schema(
  {
    kind: { type: String, enum: ["category", "industry", "location"], required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
taxonomySchema.index({ kind: 1, slug: 1 }, { unique: true });

export const Taxonomy = model("Taxonomy", taxonomySchema);

import { Schema } from "mongoose";
import { model } from "./_helpers";

/** A student's saved search, used for job alerts. `query` is the URL query string of /internships. */
const savedSearchSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, maxlength: 120 },
    query: { type: String, required: true, maxlength: 1000 },
    lastSentAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
savedSearchSchema.index({ user: 1, query: 1 }, { unique: true });

export const SavedSearch = model("SavedSearch", savedSearchSchema);

import { Schema } from "mongoose";
import { model } from "./_helpers";

/** One-time tokens for email verification and password reset. Only the SHA-256 hash is stored. */
const tokenSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["verify", "reset"], required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Token = model("Token", tokenSchema);

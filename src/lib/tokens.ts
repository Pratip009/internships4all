import "server-only";
import crypto from "node:crypto";
import type { Types } from "mongoose";
import { Token } from "@/lib/models";

const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export async function createToken(userId: Types.ObjectId | string, type: "verify" | "reset") {
  const raw = crypto.randomBytes(32).toString("base64url");
  const ttl = type === "verify" ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
  await Token.deleteMany({ user: userId, type });
  await Token.create({ user: userId, type, tokenHash: hash(raw), expiresAt: new Date(Date.now() + ttl) });
  return raw;
}

/** Validates and consumes a token in one step. Returns the user id or null. */
export async function consumeToken(raw: string, type: "verify" | "reset") {
  if (!raw || raw.length > 200) return null;
  const doc = await Token.findOneAndDelete({ tokenHash: hash(raw), type, expiresAt: { $gt: new Date() } });
  return doc ? String(doc.user) : null;
}

export async function peekToken(raw: string, type: "verify" | "reset") {
  if (!raw || raw.length > 200) return false;
  return Boolean(await Token.exists({ tokenHash: hash(raw), type, expiresAt: { $gt: new Date() } }));
}

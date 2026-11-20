import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { Settings } from "@/lib/models";

export const getSettings = cache(async () => {
  await connectDB();
  const s = await Settings.findOneAndUpdate({ key: "global" }, { $setOnInsert: { key: "global" } }, { upsert: true, new: true }).lean();
  return s!;
});

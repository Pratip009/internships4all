import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { Taxonomy } from "@/lib/models";

export { DEFAULT_TAXONOMY } from "./taxonomy-defaults";
import { DEFAULT_TAXONOMY } from "./taxonomy-defaults";

export type TaxKind = keyof typeof DEFAULT_TAXONOMY;

export const getTaxonomy = cache(async (kind: TaxKind): Promise<string[]> => {
  await connectDB();
  const rows = await Taxonomy.find({ kind, active: true }).sort({ order: 1, name: 1 }).select("name").lean();
  return rows.length ? rows.map((r) => r.name) : [...DEFAULT_TAXONOMY[kind]];
});

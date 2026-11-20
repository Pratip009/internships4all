import mongoose, { type Schema } from "mongoose";

function build<TSchema extends Schema>(name: string, schema: TSchema) {
  return mongoose.model(name, schema);
}

/** Re-use compiled models across hot reloads while keeping full schema type inference. */
export function model<TSchema extends Schema>(name: string, schema: TSchema): ReturnType<typeof build<TSchema>> {
  return (mongoose.models[name] as ReturnType<typeof build<TSchema>>) ?? build(name, schema);
}

export const fileSchemaDef = {
  url: { type: String, default: "" },
  publicId: { type: String, default: "" },
  name: { type: String, default: "" },
  bytes: { type: Number, default: 0 },
};
export type StoredFile = { url: string; publicId: string; name?: string; bytes?: number };

import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
const uri = process.env.MONGODB_URI ?? "";

// Shows what's being used, with the password hidden
console.log("URI:", uri.replace(/\/\/([^:]+):([^@]+)@/, (_, u, p) => `//${u}:${"*".repeat(p.length)}@`));
console.log("Password length:", (uri.match(/\/\/[^:]+:([^@]+)@/) ?? [])[1]?.length ?? "none found");

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log("✅ CONNECTED — credentials are correct");
} catch (e) {
  console.log("❌", e.message);
}
process.exit(0);
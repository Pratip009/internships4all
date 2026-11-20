import { Schema } from "mongoose";
import { model } from "./_helpers";

const messageSchema = new Schema(
  {
    application: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: { type: String, enum: ["student", "employer", "admin"], required: true },
    body: { type: String, required: true, maxlength: 4000 },
  },
  { timestamps: true },
);

export const Message = model("Message", messageSchema);

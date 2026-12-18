import mongoose from "mongoose"
import { SECTION_KEYS } from "../data/options.js"

const RequestSchema = new mongoose.Schema(
  {
    section: { type: String, enum: SECTION_KEYS, required: true },
    category: { type: String, default: "" },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    images: { type: [String], default: [], validate: { validator: (v) => Array.isArray(v) && v.length <= 3, message: "Max 3 images" } },
    state: { type: String, default: "" },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
)

export default mongoose.model("Request", RequestSchema)
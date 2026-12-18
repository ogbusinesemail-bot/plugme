import mongoose from "mongoose"
import { SECTION_KEYS } from "../data/options.js"

// One thing a creator is offering: an item, a room, a meal, a job, a service...
// Every listing belongs to a SELLER (the creator) and to one SECTION (tab).
const listingSchema = new mongoose.Schema(
    {
        seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

        section: { type: String, enum: SECTION_KEYS, required: true },
        category: { type: String, required: true },

        title: { type: String, required: true, trim: true, maxlength: 80 },
        description: { type: String, default: "", maxlength: 500 },

        // A price in naira. 0 means "free", null means "contact for price" (e.g. rooms, services)
        price: { type: Number, min: 0, max: 100000000, default: null },

        // Up to 5 Cloudinary image links. The first one is the cover photo.
        images: { type: [String], default: [], validate: { validator: (v) => Array.isArray(v) && v.length <= 5, message: "Max 5 images per listing" } },

        // A copy of the seller's state, so filtering is fast and never changes
        // if the seller later moves to another state.
        state: { type: String, required: true },
    },
    { timestamps: true }
)

// Speeds up the home page query: "newest listings of section X in this state".
// Without an index, MongoDB would read the WHOLE collection for every page load.
listingSchema.index({ section: 1, state: 1, createdAt: -1 })

const Listing = mongoose.model("Listing", listingSchema)

export default Listing
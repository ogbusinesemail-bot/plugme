import mongoose from "mongoose"
import { PROFILE_KINDS } from "../data/options.js"

// A "user" is a CREATOR: someone who posts. Visitors have no account at all.
// Login is by PHONE NUMBER with a one-time code - there is no password to remember or steal.
const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 60 },

        // unique: no two creators share a phone. Stored in international form: 2348012345678.
        phone: { type: String, required: true, unique: true },

        // The creator's chosen username (display name). unique: no two users share it.
        username: { type: String, required: true, unique: true, trim: true, maxlength: 40 },

        // The creator's state (the listing filters use this one field)
        state: { type: String, required: true },

        // Professions the creator lists (e.g. "Teacher", "Designer").
        // They are plain strings; the search matches against them.
        professions: { type: [String], default: [] },

        // A Cloudinary link, or "" for no profile picture
        avatar: { type: String, default: "" },

        // A short free text about the creator, up to 160 characters
        bio: { type: String, default: "", maxlength: 160 },

        // EXTRA WhatsApp numbers the creator verified after signup. The signup phone is
        // always the first number and is never stored here. Only VERIFIED numbers can enter.
        numbers: { type: [String], default: [] },

        // Category profiles shown on the profile page: "individual" (just name + your photo)
        // or "business" (name, photo, opening hours, short description).
        // Each entry is ONE card in the horizontal row.
        profiles: {
            type: [
                {
                    kind: { type: String, enum: PROFILE_KINDS, required: true },
                    name: { type: String, required: true, trim: true, maxlength: 60 },
                    image: { type: String, default: "" }, // Cloudinary link or ""
                    openTime: { type: String, default: "" }, // "09:00" - business only
                    closeTime: { type: String, default: "" }, // "18:00" - business only
                    days: { type: String, default: "" }, // e.g. "Mon - Sat" - business only
                    about: { type: String, default: "", maxlength: 200 }, // short business description
                },
            ],
            default: [],
        },
    },
    { timestamps: true }
)

const User = mongoose.model("User", userSchema)

export default User
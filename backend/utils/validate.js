// True only for a real, non-empty STRING. Without this, someone could send an object like
// {"$gt": ""} instead of text and change what the database query does (NoSQL injection).
export const isFilled = (value) => typeof value === "string" && value.trim() !== ""

// Accepts 08012345678, 2348012345678 or +2348012345678 (spaces and dashes are ignored)
// and ALWAYS returns the international form 2348012345678, or null if it isn't valid.
export const normalizePhone = (phone) => {
    if (typeof phone !== "string") return null
    const digits = phone.replace(/[\s-]/g, "")
    const match = digits.match(/^(?:\+?234|0)([789]\d{9})$/)
    return match ? "234" + match[1] : null
}

// NEW: turns a number or numeric text into a WHOLE number between min and max, or returns null.
// Used for every amount of money, so "abc", 12.5 or -5 never get through.
export const parseMoney = (value, min, max) => {
    if (typeof value !== "number" && typeof value !== "string") return null
    if (value === "") return null
    const n = Number(value)
    return Number.isInteger(n) && n >= min && n <= max ? n : null
}

// NEW: images must come from OUR Cloudinary account (uploaded through /api/upload).
// Otherwise someone could save a link to any outside website as a photo.
export const isValidImageUrl = (url) =>
    typeof url === "string" &&
    url.length <= 500 &&
    url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`)

// NEW: a 24-hour clock time like "09:00" or "21:30" (used for a business profile's hours).
// Returns the text if it is valid, or null if it isn't.
export const isValidTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
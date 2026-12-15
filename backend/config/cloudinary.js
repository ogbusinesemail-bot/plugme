import { v2 as cloudinary } from "cloudinary"

// Tells the SDK which Cloudinary account to use. The values come from .env,
// which server.js loads before this file runs.
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
})

export default cloudinary
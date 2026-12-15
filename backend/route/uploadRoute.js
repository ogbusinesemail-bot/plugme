import express from "express"
import protect from "../middleware/auth.js"
import upload from "../middleware/upload.js"
import { uploadLimiter } from "../middleware/rateLimit.js"
import { uploadImage } from "../controller/uploadController.js"

const router = express.Router()

// Order matters:
//  1. protect        -> must be a logged-in creator (this also sets req.user)
//  2. uploadLimiter  -> counts per creator, so it must come AFTER protect
//  3. multer wrapper -> reads the file; we catch its errors and reply with a clean message
//  4. uploadImage    -> sends it to Cloudinary
router.post(
    "/",
    protect,
    uploadLimiter,
    (req, res, next) => {
        // "image" must match the name the frontend uses: data.append("image", file)
        upload.single("image")(req, res, (err) => {
            if (err) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({ message: "Image must be 5MB or less" })
                }
                return res.status(400).json({ message: err.message })
            }
            next()
        })
    },
    uploadImage
)

export default router
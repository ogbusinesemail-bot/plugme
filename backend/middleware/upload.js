import multer from "multer"

// memoryStorage keeps the file in RAM for a moment so we can hand it straight to Cloudinary.
// Nothing is written to our server's disk.
const storage = multer.memoryStorage()

// Runs for each file BEFORE it is accepted. Only common image types pass.
const fileFilter = (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"]

    if (allowed.includes(file.mimetype)) {
        cb(null, true)    // accept
    } else {
        cb(new Error("Only JPG, PNG or WEBP images are allowed"))   // reject
    }
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 },   // 5 MB per image, so nobody can flood the server
})

export default upload
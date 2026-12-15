import cloudinary from "../config/cloudinary.js"

// upload_stream receives a file that is in memory (a Buffer). It uses a callback,
// so we wrap it in a Promise to be able to use async/await.
const uploadToCloudinary = (buffer) =>
    new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "plugme",            // keeps our images in one folder on Cloudinary
                resource_type: "image",      // Cloudinary itself refuses anything that isn't a real image
                // Shrink anything wider than 1200px and compress it: faster pages, less storage
                transformation: [{ width: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
            },
            (error, result) => {
                if (error) reject(error)
                else resolve(result)
            }
        )

        // Push the file's bytes into the stream and close it
        stream.end(buffer)
    })

const uploadImage = async (req, res) => {
    try {
        // multer puts the file on req.file. If it's missing, nothing was sent.
        if (!req.file) {
            return res.status(400).json({ message: "No image selected" })
        }

        const result = await uploadToCloudinary(req.file.buffer)

        // secure_url is the https link to the stored image
        return res.status(200).json({ url: result.secure_url })
    } catch (err) {
        return res.status(500).json({ message: "Image upload failed" })
    }
}

export { uploadImage }
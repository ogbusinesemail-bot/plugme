// Must come first: loads .env before anything else reads it
import "dotenv/config"

import express from "express"
import cors from "cors"
import helmet from "helmet"
import connectDB from "./config/db.js"
import userRoute from "./route/userRoute.js"
import metaRoute from "./route/metaRoute.js"
import listingRoute from "./route/listingRoute.js"
import requestRoute from "./route/requestRoute.js"
import uploadRoute from "./route/uploadRoute.js"
import { apiLimiter } from "./middleware/rateLimit.js"
import { notFound, errorHandler } from "./middleware/errorHandler.js"

// Fail fast: stop at startup if a required setting is missing
const missing = ["MONGODB_URI", "JWT_SECRET"].filter((key) => !process.env[key])
if (missing.length > 0) {
    console.log(`Missing in .env: ${missing.join(", ")}`)
    process.exit(1)
}

const app = express()

// Behind a hosting proxy, read the real user IP (the rate limiter needs it). Production only.
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1)
}

// helmet adds protective HTTP headers
app.use(helmet())

// CORS: only our frontend's address may call this API from a browser
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim())
app.use(cors({ origin: allowedOrigins }))

// JSON bodies over 10 KB are rejected
app.use(express.json({ limit: "10kb" }))

// In Express 5, req.body is undefined when a request has no body. Give it an empty object.
app.use((req, res, next) => {
    req.body = req.body || {}
    next()
})

connectDB()

// One general limit on every /api request (many students share one campus Wi-Fi IP)
app.use("/api", apiLimiter)

app.use("/api/user", userRoute) // login, profile, numbers, category profiles
app.use("/api/meta", metaRoute) // the list of states and the 7 tabs
app.use("/api/listings", listingRoute) // browsing and creating listings
app.use("/api/requests", requestRoute) // user requests per section
app.use("/api/upload", uploadRoute) // images to Cloudinary

app.get("/", (req, res) => res.send("PlugMe API is running"))

// These two MUST come last
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`)
})
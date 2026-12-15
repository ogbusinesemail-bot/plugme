import express from "express"
import {
    sendCode,
    verifyCode,
    getMe,
    updateMe,
    createProfile,
    updateProfile,
    deleteProfile,
} from "../controller/AuthController.js"
import protect from "../middleware/auth.js"
import { codeLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

// ---- Public: the two steps of phone login ----
// sendCode creates/uses a one-time code; verifyCode checks it and returns the token.
// The codeLimiter runs FIRST: over 5 codes per phone per 15 minutes, the controller never runs.
router.post("/send-code", codeLimiter, sendCode) // POST /api/user/send-code
router.post("/verify", verifyCode) // POST /api/user/verify

// ---- Everything below needs a login (protect sets req.user) ----
router.get("/me", protect, getMe) // GET /api/user/me
router.put("/me", protect, updateMe) // PUT /api/user/me (details + avatar + bio)

// Verifying an EXTRA WhatsApp number: send its code (to that number), then verify it.
// Both go through protect, because only a logged-in creator may add numbers.
router.post("/numbers/send-code", protect, codeLimiter, sendCode) // same controller, purpose "number"
router.post("/numbers/verify", protect, verifyCode)

// Category profiles (individual / business cards on the profile page)
router.post("/profiles", protect, createProfile) // POST /api/user/profiles
router.put("/profiles/:id", protect, updateProfile) // PUT /api/user/profiles/<id>
router.delete("/profiles/:id", protect, deleteProfile) // DELETE /api/user/profiles/<id>

export default router
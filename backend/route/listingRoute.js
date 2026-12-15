import express from "express"
import {
    getListings,
    getMyListings,
    getSellerListings,
    getSellerContact,
    createListing,
} from "../controller/listingController.js"
import protect from "../middleware/auth.js"
import { postLimiter, contactLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

// IMPORTANT: "/mine" and "/seller" are written BEFORE "/:id".
// Express reads paths top to bottom; if "/:id" came first, "mine" would be read
// as an id and never reach its real route.
router.get("/mine", protect, getMyListings) // GET /api/listings/mine
router.get("/seller/:id", getSellerListings) // GET /api/listings/seller/<sellerId>

// The seller's verified WhatsApp numbers. contactLimiter = 60 per 15 min per IP,
// so nobody can harvest numbers in bulk.
router.get("/seller/:id/contact", contactLimiter, getSellerContact)

router.get("/", getListings) // GET /api/listings?section=food&state=Lagos (public)
router.post("/", protect, postLimiter, createListing) // POST /api/listings (login required)

export default router
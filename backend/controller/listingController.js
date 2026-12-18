import Listing from "../models/Listing.js"
import User from "../models/User.js"
import { SECTIONS, SECTION_KEYS } from "../data/options.js"
import { isValidState } from "../data/states.js"
import { isFilled, parseMoney, isValidImageUrl } from "../utils/validate.js"

// GET /api/listings?section=food&state=Lagos
// Public. Returns listings GROUPED BY SELLER, because the home page shows one card per seller:
// their photo, their name, their first items, and "view all" if they have more.
const getListings = async (req, res) => {
    try {
        const { section, state, q } = req.query

        const query = {}
        // With a search term, the tab filter is optional; otherwise a tab is required.
        if (q && q.trim()) {
            const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
            query.$or = [{ title: rx }, { description: rx }, { category: rx }]
            if (SECTION_KEYS.includes(section)) query.section = section
        } else {
            // The section must be one of the 7 tabs. A bad value is rejected with a clean message.
            if (!SECTION_KEYS.includes(section)) {
                return res.status(400).json({ message: "Unknown section" })
            }
            query.section = section
        }
        // The state filter is optional: no valid state in the link -> listings from everywhere.
        if (isValidState(state)) query.state = state

        // Newest first. The seller is "populated": MongoDB swaps the seller id for the
        // seller's name and photo, so the frontend doesn't need a second request.
        // For search (q), filter in JS so we can match the seller's username and professions too.
        let listings = await Listing.find(query)
            .sort({ createdAt: -1 })
            .limit(200)
            .populate("seller", "name avatar username professions")

        if (q && q.trim()) {
            const term = q.trim().toLowerCase()
            const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
            const matched = listings.filter((l) => {
                if (!l.seller) return false
                const sellerText = [l.seller.username, ...(l.seller.professions || [])].join(" ").toLowerCase()
                return [l.title, l.description, l.category, seller.username, ...(l.seller.professions || [])].join(" ").toLowerCase().includes(term) || sellerText.includes(term)
            })
            listings = matched
        }

        // Group into one card per seller. A Map keeps insertion order, so sellers appear
        // by the order of their newest item.
        const groups = new Map()
        for (const l of listings) {
            if (!l.seller) continue // a deleted seller's listings are skipped
            const id = String(l.seller._id)
            if (!groups.has(id)) {
                groups.set(id, { seller: { id, name: l.seller.name, avatar: l.seller.avatar }, items: [] })
            }
            groups.get(id).items.push(l)
        }

        return res.status(200).json({ groups: [...groups.values()] })
    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: "Could not load listings" })
    }
}

// GET /api/listings/mine - a logged-in creator's OWN listings (used by "view all" of their own card)
const getMyListings = async (req, res) => {
    try {
        const listings = await Listing.find({ seller: req.user._id }).sort({ createdAt: -1 })
        return res.status(200).json({ listings })
    } catch (err) {
        return res.status(500).json({ message: "Could not load your listings" })
    }
}

// GET /api/listings/seller/:id - ONE seller's everything (the "view all" page)
const getSellerListings = async (req, res) => {
    try {
        const { section } = req.query

        const query = { seller: req.params.id }
        // Optional tab filter: ?section=food shows only food listings
        if (SECTION_KEYS.includes(section)) query.section = section

        // populate swaps the seller id for the seller's name and photo,
        // so the "view all" page can show the seller's header without another request
        const listings = await Listing.find(query)
            .sort({ createdAt: -1 })
            .limit(200)
            .populate("seller", "name avatar")
        return res.status(200).json({ listings })
    } catch (err) {
        return res.status(500).json({ message: "Could not load listings" })
    }
}

// GET /api/listings/seller/:id/contact - the seller's verified numbers.
// Anyone can call this (no login): it's how a buyer reaches a seller on WhatsApp.
// The contactLimiter (in the route) stops bulk number-collecting.
const getSellerContact = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("name phone numbers")
        if (!user) return res.status(404).json({ message: "Seller not found" })

        // Only the name and the numbers - never anything else from the account
        return res.status(200).json({ name: user.name, phone: user.phone, numbers: user.numbers })
    } catch (err) {
        return res.status(500).json({ message: "Could not load contact" })
    }
}

// POST /api/listings - protected. Creates one listing.
const createListing = async (req, res) => {
    try {
        const { section, category, title, description, price, images, state } = req.body

        // Every check below answers one question: is this value clean and allowed?
        if (!SECTION_KEYS.includes(section)) return res.status(400).json({ message: "Choose a section" })

        // The category must be one the chosen tab actually has (from data/options.js)
        const allowed = SECTIONS[section].categories
        if (!allowed.includes(category)) return res.status(400).json({ message: "Choose a category" })

        if (!isFilled(title) || title.trim().length > 80) {
            return res.status(400).json({ message: "Title is required (80 characters max)" })
        }

        if (description !== undefined && (typeof description !== "string" || description.length > 500)) {
            return res.status(400).json({ message: "Description must be 500 characters or less" })
        }

        // Empty price = "contact for price"; anything else must be a clean whole number
        let cleanPrice = null
        if (isFilled(price)) {
            cleanPrice = parseMoney(price, 0, 100000000)
            if (cleanPrice === null) return res.status(400).json({ message: "Price must be a whole number" })
        }

        // Up to 5 images, each one must be from OUR Cloudinary
        if (!Array.isArray(images) || images.length < 1 || images.length > 5) {
            return res.status(400).json({ message: "Add 1 to 5 images" })
        }
        if (!images.every((u) => isValidImageUrl(u))) {
            return res.status(400).json({ message: "Invalid image. Please upload your photos again." })
        }

        // The listing shows in the seller's state UNLESS they type another valid one
        const cleanState = isValidState(state) ? state : req.user.state

        // Cap of 30 listings per creator keeps the free app from being flooded
        const count = await Listing.countDocuments({ seller: req.user._id })
        if (count >= 30) return res.status(400).json({ message: "You already have 30 live listings" })

        const listing = await Listing.create({
            seller: req.user._id,
            section,
            category,
            title: title.trim(),
            description: typeof description === "string" ? description.trim() : "",
            price: cleanPrice,
            images,
            state: cleanState,
        })

        return res.status(201).json({ listing })
    } catch (err) {
        if (err.name === "ValidationError") {
            return res.status(400).json({ message: err.message })
        }
        return res.status(500).json({ message: "Could not create the listing" })
    }
}

export { getListings, getMyListings, getSellerListings, getSellerContact, createListing }
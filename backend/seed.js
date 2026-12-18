import "dotenv/config"
// Seed the database with sample PlugMe data.
//
// Run from the backend folder:  node seed.js
// It creates 3 users (one per state) and for each of those states,
// up to 10 listings in every category (10 per category here).
// All sample listings use the card image the user sent as design inspiration.
import mongoose from "mongoose"
import User from "./models/User.js"
import Listing from "./models/Listing.js"
import { SECTIONS, SECTION_KEYS } from "./data/options.js"

// The three states the sample data uses
const SAMPLE_STATES = ["Lagos", "Abuja", "Enugu"]

// A price for a listing (in naira). 0 means free.
const PRICES = [0, 15000, 45000, 90000, 250000]

// The image the user sent as design inspiration (used for every sample listing).
const IMAGE_URL = "https://curated-images.b-cdn.net/objects/ba5720a6d8aacee06100a8529e3c9baf98345b9b5a6cb5661cddd5feeba8fb7a/eccdbd3a78c51393cfdeabcaaba56fcbeb0c7c65215521739a8ffc231519f7e3/retina-v1/card-image-1600.webp?token=xohAG97qbpoltIyqdl69sbb6Ey0T5owlvEwfpOhAFJU&expires=2112350589"
const imageUrl = () => IMAGE_URL

const connect = async () => {
    if (!process.env.MONGODB_URI) {
        console.log("Set MONGODB_URI in .env first")
        process.exit(1)
    }
    await mongoose.connect(process.env.MONGODB_URI)
    console.log("Connected to the database")
}

// Create the 3 users (one per state) if they do not exist yet
const ensureUsers = async () => {
    const users = {}
    for (let i = 0; i < SAMPLE_STATES.length; i++) {
        const state = SAMPLE_STATES[i]
        let user = await User.findOne({ state })
        if (!user) {
            user = await User.create({
                name: `Demo user in ${state}`,
                phone: `23480123456${String(i + 1).padStart(2, "0")}`,
                state,
                username: `demo${i + 1}`,
                professions: ["Student"],
            })
        }
        users[state] = user
    }
    return users
}

const main = async () => {
    await connect()

    // Clean old listings for the sample states (idempotent re-runs)
    await Listing.deleteMany({ state: { $in: SAMPLE_STATES } })

    const users = await ensureUsers()

    let count = 0
    for (const state of SAMPLE_STATES) {
        for (const sectionKey of SECTION_KEYS) {
            for (const category of SECTIONS[sectionKey].categories) {
                // 10 listings per category (the cap is 10)
                for (let i = 1; i <= 10; i++) {
                    const seller = users[state]
                    await Listing.create({
                        seller: seller._id,
                        section: sectionKey,
                        category,
                        title: `${category} #${i}`,
                        description: `Sample listing for ${state} - ${category}`,
                        price: PRICES[(i + state.length) % PRICES.length],
                        images: [imageUrl()],
                        state,
                    })
                    count++
                }
            }
        }
    }

    console.log(`Seed done: ${count} listings created for ${SAMPLE_STATES.join(", ")}`)
    await mongoose.disconnect()
}

main().catch((err) => {
    console.error(err)
    process.exit(1)
})

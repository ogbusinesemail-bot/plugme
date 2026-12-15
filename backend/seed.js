// Seed the database with sample PlugMe data.
//
// Run from the backend folder:  node seed.js
// It creates 3 users (one per state) and for each of those states,
// up to 10 listings in every category (10 per category here).
// Images are placeholder URLs from picsum.photos; swap the URL template
// for real Google image URLs if you have them.
import mongoose from "mongoose"
import User from "./models/User.js"
import Listing from "./models/Listing.js"
import { SECTIONS, SECTION_KEYS } from "./data/options.js"

// The three states the sample data uses
const SAMPLE_STATES = ["Lagos", "Abuja", "Enugu"]

// A price for a listing (in naira). 0 means free.
const PRICES = [0, 15000, 45000, 90000, 250000]

// The image URL template. picsum.photos serves a stable random image per seed.
const imageUrl = (seed) => `https://picsum.photos/seed/plugme-${seed}/600/400`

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
                department: "Computer Science",
                level: "400",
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
                        images: [imageUrl(`${state}-${sectionKey}-${category}-${i}`)],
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

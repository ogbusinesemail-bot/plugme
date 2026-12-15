import { states } from "../data/states.js"
import { SECTIONS, LEVELS } from "../data/options.js"

// Public. The frontend calls this once to fill the state popup, build the 7 tabs,
// and fill the level dropdown in the sign-up form.
const getMeta = (req, res) => {
    // This changes rarely, so the browser may keep it for an hour (3600 seconds)
    res.set("Cache-Control", "public, max-age=3600")
    return res.status(200).json({ states, sections: SECTIONS, levels: LEVELS })
}

export { getMeta }
import Request from "../models/Request.js"
import { SECTION_KEYS } from "../data/options.js"

export const getRequests = async (req, res) => {
  try {
    const { section, state } = req.query
    if (!SECTION_KEYS.includes(section)) return res.status(400).json({ message: "Unknown section" })
    const q = { section }
    if (state) q.state = state
    const items = await Request.find(q).sort({ createdAt: -1 }).limit(100).populate("requester", "name avatar")
    res.json({ requests: items })
  } catch (e) { res.status(500).json({ message: "Could not load requests" }) }
}

export const createRequest = async (req, res) => {
  try {
    const { section, category, text, images, state } = req.body
    if (!SECTION_KEYS.includes(section)) return res.status(400).json({ message: "Choose a section" })
    if (!text || !text.trim()) return res.status(400).json({ message: "Text required" })
    const r = await Request.create({
      section, category: category || "", text: text.trim(),
      images: (images || []).slice(0, 3), state: state || "",
      requester: req.user._id,
    })
    res.status(201).json({ request: r })
  } catch (e) { res.status(500).json({ message: "Could not create request" }) }
}
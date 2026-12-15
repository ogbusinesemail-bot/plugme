import jwt from "jsonwebtoken"
import User from "../models/User.js"

// Runs BEFORE controllers on protected routes. Only logged-in creators get past it.
const protect = async (req, res, next) => {
    // The frontend sends:  Authorization: Bearer <token>
    const token = req.headers.authorization?.split(" ")[1]
    if (!token) return res.status(401).json({ message: "No token, please login" })

    // 1. Check the token's signature and expiry
    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return res.status(401).json({ message: "Invalid or expired token" })
    }

    // 2. Load the user. A token only says "this was a user once". Loading the user means a
    // deleted account stops working at once.
    try {
        const user = await User.findById(decoded.id)
        if (!user) return res.status(401).json({ message: "Account no longer exists" })

        req.user = user       // controllers can now use req.user.id, req.user.state ...
        next()
    } catch (err) {
        return res.status(500).json({ message: "Authentication failed" })
    }
}

// Like protect, but it NEVER blocks. For public pages that show a little more to a logged-in
// creator: anyone can open a live post, but only its creator can open their own hidden one.
// A missing or bad token simply means "treat as a visitor".
export const optionalAuth = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1]
    if (!token) return next()

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(decoded.id)
        if (user) req.user = user
    } catch (err) {
        // ignore: continue as a visitor
    }
    next()
}

export default protect
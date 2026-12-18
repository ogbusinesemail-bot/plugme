import jwt from "jsonwebtoken"
import nodeCrypto from "node:crypto"
import User from "../models/User.js"
import Otp from "../models/Otp.js"
import { isFilled, normalizePhone, isValidImageUrl, isValidTime } from "../utils/validate.js"
import { isValidState } from "../data/states.js"
import { PROFILE_KINDS } from "../data/options.js"
import { sendSmsCode } from "../utils/sms.js"

// Token containing the creator's id, signed with JWT_SECRET so nobody can fake one.
// Expires in 7 days, so a phone is only logged out after a week of use.
const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" })

// The user object we send back to the frontend.
const safeUser = (user) => ({
    id: user._id,
    name: user.name,
    phone: user.phone,
    username: user.username,
    state: user.state,
    avatar: user.avatar,
    bio: user.bio,
    professions: user.professions,
    numbers: user.numbers,
    profiles: user.profiles,
})

// A random 6-digit code like "042917". nodeCrypto.randomInt is a proper random number
// generator - Math.random() could be predicted, which would let attackers guess codes.
const makeCode = () => String(nodeCrypto.randomInt(100000, 1000000))

// ---------- STEP 1: SEND A CODE ----------
// POST /api/user/send-code   { phone, purpose, ...signup fields }
// Works for signup, login AND verifying an extra WhatsApp number. One endpoint, three jobs:
// the "purpose" field says which.
const sendCode = async (req, res) => {
    try {
        const { phone, purpose } = req.body

        // The phone must be a real Nigerian number; normalizePhone turns 0801... into 234801...
        const cleanPhone = normalizePhone(phone)
        if (!cleanPhone) {
            return res.status(400).json({ message: "Enter a valid Nigerian number, e.g. 08012345678" })
        }

        // ---- purpose: "signup" - check the profile fields NOW, so the user fixes mistakes
        // before waiting for a code. The clean values wait in the Otp document.
        let data = null
        if (purpose === "signup") {
            const check = parseProfile(req.body, true)
            if (check.error) return res.status(400).json({ message: check.error })
            data = check.data
        }

        // ---- purpose: "login" - the phone must already have an account
        if (purpose === "login") {
            const exist = await User.findOne({ phone: cleanPhone })
            if (!exist) {
                return res.status(400).json({ message: "No account with this number. Please sign up first." })
            }
        }

        // ---- purpose: "number" - only a LOGGED-IN creator can verify an extra number,
        // and the number must not already be one of theirs
        if (purpose === "number") {
            if (!req.user) return res.status(401).json({ message: "Please login first" })
            if (cleanPhone === req.user.phone || req.user.numbers.includes(cleanPhone)) {
                return res.status(400).json({ message: "This number is already on your profile" })
            }
        }

        // Delete any older code for this phone + purpose: only one code lives at a time,
        // so an old SMS can never be used after a new one was sent.
        await Otp.deleteMany({ phone: cleanPhone, purpose })

        const code = makeCode()
        await Otp.create({
            phone: cleanPhone,
            code,
            purpose,
            data, // signup profile waits here
            targetPhone: purpose === "number" ? cleanPhone : "",
            // The moment this code stops working: 10 minutes from now
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        })

        // The code goes to the server console; outside production it also comes back in the
        // reply so the project can be demonstrated without an SMS provider.
        const devCode = await sendSmsCode(cleanPhone, code)

        return res.status(200).json({ message: "Code sent", devCode: devCode || undefined })
    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: "Could not send the code" })
    }
}

// ---------- STEP 2: VERIFY THE CODE ----------
// POST /api/user/verify   { phone, code }
const verifyCode = async (req, res) => {
    try {
        const cleanPhone = normalizePhone(req.body.phone)
        const code = typeof req.body.code === "string" ? req.body.code.trim() : ""

        if (!cleanPhone || !/^\d{6}$/.test(code)) {
            return res.status(400).json({ message: "Enter the 6-digit code from your phone" })
        }

        // Find the LATEST unused code for this phone and purpose
        const otp = await Otp.findOne({ phone: cleanPhone }).sort({ createdAt: -1 })

        if (!otp) return res.status(400).json({ message: "No code was sent to this number. Request a new one." })
        if (otp.expiresAt < new Date()) {
            await otp.deleteOne()
            return res.status(400).json({ message: "This code has expired. Request a new one." })
        }

        // Count wrong tries. 5 wrong tries kills the code (stops guessing 000000..999999).
        otp.tries += 1
        if (otp.tries > 5) {
            await otp.deleteOne()
            return res.status(400).json({ message: "Too many wrong tries. Request a new code." })
        }

        if (otp.code !== code) {
            await otp.save() // save the +1 try
            return res.status(400).json({ message: "Wrong code, try again" })
        }

        // The code is correct - delete it so it can never be reused
        await otp.deleteOne()

        // ---- signup: create the account now that the phone is proven
        if (otp.purpose === "signup") {
            const exist = await User.findOne({ phone: cleanPhone })
            if (exist) return res.status(400).json({ message: "An account already exists with this number" })

            const user = await User.create({ ...otp.data, phone: cleanPhone })
            return res.status(201).json({ token: generateToken(user._id), user: safeUser(user) })
        }

        // ---- login: the account must exist (sendCode already checked, but people change)
        if (otp.purpose === "login") {
            const user = await User.findOne({ phone: cleanPhone })
            if (!user) return res.status(400).json({ message: "No account with this number. Please sign up first." })
            return res.status(200).json({ token: generateToken(user._id), user: safeUser(user) })
        }

        // ---- number: add the verified number to the logged-in creator's list
        if (otp.purpose === "number") {
            if (!req.user) return res.status(401).json({ message: "Please login first" })

            // Double-check it isn't already there (another device could have added it meanwhile)
            if (req.user.numbers.includes(otp.targetPhone) || req.user.phone === otp.targetPhone) {
                return res.status(400).json({ message: "This number is already on your profile" })
            }

            req.user.numbers.push(otp.targetPhone)
            await req.user.save()
            return res.status(200).json({ message: "Number verified", user: safeUser(req.user) })
        }

        return res.status(400).json({ message: "Unknown code type" })
    } catch (err) {
        return res.status(500).json({ message: "Could not verify the code" })
    }
}

// Checks the profile fields and returns either { error } or { data } (clean values we can save).
// Used by BOTH sendCode (isCreate = true: everything required) and updateMe (only what was sent).
// Because we copy fields into `data` one by one, nobody can sneak in extra fields
// (that attack is called mass assignment).
const parseProfile = (body, isCreate) => {
    const data = {}
    const has = (key) => body[key] !== undefined

    if (isCreate || has("name")) {
        if (!isFilled(body.name) || body.name.trim().length > 60) {
            return { error: "Name is required (60 characters max)" }
        }
        data.name = body.name.trim()
    }

    if (isCreate || has("state")) {
        if (!isValidState(body.state)) {
            return { error: "Please choose your state from the list" }
        }
        data.state = body.state
    }

    if (isCreate || has("username")) {
        if (!isFilled(body.username) || body.username.trim().length < 2 || body.username.trim().length > 40) {
            return { error: "Username is required (2 to 40 characters)" }
        }
        data.username = body.username.trim()
    }

    // Professions: optional strings, e.g. ["Teacher", "Designer"].
    // Each must be a short string; the profile search matches these.
    if (isCreate || has("professions")) {
        const list = Array.isArray(body.professions) ? body.professions : []
        if (list.length > 0 && list.some((p) => typeof p !== "string" || p.trim().length === 0)) {
            return { error: "Professions must be non-empty strings" }
        }
        data.professions = list.map((p) => p.trim()).filter(Boolean)
    }

    // "" removes the picture. Otherwise it must be an image uploaded to OUR Cloudinary.
    if (has("avatar")) {
        if (body.avatar !== "" && !isValidImageUrl(body.avatar)) {
            return { error: "Invalid profile picture. Please upload it again." }
        }
        data.avatar = body.avatar
    }

    // Bio is optional and free text (updateMe only)
    if (has("bio")) {
        if (typeof body.bio !== "string" || body.bio.length > 160) {
            return { error: "Bio must be 160 characters or less" }
        }
        data.bio = body.bio
    }

    return { data }
}

// ---------------- GET MY PROFILE ----------------
// "protect" already loaded the user into req.user, so no extra database query is needed.
const getMe = (req, res) => {
    return res.status(200).json(safeUser(req.user))
}

// ---------------- UPDATE MY PROFILE ----------------
// Also how the profile picture gets saved: the frontend uploads the image first (/api/upload),
// then sends the link here as "avatar". The phone number can't be changed here - it IS the account.
const updateMe = async (req, res) => {
    try {
        const { error, data } = parseProfile(req.body, false)
        if (error) return res.status(400).json({ message: error })

        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "Nothing to update" })
        }

        Object.assign(req.user, data)
        await req.user.save()

        return res.status(200).json(safeUser(req.user))
    } catch (err) {
        if (err.name === "ValidationError") {
            return res.status(400).json({ message: err.message })
        }
        return res.status(500).json({ message: "Could not update profile" })
    }
}

// ---------------- CATEGORY PROFILES ----------------
// POST /api/user/profiles - create an "individual" or "business" card on the profile page.
// Individual: just a name (defaults to yours) and your photo.
// Business: a separate name and photo, plus open/close time, days and a short description.
const createProfile = async (req, res) => {
    try {
        const { kind, name, image, openTime, closeTime, days, about } = req.body

        if (!PROFILE_KINDS.includes(kind)) {
            return res.status(400).json({ message: "Choose individual or business" })
        }

        // Max 5 cards keeps the profile page tidy and the database small
        if (req.user.profiles.length >= 5) {
            return res.status(400).json({ message: "You can have up to 5 category profiles" })
        }

        const cleanName = isFilled(name) ? name.trim().slice(0, 60) : req.user.name
        if (!cleanName) return res.status(400).json({ message: "Name is required" })

        const cleanImage = image === "" || image === undefined ? req.user.avatar : image
        if (cleanImage && !isValidImageUrl(cleanImage)) {
            return res.status(400).json({ message: "Invalid image. Please upload it again." })
        }

        const profile = {
            kind,
            name: cleanName,
            image: cleanImage || "",
            openTime: "",
            closeTime: "",
            days: "",
            about: "",
        }

        // Business cards carry the opening hours
        if (kind === "business") {
            if (!isValidTime(openTime) || !isValidTime(closeTime)) {
                return res.status(400).json({ message: "Business needs open and close times, e.g. 09:00 and 18:00" })
            }
            if (openTime >= closeTime) {
                return res.status(400).json({ message: "Close time must be after open time" })
            }
            profile.openTime = openTime
            profile.closeTime = closeTime
            profile.days = typeof days === "string" ? days.trim().slice(0, 30) : ""
            profile.about = typeof about === "string" ? about.trim().slice(0, 200) : ""
        }

        req.user.profiles.push(profile)
        await req.user.save()

        return res.status(201).json(safeUser(req.user))
    } catch (err) {
        return res.status(500).json({ message: "Could not create the profile" })
    }
}

// PUT /api/user/profiles/:id - edit one card (name, image, hours...)
const updateProfile = async (req, res) => {
    try {
        const profile = req.user.profiles.id(req.params.id)
        if (!profile) return res.status(404).json({ message: "Profile not found" })

        const { name, image, openTime, closeTime, days, about } = req.body

        if (name !== undefined) {
            if (!isFilled(name) || name.trim().length > 60) {
                return res.status(400).json({ message: "Name must be 60 characters or less" })
            }
            profile.name = name.trim()
        }

        if (image !== undefined) {
            if (image !== "" && !isValidImageUrl(image)) {
                return res.status(400).json({ message: "Invalid image. Please upload it again." })
            }
            profile.image = image
        }

        // Hours only exist on business cards
        if (profile.kind === "business") {
            if (openTime !== undefined) {
                if (!isValidTime(openTime)) return res.status(400).json({ message: "Invalid open time" })
                if (openTime >= (closeTime || profile.closeTime)) {
                    return res.status(400).json({ message: "Close time must be after open time" })
                }
                profile.openTime = openTime
            }
            if (closeTime !== undefined) {
                if (!isValidTime(closeTime)) return res.status(400).json({ message: "Invalid close time" })
                if ((openTime || profile.openTime) >= closeTime) {
                    return res.status(400).json({ message: "Close time must be after open time" })
                }
                profile.closeTime = closeTime
            }
            if (days !== undefined) profile.days = String(days).trim().slice(0, 30)
            if (about !== undefined) profile.about = String(about).trim().slice(0, 200)
        }

        await req.user.save()
        return res.status(200).json(safeUser(req.user))
    } catch (err) {
        return res.status(500).json({ message: "Could not update the profile" })
    }
}

// DELETE /api/user/profiles/:id - remove a card
const deleteProfile = async (req, res) => {
    // Array.prototype.filter builds a NEW list without the one being deleted
    const before = req.user.profiles.length
    req.user.profiles = req.user.profiles.filter((p) => p.id !== req.params.id)

    if (req.user.profiles.length === before) {
        return res.status(404).json({ message: "Profile not found" })
    }

    await req.user.save()
    return res.status(200).json(safeUser(req.user))
}

export { sendCode, verifyCode, getMe, updateMe, createProfile, updateProfile, deleteProfile }
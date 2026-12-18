import rateLimit, { ipKeyGenerator } from "express-rate-limit"

// Counts requests in a time window. Over the limit, the user gets 429 "Too Many Requests".
const makeLimiter = ({ minutes, limit, message, ...extra }) =>
    rateLimit({
        windowMs: minutes * 60 * 1000,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message },    // same { message } shape the frontend reads for every error
        ...extra,
    })

// 10 FAILED logins per 15 minutes per IP. Correct logins don't count, so real users aren't punished.
export const loginLimiter = makeLimiter({
    minutes: 15,
    limit: 10,
    message: "Too many failed login attempts. Try again in 15 minutes.",
    skipSuccessfulRequests: true,
})

// 20 new accounts per hour per IP. Slows down fake-account spam.
export const registerLimiter = makeLimiter({
    minutes: 60,
    limit: 20,
    message: "Too many accounts created from this network. Try again later.",
})

// NEW: 40 image uploads per hour PER CREATOR (a post can have 5 images, a profile picture is 1).
// It counts by user id, not IP, so it must run after "protect".
export const uploadLimiter = makeLimiter({
    minutes: 60,
    limit: 40,
    message: "Upload limit reached. Try again in an hour.",
    keyGenerator: (req) => req.user.id,
})

// NEW: 30 new posts per hour per creator. Posting is free, so this stops spam.
export const postLimiter = makeLimiter({
    minutes: 60,
    limit: 30,
    message: "You're posting too fast. Try again in a bit.",
    keyGenerator: (req) => req.user.id,
})

// NEW: reveals of a creator's WhatsApp number. Anyone can use it (no login), so we limit by IP:
// 60 reveals per 15 minutes is plenty for a real person, but makes bulk number-collecting slow.
export const contactLimiter = makeLimiter({
    minutes: 15,
    limit: 60,
    message: "Too many contact requests. Please slow down.",
})

// NEW: 5 verification codes per 15 minutes PER PHONE NUMBER (not per IP, so one campus Wi-Fi
// with many students is not punished). It counts by req.body.phone, and runs on the routes
// that send codes. This is the main shield against SMS-bombing and code guessing.
export const codeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many codes requested. Wait 15 minutes and try again." },
    keyGenerator: (req) => String(req.body.phone || ipKeyGenerator(req)),
})

// General cap on every API request. Deliberately high: many students share one campus Wi-Fi IP.
export const apiLimiter = makeLimiter({
    minutes: 15,
    limit: 1000,
    message: "Too many requests. Please slow down.",
})
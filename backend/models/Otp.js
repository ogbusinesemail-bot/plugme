import mongoose from "mongoose"

// A one-time code (OTP) that was sent to a phone number.
// Signup and login share this model - the "purpose" field says which one it is for.
// A code lives for 10 minutes and can only be used 5 times.
const otpSchema = new mongoose.Schema({
    // International form: 2348012345678
    phone: { type: String, required: true },

    // The 6-digit code, e.g. "042917"
    code: { type: String, required: true },

    // "signup" = creating a new account, "login" = signing into an existing one,
    // "number" = proving an EXTRA WhatsApp number belongs to the user
    purpose: { type: String, enum: ["signup", "login", "number"], required: true },

    // For signup, the profile the user filled in (name, state...) waits here until the
    // code is verified, because we only create the account AFTER they prove the phone is theirs.
    data: { type: mongoose.Schema.Types.Mixed, default: null },

    // The number being verified for the "number" purpose
    targetPhone: { type: String, default: "" },

    tries: { type: Number, default: 0 }, // wrong entries; 5 tries and the code dies

    // The moment the code stops working (now + 10 minutes)
    expiresAt: { type: Date, required: true },
})

// timestamps: true adds createdAt/updatedAt automatically. We need createdAt so the
// controller can find the NEWEST code when several were sent.
otpSchema.set("timestamps", true)

// MongoDB deletes documents AFTER expiresAt automatically. "index" here means:
// create this index in the database AND make it a TTL (time-to-live) index.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const Otp = mongoose.model("Otp", otpSchema)

export default Otp
// Sends the 6-digit login code to a phone number.
//
// REAL SMS NEEDS A PAID PROVIDER (Termii, Hubtel, Twilio...). For the school project we
// run in "demo mode": the code is printed in the SERVER CONSOLE (and, outside production,
// also sent back in the API reply so you can test without connecting an SMS account).
// To go live later, only this one file needs to change.
export const sendSmsCode = async (phone, code) => {
    // 2348012345678 -> 08012345678, the way Nigerians normally write it
    const local = "0" + phone.slice(3)

    console.log(`[PlugMe] Code for ${local}: ${code}`)

    // Outside production, hand the code to the frontend too, so the project can be
    // demonstrated without an SMS provider. In production this line does nothing.
    if (process.env.NODE_ENV !== "production") {
        return code
    }
    return null
}
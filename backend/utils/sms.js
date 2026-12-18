export const sendSmsCode = async (phone, code) => {
    const local = "0" + phone.slice(3)
    console.log(`[PlugMe] Code for ${local}: ${code}`)
    return code
}
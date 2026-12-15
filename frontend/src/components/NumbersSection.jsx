import { useState } from "react"
import API from "../api"
import { useAuth } from "../context/AuthContext"

// "Manage numbers": add extra WhatsApp numbers to your profile.
// A number only joins the list AFTER a 6-digit code proves it is really the user's.
const NumbersSection = () => {
    const { user, setUser } = useAuth()

    const [open, setOpen] = useState(false) // is the little form shown?
    const [step, setStep] = useState("form") // "form" -> type the number, "code" -> type the code
    const [phone, setPhone] = useState("")
    const [code, setCode] = useState("")
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [devCode, setDevCode] = useState("")

    // STEP 1: send a code to the NEW number
    const sendCode = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)
        try {
            const res = await API.post("/user/numbers/send-code", { phone, purpose: "number" })
            setDevCode(res.data.devCode || "")
            setStep("code")
        } catch (err) {
            setError(err.response?.data?.message || "Could not send the code.")
        } finally {
            setBusy(false)
        }
    }

    // STEP 2: verify the code. The server adds the number to YOUR list itself
    // (it knows who you are from the token), and sends back your updated profile.
    const verify = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)
        try {
            const res = await API.post("/user/numbers/verify", { phone, code })
            setUser(res.data.user) // refresh the whole profile with the new number
            setOpen(false)
            setStep("form")
            setPhone("")
            setCode("")
        } catch (err) {
            setError(err.response?.data?.message || "Could not verify the code.")
        } finally {
            setBusy(false)
        }
    }

    const numbers = [user.phone, ...(user.numbers || [])]

    return (
        <div className="card pad stack">
            <h3>Your WhatsApp numbers</h3>
            <ul className="num-list">
                {numbers.map((n, i) => (
                    <li key={n}>
                        {"0" + n.slice(3)}
                        {i === 0 && <span className="muted small"> (signup)</span>}
                    </li>
                ))}
            </ul>

            {!open && (
                <button className="secondary-btn" onClick={() => setOpen(true)}>Add another number</button>
            )}

            {open && step === "form" && (
                <form onSubmit={sendCode} className="stack">
                    {error && <p className="error">{error}</p>}
                    <input
                        type="tel"
                        inputMode="tel"
                        placeholder="New number (e.g. 08012345678)"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                    />
                    <button className="primary-btn" disabled={busy}>
                        {busy ? "Sending..." : "Send code"}
                    </button>
                    <button type="button" className="text-btn" onClick={() => { setOpen(false); setError("") }}>Cancel</button>
                </form>
            )}

            {open && step === "code" && (
                <form onSubmit={verify} className="stack">
                    <p className="muted">Code sent to <strong>{"0" + phone.replace(/\D/g, "").slice(-10)}</strong></p>
                    {devCode && <p className="demo-code">Demo code: <strong>{devCode}</strong></p>}
                    {error && <p className="error">{error}</p>}
                    <input
                        inputMode="numeric"
                        placeholder="6-digit code"
                        value={code}
                        maxLength={6}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                        required
                    />
                    <button className="primary-btn" disabled={busy || code.length !== 6}>
                        {busy ? "Checking..." : "Verify number"}
                    </button>
                </form>
            )}
        </div>
    )
}

export default NumbersSection
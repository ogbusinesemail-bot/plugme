import { useState } from "react"
import API from "../api"
import { useAuth } from "../context/AuthContext"
import { useMeta } from "../hooks/useMeta"

// The login / sign-up flow, shown on the profile page when nobody is logged in.
// There are no passwords anywhere: login is your PHONE NUMBER plus a 6-digit code.
//
//   step "form" -> the user types their details and taps "Send code"
//   step "code" -> the user types the 6 digits and taps "Verify"
//
// Sign up fields: name, phone, username, state, professions (comma separated).
// Login field:    phone only.
const AuthFlow = () => {
    const { login } = useAuth()
    const { states, loading, error: metaError } = useMeta()

    // "login" or "signup" - which form to show
    const [mode, setMode] = useState("login")
    // "form" (details) or "code" (6 digits) - which step we are on
    const [step, setStep] = useState("form")

    // Every field the sign-up form has, plus the phone both forms share
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [state, setState] = useState("")
    const [department, setDepartment] = useState("")
    const [level, setLevel] = useState("")

    const [code, setCode] = useState("")

    const [busy, setBusy] = useState(false) // true while a request is in flight (stops double taps)
    const [error, setError] = useState("")
    // In demo mode the server sends the code back so the project can be shown without
    // an SMS provider. It stays "" in a real deployment.
    const [devCode, setDevCode] = useState("")

    // STEP 1: ask the server to send a code to the phone
    const sendCode = async (e) => {
        e.preventDefault() // stops the browser doing its own (page-reloading) form thing
        setError("")
        setBusy(true)

        try {
            // Signup sends the whole profile; login sends only the phone.
            // The server checks everything and answers with a clean "message" if something is wrong.
            const body = mode === "signup"
                ? { phone, purpose: "signup", name, username, state, professions: professions.split(",").map((x) => x.trim()).filter(Boolean) }
                : { phone, purpose: "login" }

            const res = await API.post("/user/send-code", body)

            setDevCode(res.data.devCode || "")
            setStep("code")
        } catch (err) {
            // Every API error has the shape { message: "..." } - read it and show it
            setError(err.response?.data?.message || "Could not send the code. Try again.")
        } finally {
            setBusy(false) // runs no matter what happened above
        }
    }

    // STEP 2: check the 6 digits. Correct code -> server returns token + user -> logged in.
    const verify = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)

        try {
            const res = await API.post("/user/verify", { phone, code })
            login(res.data.token, res.data.user)
        } catch (err) {
            setError(err.response?.data?.message || "Could not verify the code. Try again.")
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="card pad auth-card">
            {step === "form" && (
                <>
                    <h2 className="auth-title">Welcome to PlugMe</h2>
                    <p className="muted small auth-sub">Your campus marketplace. One plug for everything.</p>
                    {/* Two big buttons switch between login and sign up */}
                    <div className="seg">
                        <button className={mode === "login" ? "seg-btn active" : "seg-btn"} onClick={() => setMode("login")}>Login</button>
                        <button className={mode === "signup" ? "seg-btn active" : "seg-btn"} onClick={() => setMode("signup")}>Sign up</button>
                    </div>

                    {metaError && <p className="error">{metaError}</p>}
                    {error && <p className="error">{error}</p>}

                    <form onSubmit={sendCode} className="stack">
                        {mode === "signup" && (
                            <input
                                placeholder="Your name"
                                value={name}
                                maxLength={60}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        )}

                        <input
                            type="tel"
                            inputMode="tel"
                            placeholder="Phone number (e.g. 08012345678)"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                        />

                        {mode === "signup" && (
                            <>
                                <select value={state} disabled={loading} onChange={(e) => setState(e.target.value)} required>
                                    <option value="">{loading ? "Loading states..." : "Select state"}</option>
                                    {states.map((s) => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>

                                <input
                                    placeholder="Username"
                                    value={username}
                                    maxLength={40}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />

                                <input
                                    placeholder="Professions (comma separated, e.g. Teacher, Designer)"
                                    value={professions}
                                    maxLength={200}
                                    onChange={(e) => setProfessions(e.target.value)}
                                    required
                                />
                            </>
                        )}

                        <button className="primary-btn" disabled={busy || loading}>
                            {busy ? "Sending..." : "Send code"}
                        </button>
                    </form>

                    <p className="muted small">No password needed. We send a 6-digit code to your phone.</p>
                </>
            )}

            {step === "code" && (
                <form onSubmit={verify} className="stack">
                    <p className="muted">
                        We sent a 6-digit code to <strong>{phone}</strong>.
                    </p>

                    {/* In demo mode we show the code here, because there is no SMS provider yet.
                        In production devCode is empty and this line disappears. */}
                    {devCode && <p className="demo-code">Demo code: <strong>{devCode}</strong></p>}

                    {error && <p className="error">{error}</p>}

                    {/* inputMode="numeric" makes phones show the number keyboard */}
                    <input
                        type="text"
                        inputMode="numeric"
                        placeholder="6-digit code"
                        value={code}
                        maxLength={6}
                        autoComplete="one-time-code"
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                        required
                    />

                    <button className="primary-btn" disabled={busy || code.length !== 6}>
                        {busy ? "Checking..." : "Verify & continue"}
                    </button>

                    <button type="button" className="text-btn" onClick={() => { setStep("form"); setCode(""); setError("") }}>
                        Change number
                    </button>
                </form>
            )}
        </div>
    )
}

export default AuthFlow
import { useState } from "react"
import API from "../api"
import { useAuth } from "../context/AuthContext"

// Category profiles: the little cards on your profile page.
// No cards yet -> two big choices: "Individual" or "Business".
// Already have cards -> a horizontal row of up to 5 cards + a "View all" card at the end.
const ProfilesSection = () => {
    const { user, setUser } = useAuth()

    const [adding, setAdding] = useState(false) // is the "create a card" form open?
    const [kind, setKind] = useState("individual")
    const [name, setName] = useState("")
    const [image, setImage] = useState("") // Cloudinary link after upload
    const [openTime, setOpenTime] = useState("09:00")
    const [closeTime, setCloseTime] = useState("18:00")
    const [days, setDays] = useState("Mon - Sat")
    const [about, setAbout] = useState("")
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    // Upload a photo to the server (which forwards it to Cloudinary) and return its link.
    const uploadImage = async (file) => {
        const body = new FormData()
        body.append("image", file) // the name MUST match what the backend expects
        const res = await API.post("/upload", body)
        return res.data.url
    }

    // Save the new card
    const create = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)
        try {
            // For an individual card the photo is YOUR profile photo; for a business card
            // the user may upload one, or we fall back to the profile photo.
            const fileInput = document.getElementById("profile-image")
            const photo = fileInput?.files[0] ? await uploadImage(fileInput.files[0]) : user.avatar

            const res = await API.post("/user/profiles", {
                kind,
                name: name.trim() || user.name,
                image: photo,
                openTime,
                closeTime,
                days,
                about,
            })
            setUser(res.data.user) // the server returns the whole updated profile
            setAdding(false)
            setName("")
            setAbout("")
        } catch (err) {
            setError(err.response?.data?.message || "Could not create the profile.")
        } finally {
            setBusy(false)
        }
    }

    const profiles = user.profiles || []

    return (
        <div className="card pad stack">
            <h3>Category profiles</h3>

            {/* ---- NO CARDS YET: choose individual or business ---- */}
            {profiles.length === 0 && !adding && (
                <>
                    <p className="muted">You have no category profile yet. Pick one to start selling under a name.</p>
                    <div className="choice-row">
                        <button className="choice" onClick={() => { setKind("individual"); setAdding(true) }}>
                            <strong>Individual</strong>
                            <small>Uses your photo and name</small>
                        </button>
                        <button className="choice" onClick={() => { setKind("business"); setAdding(true) }}>
                            <strong>Business</strong>
                            <small>Add a name, image and open hours</small>
                        </button>
                    </div>
                </>
            )}

            {/* ---- CARDS EXIST: horizontal row, max 5 shown + "view all" ---- */}
            {profiles.length > 0 && (
                <div className="h-scroll">
                    {profiles.slice(0, 5).map((p) => (
                        <div className="pcard" key={p.id}>
                            {/* Round image: the card's own image, or the profile photo as fallback */}
                            <div className="avatar round" style={{ backgroundImage: `url(${p.image || user.avatar})` }} />
                            <strong>{p.name}</strong>
                            <small className="muted">
                                {p.kind === "business" && p.openTime ? `${p.openTime} - ${p.closeTime}` : p.kind}
                            </small>
                        </div>
                    ))}

                    {/* "View all" only when there is more than 5 */}
                    {profiles.length > 5 && (
                        <button className="pcard view-all" onClick={() => alert(`All ${profiles.length} profiles - full page coming in a later step`)}>
                            <div className="avatar round plus">+{profiles.length - 5}</div>
                            <small>View all</small>
                        </button>
                    )}
                </div>
            )}

            {/* ---- CREATE FORM ---- */}
            {adding && (
                <form onSubmit={create} className="stack">
                    {error && <p className="error">{error}</p>}

                    <label className="field-label">{kind === "individual" ? "Individual profile" : "Business profile"}</label>

                    <label className="field-label">Name</label>
                    <input
                        placeholder={kind === "business" ? "Business name" : user.name}
                        maxLength={60}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <label className="field-label">Photo {kind === "individual" ? "(uses your profile photo if empty)" : "(optional)"}</label>
                    <input id="profile-image" type="file" accept="image/jpeg,image/png,image/webp" />

                    {/* Business cards carry opening hours */}
                    {kind === "business" && (
                        <>
                            <div className="two-col">
                                <div>
                                    <label className="field-label">Open time</label>
                                    <input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} />
                                </div>
                                <div>
                                    <label className="field-label">Close time</label>
                                    <input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} />
                                </div>
                            </div>
                            <label className="field-label">Days</label>
                            <input placeholder="e.g. Mon - Sat" maxLength={30} value={days} onChange={(e) => setDays(e.target.value)} />
                            <label className="field-label">About (short)</label>
                            <input placeholder="What do you sell?" maxLength={200} value={about} onChange={(e) => setAbout(e.target.value)} />
                        </>
                    )}

                    <button className="primary-btn" disabled={busy}>
                        {busy ? "Saving..." : `Create ${kind} profile`}
                    </button>
                    <button type="button" className="text-btn" onClick={() => { setAdding(false); setError("") }}>Cancel</button>
                </form>
            )}
        </div>
    )
}

export default ProfilesSection
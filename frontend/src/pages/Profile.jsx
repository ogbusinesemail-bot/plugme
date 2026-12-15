import { useState } from "react"
import API from "../api"
import { useAuth } from "../context/AuthContext"
import AuthFlow from "../components/AuthFlow"
import NumbersSection from "../components/NumbersSection"
import ProfilesSection from "../components/ProfilesSection"

const Profile = () => {
    const { user, loading, logout, setUser } = useAuth()

    const [editing, setEditing] = useState(false) // is the "change details" form open?
    const [name, setName] = useState("")
    const [department, setDepartment] = useState("")
    const [level, setLevel] = useState("")
    const [bio, setBio] = useState("")
    const [avatar, setAvatar] = useState("") // the new profile photo link (after upload)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    // While the app checks the saved login token, show nothing but a moment of patience
    if (loading) return <main className="page"><p className="muted">Loading...</p></main>

    // Not logged in -> the login / sign-up flow
    if (!user) {
        return (
            <main className="page">
                <h2 className="section-title">My profile</h2>
                <p className="muted">Login with your phone number, or create an account.</p>
                <AuthFlow />
            </main>
        )
    }

    // Open the edit form, pre-filled with the current values
    const openEdit = () => {
        setName(user.name)
        setDepartment(user.department)
        setLevel(user.level)
        setBio(user.bio || "")
        setAvatar(user.avatar)
        setError("")
        setEditing(true)
    }

    // Save the edited details. The avatar field may be a freshly uploaded photo link.
    const saveDetails = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)
        try {
            const res = await API.put("/user/me", { name, department, level, bio, avatar })
            setUser(res.data.user) // refresh the profile from the server's answer
            setEditing(false)
        } catch (err) {
            setError(err.response?.data?.message || "Could not save. Try again.")
        } finally {
            setBusy(false)
        }
    }

    // Upload a new profile photo: file -> server -> Cloudinary -> link
    const pickAvatar = async (file) => {
        if (!file) return
        const body = new FormData()
        body.append("image", file) // the name MUST match what the backend expects
        const res = await API.post("/upload", body)
        setAvatar(res.data.url) // the link will be saved when "Save" is tapped
    }

    return (
        <main className="page">
            <h2 className="section-title">My profile</h2>

            {/* ---- The profile card: photo, name, details, bio ---- */}
            <div className="card pad stack">
                <div className="profile-top">
                    {/* Round photo: the user's avatar, or a grey circle with their first letter */}
                    {user.avatar ? (
                        <div className="avatar round big" style={{ backgroundImage: `url(${user.avatar})` }} />
                    ) : (
                        <div className="avatar round big letter">{user.name[0]?.toUpperCase()}</div>
                    )}

                    <div>
                        <strong className="profile-name">{user.name}</strong>
                        <p className="muted small">{user.department} - {user.level}</p>
                        <p className="muted small">{user.state}, Nigeria</p>
                        <p className="muted small">{"0" + user.phone.slice(3)}</p>
                    </div>
                </div>

                {user.bio && <p className="bio">{user.bio}</p>}

                {!editing && (
                    <div className="row-between">
                        <button className="secondary-btn" onClick={openEdit}>Change details</button>
                        <button className="text-btn" onClick={logout}>Log out</button>
                    </div>
                )}
            </div>

            {/* ---- Edit form ---- */}
            {editing && (
                <form onSubmit={saveDetails} className="card pad stack">
                    {error && <p className="error">{error}</p>}

                    <label className="field-label">Profile photo (optional)</label>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pickAvatar(e.target.files[0])} />

                    <label className="field-label">Name</label>
                    <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required />

                    <label className="field-label">Department</label>
                    <input value={department} maxLength={80} onChange={(e) => setDepartment(e.target.value)} required />

                    <label className="field-label">Level</label>
                    <select value={level} onChange={(e) => setLevel(e.target.value)} required>
                        <option value="">Select level</option>
                        {["100", "200", "300", "400", "500", "600", "Postgraduate"].map((l) => (
                            <option key={l} value={l}>{l}</option>
                        ))}
                    </select>

                    <label className="field-label">Bio (max 160 characters)</label>
                    <textarea value={bio} maxLength={160} rows={3} onChange={(e) => setBio(e.target.value)} />

                    <button className="primary-btn" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
                    <button type="button" className="text-btn" onClick={() => setEditing(false)}>Cancel</button>
                </form>
            )}

            {/* ---- WhatsApp numbers (add + verify extra numbers) ---- */}
            <NumbersSection />

            {/* ---- Category profiles (individual / business cards) ---- */}
            <ProfilesSection />
        </main>
    )
}

export default Profile
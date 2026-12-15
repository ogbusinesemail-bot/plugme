import { useState } from "react"
import API from "../api"
import { useMeta } from "../hooks/useMeta"
import { useAuth } from "../context/AuthContext"

// The "add a listing" sheet, opened by the floating + button.
// Step 1: choose which of the 7 tabs. Step 2: fill the details and post.
const AddListing = ({ section: initialSection, onClose }) => {
    const { sections } = useMeta()
    const { user } = useAuth()

    // ALL hooks must run in the same order on every render - so they all sit at the top,
    // BEFORE any early return below.
    const [section, setSection] = useState(initialSection || Object.keys(sections)[0])
    const [category, setCategory] = useState("")
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [price, setPrice] = useState("")
    // Listings always show in the creator's own state (simplest rule; change later if needed)
    const state = user?.state || ""
    const [files, setFiles] = useState([]) // the chosen image files (max 5)

    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    // Not logged in? Posting needs an account, so we send them to sign up first.
    if (!user) {
        return (
            <div className="modal-backdrop" onClick={onClose}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                    <h2>Sign up first</h2>
                    <p className="muted">You need an account to post. It only takes a minute.</p>
                    <button className="primary-btn" onClick={() => { onClose(); window.location.href = "/profile" }}>
                        Go to sign up
                    </button>
                    <button className="text-btn" onClick={onClose}>Cancel</button>
                </div>
            </div>
        )
    }

    // STEP 1 of posting: upload every chosen photo to the server first.
    // The server returns a Cloudinary link for each one; we keep them in order.
    const uploadAll = async () => {
        const urls = []
        for (const file of files) {
            const body = new FormData()
            body.append("image", file) // the name MUST match what the backend expects
            const res = await API.post("/upload", body)
            urls.push(res.data.url)
        }
        return urls
    }

    // STEP 2: send the finished listing
    const submit = async (e) => {
        e.preventDefault()
        setError("")
        setBusy(true)

        try {
            if (files.length === 0) {
                setError("Please choose at least one photo")
                return
            }
            if (files.length > 5) {
                setError("Maximum 5 photos")
                return
            }

            const images = await uploadAll()

            await API.post("/listings", {
                section,
                category,
                title,
                description,
                // Empty price means "contact for price" - the server accepts "" as null
                price: price === "" ? null : Number(price),
                images,
                state, // lets the creator post in another state than their own
            })

            // Tell the parent (Home) to reload the listings, then close the sheet
            onClose(true)
        } catch (err) {
            setError(err.response?.data?.message || "Could not post. Try again.")
        } finally {
            setBusy(false)
        }
    }

    const sectionInfo = sections[section]

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-head">
                    <h2>Add a listing</h2>
                    <button className="icon-btn" aria-label="Close" onClick={onClose}>x</button>
                </div>

                {error && <p className="error">{error}</p>}

                {/* ---- STEP 1: which tab? ---- */}
                <label className="field-label">What are you posting?</label>
                <div className="choice-grid">
                    {Object.entries(sections).map(([key, s]) => (
                        <button
                            key={key}
                            className={key === section ? "choice small active" : "choice small"}
                            onClick={() => { setSection(key); setCategory("") }}
                        >
                            <small>{s.label}</small>
                        </button>
                    ))}
                </div>

                {/* ---- STEP 2: the details ---- */}
                <form onSubmit={submit} className="stack">
                    <label className="field-label">Category</label>
                    <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                        <option value="">Choose category</option>
                        {sectionInfo?.categories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>

                    <label className="field-label">Title</label>
                    <input
                        placeholder="e.g. iPhone 11 clean"
                        maxLength={80}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />

                    <label className="field-label">Details (optional)</label>
                    <textarea
                        placeholder="Describe it in a few words"
                        maxLength={500}
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />

                    <div className="two-col">
                        <div>
                            <label className="field-label">Price in N (empty = contact)</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="e.g. 150000"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="field-label">State</label>
                            <small className="muted small">{state} (your signup state)</small>
                        </div>
                    </div>

                    <label className="field-label">Photos (1 to 5)</label>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(e) => setFiles(Array.from(e.target.files))}
                    />

                    <button className="primary-btn" disabled={busy || !category || !title}>
                        {busy ? "Posting..." : "Post"}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default AddListing
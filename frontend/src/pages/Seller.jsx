import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import API from "../api"
import ContactList from "../components/ContactList"

// The "view all" page for ONE seller: everything they are selling, newest first.
// The address carries their id: /seller/<id>
const Seller = () => {
    const { id } = useParams() // the seller's id, read from the address

    const [listings, setListings] = useState([])
    const [seller, setSeller] = useState(null) // { name, avatar } of the seller
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const [contact, setContact] = useState(null) // the seller's name + verified numbers
    const [showNumbers, setShowNumbers] = useState(false)

    // Load this seller's listings when the page opens (or the id in the address changes).
    // Each listing document carries the seller's name and photo, so we keep the first one.
    useEffect(() => {
        API.get(`/listings/seller/${id}`)
            .then((res) => {
                setListings(res.data.listings)
                if (res.data.listings[0]?.seller) setSeller(res.data.listings[0].seller)
            })
            .catch(() => setError("Could not load this seller's listings."))
            .finally(() => setLoading(false))
    }, [id])

    // Tap "WhatsApp" -> ask the server for the verified numbers (one request per tap,
    // then the numbers stay on the page so re-tapping just shows or hides them)
    const loadNumbers = async () => {
        if (contact) {
            setShowNumbers((v) => !v) // already loaded: just show or hide
            return
        }
        try {
            const res = await API.get(`/listings/seller/${id}/contact`)
            setContact(res.data)
            setShowNumbers(true)
        } catch (err) {
            setError(err.response?.data?.message || "Could not load the numbers.")
        }
    }

    if (loading) return <main className="page"><p className="muted">Loading...</p></main>

    // The seller has no listings at all (deleted account, wrong link)
    if (listings.length === 0 && !seller) {
        return (
            <main className="page">
                <Link to="/" className="text-btn"> Back</Link>
                <div className="empty-box">This seller has no listings.</div>
            </main>
        )
    }

    return (
        <main className="page">
            <Link to="/" className="text-btn"> Back</Link>

            {error && <p className="error">{error}</p>}

            {/* The seller's header: photo, name, count, and the WhatsApp button */}
            <div className="card pad row-between">
                <div className="seller-id">
                    {seller?.avatar && <div className="avatar round" style={{ backgroundImage: `url(${seller.avatar})` }} />}
                    <div>
                        <strong>{seller?.name || "Seller"}</strong>
                        <p className="muted small">{listings.length} listing{listings.length === 1 ? "" : "s"}</p>
                    </div>
                </div>
                <button className="wa-btn" onClick={loadNumbers}>
                    {showNumbers && contact ? "Hide numbers" : "WhatsApp"}
                </button>
            </div>

            {/* The verified numbers, shown after tapping WhatsApp */}
            {showNumbers && contact && (
                <div className="card pad">
                    <ContactList user={contact} />
                </div>
            )}

            {listings.length === 0 && <div className="empty-box">This seller has no listings right now.</div>}

            {/* Every listing as a simple image card */}
            <div className="grid">
                {listings.map((l) => (
                    <div className="card" key={l._id}>
                        <div className="item-img wide" style={{ backgroundImage: `url(${l.images[0] || ""})` }} />
                        <div className="pad stack tight">
                            <strong>{l.title}</strong>
                            <small className="muted">{l.category}</small>
                            <small>{l.price === null ? "Contact for price" : l.price === 0 ? "Free" : `N${l.price.toLocaleString()}`}</small>
                        </div>
                    </div>
                ))}
            </div>
        </main>
    )
}

export default Seller
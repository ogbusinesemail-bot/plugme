import { useState, useEffect } from "react"
import { useSearchParams, Link } from "react-router-dom"
import { useMeta } from "../hooks/useMeta"
import { usePlace } from "../context/PlaceContext"
import TabBar from "../components/TabBar"
import SellerCard from "../components/SellerCard"
import AddButton from "../components/AddButton"
import AddListing from "../components/AddListing"
import AdCarousel from "../components/AdCarousel"
import API from "../api"

const Home = () => {
    const { sections: metaSections, loading: metaLoading, error: metaError } = useMeta()
    const sections = Object.keys(metaSections || {}).length ? metaSections : {
        marketplace: { label: "Marketplace" }, hostel: { label: "Hostel" }, food: { label: "Food" },
        events: { label: "Events" }, jobs: { label: "Jobs" }, services: { label: "Services" }, transport: { label: "Transport" },
    }
    const { filters } = usePlace()

    const [params, setParams] = useSearchParams()
    const tabs = Object.entries(sections).map(([key, s]) => ({ key, label: s.label }))
    const requested = params.get("tab")
    const active = requested && Object.hasOwn(sections, requested) ? requested : tabs[0]?.key

    const [groups, setGroups] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [reload, setReload] = useState(0)
    const [adding, setAdding] = useState(false)
    const [search, setSearch] = useState("")
    const [view, setView] = useState("main")
    const [requests, setRequests] = useState([])

    useEffect(() => {
        if (!active) return
        setLoading(true)
        setError("")
        if (view === "requests") {
            const p = new URLSearchParams({ section: active })
            if (filters.state) p.set("state", filters.state)
            API.get(`/requests?${p.toString()}`)
                .then((res) => setRequests(res.data.requests))
                .catch(() => setError("Could not load requests. Is the server running?"))
                .finally(() => setLoading(false))
            return
        }
        const p = new URLSearchParams()
        if (search.trim()) p.set("q", search.trim())
        else p.set("section", active)
        if (filters.state) p.set("state", filters.state)
        API.get(`/listings?${p.toString()}`)
            .then((res) => setGroups(res.data.groups))
            .catch(() => setError("Could not load listings. Is the server running?"))
            .finally(() => setLoading(false))
    }, [active, filters.state, reload, search, view])

    const where = filters.state ? filters.state : "all of Nigeria"

    return (
        <>
        <div className="hero">
            <span className="hero-badge">PLUG TO EVERYTHING</span>
            <h1 className="hero-title">EVERYTHING CAMPUS. ONE <span className="grad">PLUG.</span></h1>
            <p className="hero-sub">Jobs, food, housing and more in your state.</p>
            <input
                className="search-bar"
                type="search"
                placeholder="Search all listings..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            <button className="hero-cta" onClick={() => setAdding(true)}>Post a listing</button>
        </div>

            <AdCarousel />

            <TabBar tabs={tabs} active={active} onChange={(key) => setParams({ tab: key }, { replace: true })} />

            <div className="subtabs">
                <button className={view === "main" ? "subtab active" : "subtab"} onClick={() => setView("main")}>Main</button>
                <button className={view === "requests" ? "subtab active" : "subtab"} onClick={() => setView("requests")}>Requests</button>
            </div>

            <main className="page">
                {metaError && <p className="error">{metaError}</p>}
                {error && <p className="error">{error}</p>}
                {loading && <p className="muted">Loading...</p>}

                {active && (
                    <>
                        <h2 className="section-title">{sections[active].label} {view === "requests" ? "Requests" : ""}</h2>
                        <p className="muted">Showing results for <strong>{where}</strong></p>

                        {view === "requests" ? (
                            <>
                                {!loading && requests.length === 0 && (
                                    <div className="empty-box">No requests yet in {where}.</div>
                                )}
                                <div className="feed">
                                    {requests.map((r) => (
                                        <Link to={`/seller/${r.requester?._id || r.requester}`} key={r._id} className="request-card" style={{ display: "block" }}>
                                            <div className="seller-row">
                                                <div className="avatar round" style={{ backgroundImage: `url(${r.requester?.avatar || ""})` }} />
                                                <div>
                                                    <div className="seller-name">{r.requester?.name}</div>
                                                    <div className="seller-cat">{r.category || "Request"}</div>
                                                </div>
                                            </div>
                                            <p className="muted">{r.text}</p>
                                            {r.images?.length > 0 && (
                                                <div className="items-row">
                                                    {r.images.map((img, i) => (
                                                        <div key={i} className="item-thumb" style={{ backgroundImage: `url(${img})` }} />
                                                    ))}
                                                </div>
                                            )}
                                        </Link>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <>
                                {!loading && groups.length === 0 && (
                                    <div className="empty-box">
                                        Nothing here yet in {where}. Be the first to post with the + button.
                                    </div>
                                )}
                                <div className={active === "events" ? "feed" : "grid"}>
                                    {groups.map((g) => (
                                        <SellerCard key={g.seller.id} group={g} variant={active === "events" ? "feed" : "grid"} />
                                    ))}
                                </div>
                            </>
                        )}
                    </>
                )}
            </main>

            <AddButton onClick={() => setAdding(true)} />
            {adding && (
                <AddListing
                    section={active}
                    onClose={(posted) => {
                        setAdding(false)
                        if (posted) setReload((n) => n + 1)
                    }}
                />
            )}
        </>
    )
}

export default Home
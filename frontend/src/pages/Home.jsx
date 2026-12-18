import { useState, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { useMeta } from "../hooks/useMeta"
import { usePlace } from "../context/PlaceContext"
import TabBar from "../components/TabBar"
import SellerCard from "../components/SellerCard"
import AddButton from "../components/AddButton"
import AddListing from "../components/AddListing"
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

    useEffect(() => {
        if (!active) return
        setLoading(true)
        setError("")
        const params = new URLSearchParams()
        if (search.trim()) params.set("q", search.trim())
        else params.set("section", active)
        if (filters.state) params.set("state", filters.state)
        API.get(`/listings?${params.toString()}`)
            .then((res) => setGroups(res.data.groups))
            .catch(() => setError("Could not load listings. Is the server running?"))
            .finally(() => setLoading(false))
    }, [active, filters.state, reload, search])

    const where = filters.state ? filters.state : "all of Nigeria"
    const [adding, setAdding] = useState(false)
    const [search, setSearch] = useState("")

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

            <TabBar tabs={tabs} active={active} onChange={(key) => setParams({ tab: key }, { replace: true })} />

            <main className="page">
                {metaError && <p className="error">{metaError}</p>}
                {error && <p className="error">{error}</p>}
                {loading && <p className="muted">Loading listings...</p>}

                {active && (
                    <>
                        <h2 className="section-title">{sections[active].label}</h2>
                        <p className="muted">Showing results for <strong>{where}</strong></p>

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
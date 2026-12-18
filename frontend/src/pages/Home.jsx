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
    const { sections, loading: metaLoading, error: metaError } = useMeta()
    const { filters } = usePlace()

    // The selected tab lives in the address (/?tab=housing), so a refresh keeps it,
    // and a link to a tab can be shared.
    const [params, setParams] = useSearchParams()

    const tabs = Object.entries(sections).map(([key, s]) => ({ key, label: s.label }))

    // Use the tab from the address only if it really exists. Otherwise the first tab.
    const requested = params.get("tab")
    const active = requested && Object.hasOwn(sections, requested) ? requested : tabs[0]?.key

    // The listings for the current tab + state, fetched from the server
    const [groups, setGroups] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    // A counter that bumps whenever we want to force a reload (after posting)
    const [reload, setReload] = useState(0)

    // This effect runs whenever the tab, the state filter, or the reload counter changes:
    // it builds the address of the request and loads fresh data.
    useEffect(() => {
        if (!active) return

        setLoading(true)
        setError("")

        // Only send the state filter when it is actually on
        const url = filters.state
            ? `/listings?section=${active}&state=${encodeURIComponent(filters.state)}`
            : `/listings?section=${active}`

        API.get(url)
            .then((res) => setGroups(res.data.groups))
            .catch(() => setError("Could not load listings. Is the server running?"))
            .finally(() => setLoading(false))
    }, [active, filters.state, reload])

    // A sentence describing what the filters currently allow
    const where = filters.state ? filters.state : "all of Nigeria"

    const [adding, setAdding] = useState(false)

    return (
        <>
        <div className="hero">
            <span className="hero-badge">PLUG TO EVERYTHING</span>
            <h1 className="hero-title">FIND IT. PLUG <span className="grad">IN.</span></h1>
            <p className="hero-sub">Jobs, food, housing and more in your state.</p>
            <button className="hero-cta" onClick={() => setAdding(true)}>Post a listing</button>
        </div>

            <TabBar tabs={tabs} active={active} onChange={(key) => setParams({ tab: key }, { replace: true })} />

            <main className="page">
                {metaError && <p className="error">{metaError}</p>}
                {metaLoading && <p className="muted">Loading...</p>}

                {active && (
                    <>
                        <h2 className="section-title">{sections[active].label}</h2>
                        <p className="muted">Showing results for <strong>{where}</strong></p>

                        {error && <p className="error">{error}</p>}
                        {loading && <p className="muted">Loading listings...</p>}

                        {/* One card per seller. No sellers yet -> a friendly empty box. */}
                        {!loading && groups.length === 0 && (
                            <div className="empty-box">
                                Nothing here yet in {where}. Be the first to post with the + button.
                            </div>
                        )}

                        {groups.map((g) => (
                            <SellerCard key={g.seller.id} group={g} />
                        ))}
                    </>
                )}
            </main>

            {/* The floating + button and its popup form. After a successful post the
                sheet closes and bumps "reload", so the new listing appears right away. */}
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
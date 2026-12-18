import { useState, useEffect, useMemo } from "react"
import { usePlace } from "../context/PlaceContext"
import { useMeta } from "../hooks/useMeta"

// The popup for choosing a state.
const PlacePicker = () => {
    const { pickerOpen, firstVisit, state: savedState, closePicker, choose, browseEverything } = usePlace()
    const { states, loading, error } = useMeta()
    const [query, setQuery] = useState("")
    const [selected, setSelected] = useState(savedState)

    useEffect(() => {
        if (pickerOpen) { setQuery(""); setSelected(savedState) }
    }, [pickerOpen, savedState])

    useEffect(() => {
        if (!pickerOpen) return
        const before = document.body.style.overflow
        document.body.style.overflow = "hidden"
        return () => { document.body.style.overflow = before }
    }, [pickerOpen])

    useEffect(() => {
        if (!pickerOpen || firstVisit) return
        const onKey = (e) => { if (e.key === "Escape") closePicker() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [pickerOpen, firstVisit])

    if (!pickerOpen) return null

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        return q ? states.filter((s) => s.toLowerCase().includes(q)) : states
    }, [states, query])

    return (
        <div className="modal-backdrop" onClick={firstVisit ? undefined : closePicker}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title" onClick={(e) => e.stopPropagation()}>
                <div className="modal-head">
                    <h2 id="picker-title">{firstVisit ? "Where are you?" : "Change state"}</h2>
                    {!firstVisit && (
                        <button className="icon-btn" aria-label="Close" onClick={closePicker}>x</button>
                    )}
                </div>

                {firstVisit && <p className="hint">Pick your state to see what's around you. Nigeria only.</p>}
                {error && <p className="error">{error}</p>}

                <input
                    className="picker-search"
                    type="search"
                    placeholder="Search states..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search states"
                />

                <div className="state-list">
                    {loading && <p className="muted">Loading...</p>}
                    {!loading && filtered.map((s) => (
                        <button
                            key={s}
                            className={"state-row" + (selected === s ? " selected" : "")}
                            onClick={() => { setSelected(s); choose(s) }}
                        >
                            {s}
                        </button>
                    ))}
                    {!loading && filtered.length === 0 && <p className="muted">No states match.</p>}
                </div>

                {firstVisit && (
                    <button className="text-btn" onClick={browseEverything}>Skip, show me everything</button>
                )}
            </div>
        </div>
    )
}

export default PlacePicker

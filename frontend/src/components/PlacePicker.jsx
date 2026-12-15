import { useState, useEffect } from "react"
import { usePlace } from "../context/PlaceContext"
import { useMeta } from "../hooks/useMeta"

// The popup for choosing a state.
// On the first visit it can't be closed (the visitor must choose, or tap "Skip").
// Later it opens from the header, and can be closed.
// On a phone it slides up as a bottom sheet. On a computer it is centred.
const PlacePicker = () => {
    const { pickerOpen, firstVisit, state: savedState, closePicker, choose, browseEverything } = usePlace()
    const { states, loading, error } = useMeta()

    // What is highlighted inside the popup right now (starts at the saved choice)
    const [state, setState] = useState(savedState)

    // Each time the popup opens, start again from the saved state
    useEffect(() => {
        if (pickerOpen) setState(savedState)
    }, [pickerOpen])

    // Stop the page behind from scrolling while the popup is open.
    // The returned function is the CLEANUP: it restores scrolling when the popup closes.
    useEffect(() => {
        if (!pickerOpen) return
        const before = document.body.style.overflow
        document.body.style.overflow = "hidden"
        return () => {
            document.body.style.overflow = before
        }
    }, [pickerOpen])

    // Escape closes the popup, except on the first visit
    useEffect(() => {
        if (!pickerOpen || firstVisit) return
        const onKey = (e) => {
            if (e.key === "Escape") closePicker()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [pickerOpen, firstVisit])

    // All hooks are above this line. A hook can't come after an early return.
    if (!pickerOpen) return null

    return (
        // Tapping the dark area closes the popup (not on the first visit)
        <div className="modal-backdrop" onClick={firstVisit ? undefined : closePicker}>
            {/* stopPropagation: taps inside the popup must NOT reach the backdrop and close it */}
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-title" onClick={(e) => e.stopPropagation()}>
                <div className="modal-head">
                    <h2 id="picker-title">{firstVisit ? "Welcome to PlugMe" : "Change state"}</h2>
                    {!firstVisit && (
                        <button className="icon-btn" aria-label="Close" onClick={closePicker}>x</button>
                    )}
                </div>

                {firstVisit && <p className="muted">Choose your state to see what's around you. Nigeria only.</p>}
                {error && <p className="error">{error}</p>}

                <label className="field-label" htmlFor="state-select">Select state</label>
                <select
                    id="state-select"
                    value={state}
                    disabled={loading}
                    onChange={(e) => setState(e.target.value)}
                >
                    <option value="">{loading ? "Loading..." : "Select state"}</option>
                    {states.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>

                {/* Tapping "Continue" is the final choice: it saves and closes the popup */}
                <button className="primary-btn" disabled={!state} onClick={() => choose(state)}>
                    Continue
                </button>

                {firstVisit && (
                    <button className="text-btn" onClick={browseEverything}>Skip, show me everything</button>
                )}
            </div>
        </div>
    )
}

export default PlacePicker
import { createContext, useContext, useState, useEffect } from "react"
import { useMeta } from "../hooks/useMeta"

// "Place" = the state the visitor is looking at. Visitors have no account, so we save
// their choice in the browser (localStorage) and they pick only ONCE per device.
const KEY = "plugme_place"

const EMPTY = { state: "", stateOn: true, chosen: false }

// localStorage only stores text, so JSON.parse turns it back into an object. It can throw if the
// text was corrupted, so it is wrapped in try/catch.
const readSaved = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY))
        if (saved && typeof saved === "object") return { ...EMPTY, ...saved }
    } catch (err) {
        // ignore and start fresh
    }
    return EMPTY
}

const PlaceContext = createContext()

export const PlaceProvider = ({ children }) => {
    // useState(readSaved) passes the FUNCTION, so React runs it only once (on the first render)
    const [place, setPlace] = useState(readSaved)
    const [pickerOpen, setPickerOpen] = useState(false)
    const { states } = useMeta()

    // Save every change
    useEffect(() => {
        localStorage.setItem(KEY, JSON.stringify(place))
    }, [place])

    // If the saved state is no longer in our list (we updated the list), forget it and ask again.
    // We only check after the list has really loaded, so a failed request never wipes a good choice.
    useEffect(() => {
        if (states.length === 0 || !place.state) return
        if (!states.includes(place.state)) setPlace(EMPTY)
    }, [states])

    // The filter the rest of the app uses. It is active only when the toggle is ON
    // and a state is chosen: ON -> only this state, OFF -> everything (all of Nigeria).
    const filters = {
        state: place.chosen && place.stateOn ? place.state : "",
    }

    const value = {
        state: place.state,
        stateOn: place.stateOn,
        filters,

        // Before the first choice the popup is forced open and can't be closed
        firstVisit: !place.chosen,
        pickerOpen: pickerOpen || !place.chosen,
        openPicker: () => setPickerOpen(true),
        closePicker: () => setPickerOpen(false),

        // A new choice turns the filter back on
        choose: (state) => {
            setPlace({ state, stateOn: true, chosen: true })
            setPickerOpen(false)
        },

        // "Skip": no state, nothing filtered
        browseEverything: () => {
            setPlace({ state: "", stateOn: false, chosen: true })
            setPickerOpen(false)
        },

        // prev => ... always uses the LATEST value
        toggleState: () => setPlace((prev) => ({ ...prev, stateOn: !prev.stateOn })),
    }

    return <PlaceContext.Provider value={value}>{children}</PlaceContext.Provider>
}

// A custom hook so components write usePlace() instead of useContext(PlaceContext)
export const usePlace = () => useContext(PlaceContext)
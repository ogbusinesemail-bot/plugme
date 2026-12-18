import { Link } from "react-router-dom"
import { usePlace } from "../context/PlaceContext"
import Switch from "./Switch"

const Header = () => {
    const { state, stateOn, toggleState, openPicker } = usePlace()

    return (
        <header className="header">
            {/* To use your real logo later: put logo.png in the "public" folder and replace the
                text below with <img src="/logo.png" alt="PlugMe" height="28" /> */}
            <Link to="/" className="logo" aria-label="PlugMe home"><span className="logo-mark" />PlugMe</Link>

            {/* Top right: the chosen state (+ Nigeria). Tap the name to change it,
                tap the switch to turn the state filter on or off. */}
            <div className="place">
                <div className="place-row">
                    <button className="place-btn pill" onClick={openPicker}>
                        {state ? `${state}, Nigeria` : "All Nigeria"}
                    </button>
                    <Switch checked={stateOn && Boolean(state)} onChange={toggleState} disabled={!state} label="Filter by state" />
                </div>
            </div>
        </header>
    )
}

export default Header
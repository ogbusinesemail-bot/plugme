import { Link } from "react-router-dom"
import { usePlace } from "../context/PlaceContext"
import Menu from "./Menu"

const Header = () => {
    const { state, openPicker } = usePlace()

    return (
        <header className="header">
            <Link to="/" className="logo" aria-label="PlugMe home">
                <img src="/logo.png" alt="" className="logo-img" onError={(e) => { e.currentTarget.style.display = "none" }} />
                PlugMe
            </Link>

            <div className="place">
                <div className="place-row">
                    <button className="place-btn pill" onClick={openPicker}>
                        {state ? `${state}, Nigeria` : "All Nigeria"}
                    </button>
                    <Menu />
                </div>
            </div>
        </header>
    )
}

export default Header
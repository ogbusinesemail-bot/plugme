import { NavLink } from "react-router-dom"

// The bar fixed at the bottom of the screen. "My profile" lives here, as you asked.
const BottomNav = () => {
    return (
        <nav className="bottom-nav" aria-label="Main">
            {/* NavLink adds the "active" class by itself when its address matches.
                "end" on Home stops it staying active on every other page. */}
            <NavLink to="/" end className={({ isActive }) => (isActive ? "bn-item active" : "bn-item")}>
                <small>Home</small>
            </NavLink>

            <NavLink to="/profile" className={({ isActive }) => (isActive ? "bn-item active" : "bn-item")}>
                <small>My profile</small>
            </NavLink>
        </nav>
    )
}

export default BottomNav
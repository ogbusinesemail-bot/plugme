import { useState } from "react"
import { Link } from "react-router-dom"

// Three-line menu at the top right. Opens a settings sheet with the main links.
const ITEMS = [
    { label: "Sign in / Sign up", to: "/profile" },
    { label: "Support", to: "/support" },
    { label: "Advertise with us", to: "/advertise" },
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms & Conditions", to: "/terms" },
    { label: "About PlugMe", to: "/about" },
]

const Menu = () => {
    const [open, setOpen] = useState(false)
    return (
        <>
            <button className="menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
                <span /><span /><span />
            </button>
            {open && (
                <div className="modal-backdrop" onClick={() => setOpen(false)}>
                    <div className="modal menu-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-head">
                            <h2>Settings</h2>
                            <button className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>x</button>
                        </div>
                        <nav className="menu-list">
                            {ITEMS.map((it) => (
                                <Link key={it.to} to={it.to} className="menu-item" onClick={() => setOpen(false)}>
                                    {it.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                </div>
            )}
        </>
    )
}

export default Menu
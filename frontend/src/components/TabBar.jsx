import { useEffect, useRef } from "react"

// The 7 tabs in a row that swipes sideways on a phone and sticks under the header.
//   tabs     -> [{ key, label, icon }]
//   active   -> the key of the selected tab
//   onChange -> called with the key of the tapped tab
const TabBar = ({ tabs, active, onChange }) => {
    // A ref points at a real element on the page. We use it to bring the selected tab into view.
    const activeRef = useRef(null)

    useEffect(() => {
        activeRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" })
    }, [active])

    return (
        <nav className="tabbar" aria-label="Sections">
            {tabs.map((t) => (
                <button
                    key={t.key}
                    ref={t.key === active ? activeRef : null}
                    className={t.key === active ? "tab active" : "tab"}
                    aria-current={t.key === active ? "page" : undefined}
                    onClick={() => onChange(t.key)}
                >
                    {t.label}
                </button>
            ))}
        </nav>
    )
}

export default TabBar
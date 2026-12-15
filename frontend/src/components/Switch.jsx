// A small on/off switch. It is a real checkbox underneath (so keyboards and screen readers work),
// styled with CSS to look like a switch.
const Switch = ({ checked, onChange, label, disabled = false }) => {
    return (
        <label className="switch">
            <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} aria-label={label} />
            <span />
        </label>
    )
}

export default Switch
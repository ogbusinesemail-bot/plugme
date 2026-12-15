// The floating round + button that sits over the bottom-right of the screen.
// It opens the "what do you want to post?" sheet (handled by the parent).
const AddButton = ({ onClick }) => {
    return (
        <button className="fab" onClick={onClick} aria-label="Add a listing">
            +
        </button>
    )
}

export default AddButton
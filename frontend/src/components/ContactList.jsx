// The list of a SELLER's phone numbers, shown when someone taps "WhatsApp" on their card.
// The first number is always the signup number (it was verified at signup);
// the rest were verified one by one on the creator's own profile page.
const ContactList = ({ user, myNumber }) => {
    // The signup number comes first, then any extra verified numbers
    const numbers = [user.phone, ...(user.numbers || [])]

    return (
        <div className="stack">
            {numbers.map((n) => {
                // 2348012345678 -> 08012345678, the way Nigerians normally write it
                const local = "0" + n.slice(3)
                const waLink = `https://wa.me/${n}?text=${encodeURIComponent(`Hi ${user.name}, I found you on PlugMe`)}`

                return (
                    <div className="row-between" key={n}>
                        <span>{local}{n === myNumber ? " (you)" : ""}</span>
                        {/* target="_blank" opens WhatsApp in a new tab; rel="noopener" is a safety rule */}
                        <a className="wa-btn" href={waLink} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                    </div>
                )
            })}
        </div>
    )
}

export default ContactList
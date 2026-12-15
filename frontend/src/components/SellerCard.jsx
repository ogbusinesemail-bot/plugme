import { Link } from "react-router-dom"

// One card per SELLER on the home page: the seller's photo and name, their first 3 items,
// and "view all" when they have more.
const SellerCard = ({ group, showSection }) => {
    const { seller, items } = group

    const shown = items.slice(0, 3) // at most 3 items on the card

    return (
        <div className="card seller-card">
            {/* The seller's round photo and name; tapping the name opens all their listings */}
            <div className="row-between">
                <div className="seller-id">
                    <div className="avatar round" style={{ backgroundImage: `url(${seller.avatar || ""})` }} />
                    <div>
                        {/* If the user object is known (our own card), link to our profile page */}
                        <Link to={`/seller/${seller.id}`} className="seller-name">{seller.name}</Link>
                        {showSection && <small className="muted">{showSection}</small>}
                    </div>
                </div>

                {/* Public pages never show a phone number - a visitor taps "Contact" and
                    opens a small popup with the verified numbers (the server limits this). */}
                <Link to={`/seller/${seller.id}`} className="wa-btn">Contact</Link>
            </div>

            {/* The items: a row of small image cards */}
            <div className="items-row">
                {shown.map((item) => (
                    <div className="item" key={item._id}>
                        <div className="item-img" style={{ backgroundImage: `url(${item.images[0] || ""})` }} />
                        <small className="item-title">{item.title}</small>
                        {/* 0 = free, null = "contact for price" */}
                        <small className="muted">
                            {item.price === null ? "Contact" : item.price === 0 ? "Free" : `N${item.price.toLocaleString()}`}
                        </small>
                    </div>
                ))}

                {/* "View all" only when there are more than 3 */}
                {items.length > 3 && (
                    <Link to={`/seller/${seller.id}`} className="item view-all-item">
                        <div className="avatar round plus">+{items.length - 3}</div>
                        <small>View all</small>
                    </Link>
                )}
            </div>
        </div>
    )
}

export default SellerCard
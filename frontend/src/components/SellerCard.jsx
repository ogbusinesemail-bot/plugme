import { Link } from "react-router-dom"

// One card per SELLER on the home page: up to 3 rounded item thumbnails,
// then a seller row with circular avatar, bold name, muted category, and a badge.
const SellerCard = ({ group, showSection, variant }) => {
    const { seller, items } = group

    const shown = items.slice(0, 3) // at most 3 thumbnails on the card

    return (
        <div className="card seller-card">
            {/* Thumbnails: tight row, rounded 16px, no border or shadow */}
            <div className="items-row">
                {shown.map((item) => (
                    <Link to={`/seller/${seller.id}`} key={item._id} className="item-thumb" style={{ backgroundImage: `url(${item.images[0] || ""})` }} />
                ))}

                {/* "View all" tile when there are more than 3 */}
                {items.length > 3 && (
                    <Link to={`/seller/${seller.id}`} className="item-thumb view-all">
                        +{items.length - 3}
                    </Link>
                )}
            </div>

            {/* Seller row: circular avatar, name, category label, badge at right */}
            <div className="seller-row">
                <div className="seller-id">
                    <div className="avatar round" style={{ backgroundImage: `url(${seller.avatar || ""})` }} />
                    <div>
                        <Link to={`/seller/${seller.id}`} className="seller-name">{seller.name}</Link>
                        <div className="seller-cat">{showSection || "Seller"}</div>
                    </div>
                </div>
                <span className="seller-badge" aria-hidden="true" />
            </div>
        </div>
    )
}

export default SellerCard

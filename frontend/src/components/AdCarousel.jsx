import { useEffect, useState } from "react"

// Full-width ad banner that rotates every 30 seconds with dots.
const ADS = [
    { brand: "MTN", tagline: "Everywhere you go", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/MTN_Logo.svg/320px-MTN_Logo.svg.png", bg: "#ffcc00", fg: "#000" },
    { brand: "Coca-Cola", tagline: "Taste the feeling", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Coca-Cola_logo.svg/320px-Coca-Cola_logo.svg.png", bg: "#e4002b", fg: "#fff" },
    { brand: "Munch It", tagline: "Snack on", img: "", bg: "#f59e0b", fg: "#1a1a1a" },
    { brand: "Airtel", tagline: "Get connected", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Airtel_logo.svg/320px-Airtel_logo.svg.png", bg: "#e40000", fg: "#fff" },
    { brand: "GTBank", tagline: "Banking made easy", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/GTBank_logo.svg/320px-GTBank_logo.svg.png", bg: "#f26522", fg: "#fff" },
]

const AdCarousel = () => {
    const [i, setI] = useState(0)
    useEffect(() => {
        const t = setInterval(() => setI((n) => (n + 1) % ADS.length), 30000)
        return () => clearInterval(t)
    }, [])
    const ad = ADS[i]
    return (
        <div className="ad-wrap">
            <div className="ad-slide" style={{ background: ad.bg, color: ad.fg }}>
                {ad.img ? (
                    <img src={ad.img} alt={ad.brand} className="ad-img" onError={(e) => { e.currentTarget.style.display = "none" }} />
                ) : (
                    <span className="ad-brand">{ad.brand}</span>
                )}
                <span className="ad-tag">{ad.tagline}</span>
            </div>
            <div className="ad-dots">
                {ADS.map((_, n) => (
                    <button key={n} aria-label={`Ad ${n + 1}`} className={n === i ? "ad-dot active" : "ad-dot"} onClick={() => setI(n)} />
                ))}
            </div>
        </div>
    )
}

export default AdCarousel
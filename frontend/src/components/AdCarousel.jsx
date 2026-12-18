import { useEffect, useState } from "react"

// Full-width ad banner that rotates every 30 seconds with dots.
const ADS = [
    { brand: "MTN", tagline: "Everywhere you go", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ5imm-qSdFrCj7q24KZVBMtkDlvUstnNfzLPnt1AzpGQ&s=10", bg: "#ffcc00", fg: "#000" },
    { brand: "Coca-Cola", tagline: "Taste the feeling", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTGXEDvvh1iOg5sKlwK2l7HR4KwwVJ7joU_LF--AaC3PA&s=10", bg: "#e4002b", fg: "#fff" },
    { brand: "Munch It", tagline: "Snack on", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCh2HRqDtp15UW3fpxoJAAIkuHrcC_wuGfzItJjXTORQ&s=10", bg: "#f59e0b", fg: "#1a1a1a" },
    { brand: "Airtel", tagline: "Get connected", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT4FmOgSlWHyC_xpZ9NMx03G72u4CqveKf0_KhRsz4Xkg&s=10", bg: "#e40000", fg: "#fff" },
    { brand: "GTBank", tagline: "Banking made easy", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ5imm-qSdFrCj7q24KZVBMtkDlvUstnNfzLPnt1AzpGQ&s=10", bg: "#f26522", fg: "#fff" },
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
import { BrowserRouter, Routes, Route } from "react-router-dom"
import Header from "./components/Header"
import PlacePicker from "./components/PlacePicker"
import Home from "./pages/Home"
import Profile from "./pages/Profile"
import Seller from "./pages/Seller"
import Privacy from "./pages/Privacy"
import Terms from "./pages/Terms"
import About from "./pages/About"
import Support from "./pages/Support"

const App = () => {
    return (
        <BrowserRouter>
            {/* These sit outside <Routes>, so they show on every page */}
            <Header />
            <PlacePicker />

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/profile" element={<Profile />} />
                {/* The "view all" page for one seller */}
                <Route path="/seller/:id" element={<Seller />} />
<Route path="/privacy" element={<Privacy />} />
<Route path="/terms" element={<Terms />} />
<Route path="/about" element={<About />} />
<Route path="/support" element={<Support />} />
            </Routes>

                    </BrowserRouter>
    )
}

export default App
import { BrowserRouter, Routes, Route } from "react-router-dom"
import Header from "./components/Header"
import PlacePicker from "./components/PlacePicker"
import BottomNav from "./components/BottomNav"
import Home from "./pages/Home"
import Profile from "./pages/Profile"
import Seller from "./pages/Seller"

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
            </Routes>

            <BottomNav />
        </BrowserRouter>
    )
}

export default App
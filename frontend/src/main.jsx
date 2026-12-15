import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.jsx"
import { PlaceProvider } from "./context/PlaceContext.jsx"
import { AuthProvider } from "./context/AuthContext.jsx"

createRoot(document.getElementById("root")).render(
    <StrictMode>
        {/* PlaceProvider: everyone can read the chosen state.
            AuthProvider: everyone can read who is logged in. */}
        <PlaceProvider>
            <AuthProvider>
                <App />
            </AuthProvider>
        </PlaceProvider>
    </StrictMode>
)
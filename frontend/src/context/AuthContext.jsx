import { createContext, useContext, useState, useEffect } from "react"
import API from "../api"

// Who is logged in? The token (a signed string from the server) is saved in the browser
// (localStorage), so a refresh doesn't log the creator out.
const KEY = "plugme_token"

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
    // Read the saved token once. Pass a function to useState so it runs only on the first render.
    const [token, setToken] = useState(() => localStorage.getItem(KEY) || "")

    // user = the full profile of the logged-in creator. null means "nobody logged in"
    // (or "still loading, wait").
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(Boolean(token))

    // When the app starts with a saved token, ask the server WHO it belongs to.
    // If the token is old or fake, the server says 401 and we clean up.
    useEffect(() => {
        if (!token) return

        API.get("/user/me")
            .then((res) => setUser(res.data))
            .catch(() => {
                setToken("")
                localStorage.removeItem(KEY)
            })
            .finally(() => setLoading(false))
    }, [token])

    // Called after a successful signup or login: save the token, keep the user.
    const login = (newToken, newUser) => {
        localStorage.setItem(KEY, newToken)
        setToken(newToken)
        setUser(newUser)
    }

    // Called on "logout": forget everything, locally and on the server's eyes only
    // (the token simply stops being sent).
    const logout = () => {
        localStorage.removeItem(KEY)
        setToken("")
        setUser(null)
    }

    const value = { token, user, loading, login, logout, setUser }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// A custom hook so components write useAuth() instead of useContext(AuthContext)
export const useAuth = () => useContext(AuthContext)
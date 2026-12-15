import { useState, useEffect } from "react"
import API from "../api"

// We keep the request in a variable OUTSIDE the hook. The first component that needs the data
// starts the request, and every other component reuses the same one, so the list of states and
// the tabs are downloaded once, not once per component.
let request = null

const loadMeta = () => {
    if (!request) {
        request = API.get("/meta")
            .then((res) => res.data)
            .catch((err) => {
                request = null // allow a retry next time instead of caching the failure
                throw err
            })
    }
    return request
}

// A custom hook: a function starting with "use" that packages state + effect so many
// components can reuse it. It returns the states and the 7 tabs.
export const useMeta = () => {
    const [data, setData] = useState(null)
    const [error, setError] = useState("")

    useEffect(() => {
        loadMeta()
            .then(setData)
            .catch(() => setError("Could not load data. Is the server running?"))
    }, [])

    return {
        states: data?.states || [],
        sections: data?.sections || {},
        levels: data?.levels || [],
        loading: !data && !error,
        error,
    }
}
// Runs when no route matched. Sends JSON instead of Express's default HTML page.
export const notFound = (req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

// Express knows this is an error handler because it has FOUR parameters.
// It catches errors thrown outside our try/catch blocks.
export const errorHandler = (err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Invalid JSON in request body" })
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ message: "Request is too large" })
    }

    // Log the real error for US, but never send details to the user.
    // Stack traces reveal file paths and library versions, which help attackers.
    console.error(err)
    res.status(500).json({ message: "Something went wrong" })
}
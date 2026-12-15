import mongoose from "mongoose"

// Connects the app to MongoDB. "async" because connecting takes time, and we await it.
const connectDB = async () => {
    try {
        const con = await mongoose.connect(process.env.MONGODB_URI)
        console.log(`Database Connected: ${con.connection.host} / ${con.connection.name}`)
    } catch (err) {
        console.log(`Connection Failed: ${err.message}`)
        // Stop the app: it is useless without a database
        process.exit(1)
    }
}

export default connectDB
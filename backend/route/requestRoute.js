import express from "express"
import { protect } from "../middleware/auth.js"
import { getRequests, createRequest } from "../controller/requestController.js"

const router = express.Router()
router.get("/", getRequests)
router.post("/", protect, createRequest)
export default router
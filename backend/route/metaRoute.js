import express from "express"
import { getMeta } from "../controller/metaController.js"

const router = express.Router()

router.get("/", getMeta)   // GET /api/meta

export default router
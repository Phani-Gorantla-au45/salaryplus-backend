import express from "express";
import { adminAuth } from "../../../middlewares/adminAuth.middleware.js";
import { adminGetMandate } from "../../../controllers/mf/mandate/mandate.controller.js";

const router = express.Router();

router.get("/:fpMandateId", adminAuth, adminGetMandate);

export default router;

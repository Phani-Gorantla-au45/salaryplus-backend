import express from "express";
import { adminAuth } from "../../../middlewares/adminAuth.middleware.js";
import {
  getTransactionListReport,
  getPurchaseListReport,
  getRedemptionListReport,
  getRedemptionById,
  adminForceConfirmRedemption,
} from "../../../controllers/mf/admin/listReports.controller.js";

const router = express.Router();

router.get("/transactions",          adminAuth, getTransactionListReport);
router.get("/purchases",             adminAuth, getPurchaseListReport);
router.get("/redemptions",           adminAuth, getRedemptionListReport);
router.get("/redemptions/:fpRedemptionId",         adminAuth, getRedemptionById);
router.post("/redemptions/:fpRedemptionId/confirm", adminAuth, adminForceConfirmRedemption);

export default router;

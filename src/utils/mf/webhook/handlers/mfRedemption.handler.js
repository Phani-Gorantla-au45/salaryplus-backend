import MfRedemption from "../../../../models/mf/redemption/mfRedemption.model.js";
import { patchFpRedemption, requiresOtpInCreate } from "../../redemption/redemption.utils.js";
import { resolveUserEmail, resolveUserName, sendRedemptionSuccessEmail } from "../notification.utils.js";

const EVENT_TO_STATE = {
  "mf_redemption.created":    "created",
  "mf_redemption.pending":    "pending",
  "mf_redemption.confirmed":  "confirmed",
  "mf_redemption.submitted":  "submitted",
  "mf_redemption.successful": "successful",
  "mf_redemption.failed":     "failed",
  "mf_redemption.cancelled":  "cancelled",
  "mf_redemption.reversed":   "reversed",
};

// Only send email for successful — no failure emails
const SEND_EMAIL_ON = new Set(["mf_redemption.successful"]);

export const handleMfRedemptionEvent = async (eventType, fpObject) => {
  const fpRedemptionId = fpObject.id;
  const newState       = EVENT_TO_STATE[eventType];

  if (!newState || !fpRedemptionId) return;

  const redemption = await MfRedemption.findOneAndUpdate(
    { fpRedemptionId },
    { $set: { fpState: newState } },
    { new: true }
  );

  if (!redemption) {
    console.warn(`[REDEMPTION HANDLER] MfRedemption not found for id: ${fpRedemptionId}`);
    return;
  }

  // UTI/Axis/Nippon: OTP is in CREATE, but PATCH to confirmed must wait until state=pending.
  // Auto-confirm when FP signals the order is pending and consent was already given at create time.
  if (
    eventType === "mf_redemption.pending" &&
    redemption.redemptionMode === "instant" &&
    redemption.consentGiven &&
    requiresOtpInCreate(redemption.isin)
  ) {
    console.log(`[REDEMPTION HANDLER] ⚡ Auto-confirming OTP-in-create order ${fpRedemptionId} isin=${redemption.isin}`);
    try {
      const fpData = await patchFpRedemption({ id: fpRedemptionId, state: "confirmed" });
      await MfRedemption.updateOne(
        { fpRedemptionId },
        { $set: { fpState: fpData.state ?? "confirmed" } }
      );
      console.log(`[REDEMPTION HANDLER] ✅ Auto-confirmed ${fpRedemptionId} → state=${fpData.state}`);
    } catch (err) {
      console.error(`[REDEMPTION HANDLER] ❌ Auto-confirm PATCH failed for ${fpRedemptionId}:`, err.message);
    }
    return;
  }

  if (!SEND_EMAIL_ON.has(eventType)) return;

  const [email, name] = await Promise.all([
    resolveUserEmail(redemption.uniqueId),
    resolveUserName(redemption.uniqueId),
  ]);

  if (!email) return;

  await sendRedemptionSuccessEmail({
    to:         email,
    name,
    amount:     redemption.amount,
    schemeName: redemption.schemeName ?? null,
  });
};

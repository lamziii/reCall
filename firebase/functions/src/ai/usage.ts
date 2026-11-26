// Monthly Recall AI allowance, shared by every user-triggered AI call (Recall AI answers, Enhance
// notes). Usage is a per-month counter on the workspace doc: workspaces/{id}.ai_usage["YYYY-MM"].
// A call on a deeper tier counts as more than one (see MODEL_TIERS.questionWeight).
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";

// Included Recall AI questions per calendar month, per plan. Mirrors data/plans.ts (functions can't
// import frontend code). Extra questions bought from the Usage page land in `bonus_ai_questions`.
export const AI_QUESTION_LIMITS: Record<string, number> = { pro: 100, teams: 200 };

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export interface AiAllowance {
  limit: number;
  used: number;
  month: string;
}

/** The workspace's allowance for this month, from its doc data. */
export function allowanceFor(ws: Record<string, any>): AiAllowance {
  const plan = ws.plan === "teams" ? "teams" : "pro";
  const month = monthKey();
  return {
    limit: (AI_QUESTION_LIMITS[plan] ?? AI_QUESTION_LIMITS.pro) + (Number(ws.bonus_ai_questions) || 0),
    used: Number(ws.ai_usage?.[month]) || 0,
    month,
  };
}

/** Records `weight` questions against this month (best-effort; never fails the caller). */
export async function recordAiUsage(workspaceRef: DocumentReference, month: string, weight: number): Promise<void> {
  await workspaceRef
    .update({ [`ai_usage.${month}`]: FieldValue.increment(weight), updated_at: FieldValue.serverTimestamp() })
    .catch(() => {});
}

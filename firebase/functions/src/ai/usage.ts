import { FieldValue, type Firestore } from 'firebase-admin/firestore';

const INCLUDED_QUESTIONS: Record<string, number> = { pro: 100, teams: 200 };
function count(value: unknown): number {
  if (value == null) return 0;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Invalid stored AI quota');
  return value;
}

/** Reserve before provider work; concurrent requests cannot spend the same remaining question. */
export async function reserveAiQuestion(db: Firestore, workspaceId: string, uid: string, month: string) {
  const workspace = db.doc(`workspaces/${workspaceId}`);
  return db.runTransaction(async (tx) => {
    const [member, snapshot] = await Promise.all([tx.get(workspace.collection('members').doc(uid)), tx.get(workspace)]);
    if (!member.exists || !snapshot.exists) return { status: 'forbidden' } as const;
    const data = snapshot.data()!;
    const used = count(data.ai_usage?.[month]);
    const bonus = count(data.bonus_ai_questions);
    const included = INCLUDED_QUESTIONS[data.plan === 'teams' ? 'teams' : 'pro'];
    if (used >= included + bonus) return { status: 'exhausted' } as const;
    tx.update(workspace, {
      [`ai_usage.${month}`]: used + 1,
      updated_at: FieldValue.serverTimestamp(),
    });
    return { status: 'reserved' } as const;
  });
}

/** Refund a failed/refused generation. The caller invokes this once for its reservation. */
export async function refundAiQuestion(db: Firestore, workspaceId: string, month: string) {
  const workspace = db.doc(`workspaces/${workspaceId}`);
  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(workspace);
    if (!snapshot.exists) return;
    const data = snapshot.data()!;
    tx.update(workspace, {
      [`ai_usage.${month}`]: Math.max(0, count(data.ai_usage?.[month]) - 1),
      updated_at: FieldValue.serverTimestamp(),
    });
  });
}

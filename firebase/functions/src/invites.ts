import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { getAuth } from "firebase-admin/auth";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./admin";
import { isDocumentId } from "./validation";

/**
 * Email-delivery boundary for workspace invitations.
 *
 * When an invite is created in `workspace_invites/{inviteId}`, this trigger fires. Recall does NOT
 * have a transactional email provider wired up yet, so today this ONLY logs — it does not send an
 * email, and the client is careful never to claim an email was sent (it says "Invitation created").
 *
 * To enable real delivery, add a provider (SendGrid / Resend / Postmark) here: read the invite
 * fields, render an accept link (e.g. https://<app>/join?invite={inviteId}), and send. Keep the
 * provider API key in Secret Manager / functions env — never in the client. See
 * docs/AUTHENTICATION.md → "Invitation email delivery".
 */
export const onInviteCreated = onDocumentCreated("workspace_invites/{inviteId}", async (event) => {
  const snap = event.data;
  if (!snap) return;
  const data = snap.data();
  if (data.status !== "pending") return;

  // TODO(email-provider): replace this log with a real send once a provider is configured.
  logger.info("workspace invite created — email delivery not configured (persisted only)", {
    inviteId: event.params.inviteId,
    workspace_id: data.workspace_id,
    role: data.role,
    // Do not log the invitee's raw email at info level in production; id + workspace suffice.
  });
});

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function sendError(res: any, status: number, message: string) {
  res.set(CORS_HEADERS).status(status).json({ error: message });
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * POST /acceptInvite { invite_id }
 *
 * The trusted transaction firestore.rules reserves `status: 'accepted'` for (see the `update` rule
 * on workspace_invites) — no client can perform any of this directly. Requires
 * Authorization: Bearer <Firebase ID token>. On success: writes workspaces/{ws}/members/{uid},
 * reconciles the invitee's `people` record (links user_id onto an existing external Person with a
 * matching email, or creates a new active one), and marks the invite accepted.
 *
 * Security: the caller's token must be email_verified and match the invite's normalized_email
 * exactly — an invite can only ever be accepted by the person it was actually sent to.
 */
export const acceptInvite = onRequest(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.set(CORS_HEADERS).status(204).send("");
    return;
  }
  if (req.method !== "POST") {
    sendError(res, 405, "Method not allowed — use POST.");
    return;
  }

  const { invite_id } = req.body ?? {};
  if (!isDocumentId(invite_id)) {
    sendError(res, 400, "Request body must include invite_id.");
    return;
  }

  const authHeader = req.headers.authorization ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null;
  if (!idToken) {
    sendError(res, 401, "Missing Authorization: Bearer <token> header.");
    return;
  }

  let uid: string;
  let email: string | undefined;
  let displayName: string | undefined;
  let emailVerified: boolean;
  try {
    const decoded = await getAuth().verifyIdToken(idToken, true);
    uid = decoded.uid;
    email = decoded.email;
    displayName = decoded.name;
    emailVerified = decoded.email_verified === true;
  } catch {
    sendError(res, 401, "Invalid or expired auth token.");
    return;
  }

  if (!email || !emailVerified) {
    sendError(res, 403, "Your email must be verified to accept an invitation.");
    return;
  }

  const inviteRef = db.doc(`workspace_invites/${invite_id}`);
  const inviteSnap = await inviteRef.get();
  if (!inviteSnap.exists) {
    sendError(res, 404, "Invitation not found.");
    return;
  }
  const invite = inviteSnap.data()!;
  const normalized = normalizeEmail(email);

  if (invite.normalized_email !== normalized) {
    sendError(res, 403, "This invitation was sent to a different email address.");
    return;
  }
  if (invite.status === "accepted") {
    // Idempotent for the SAME caller re-submitting (e.g. a double-click); anyone else is a conflict.
    if (invite.accepted_by_user_id === uid) {
      res.set(CORS_HEADERS).status(200).json({ workspace_id: invite.workspace_id });
      return;
    }
    sendError(res, 409, "This invitation has already been accepted.");
    return;
  }
  if (invite.status !== "pending") {
    sendError(res, 409, `This invitation is ${invite.status} and can no longer be accepted.`);
    return;
  }
  const expiresAtMs: number | undefined = invite.expires_at?.toMillis?.();
  if (typeof expiresAtMs === "number" && expiresAtMs < Date.now()) {
    await inviteRef.update({ status: "expired", updated_at: FieldValue.serverTimestamp() }).catch(() => {});
    sendError(res, 410, "This invitation has expired.");
    return;
  }

  const workspaceId = invite.workspace_id as string;
  const role = invite.role as string;

  // Identity-reconciliation candidate, read outside the transaction; re-verified inside it so a
  // concurrent accept for the same email can't race past the null-user_id check below.
  const existingPersonQuery = await db
    .collection("people")
    .where("workspace_id", "==", workspaceId)
    .where("normalized_email", "==", normalized)
    .limit(1)
    .get();
  const existingPersonRef = existingPersonQuery.empty ? null : existingPersonQuery.docs[0].ref;

  let personId: string;
  try {
    personId = await db.runTransaction(async (tx) => {
      const memberRef = db.doc(`workspaces/${workspaceId}/members/${uid}`);
      const [freshInviteSnap, memberSnap, existingPersonSnap] = await Promise.all([
        tx.get(inviteRef),
        tx.get(memberRef),
        existingPersonRef ? tx.get(existingPersonRef) : Promise.resolve(null),
      ]);

      const freshInvite = freshInviteSnap.data();
      if (!freshInvite || freshInvite.status !== "pending") {
        throw new Error("INVITE_NOT_PENDING");
      }

      if (!memberSnap.exists) {
        tx.set(memberRef, { role, created_at: FieldValue.serverTimestamp() });
      }

      let resolvedPersonId: string;
      if (existingPersonRef && existingPersonSnap?.exists && !existingPersonSnap.data()?.user_id) {
        resolvedPersonId = existingPersonRef.id;
        tx.update(existingPersonRef, {
          user_id: uid,
          status: "active",
          updated_at: FieldValue.serverTimestamp(),
        });
      } else {
        const newPersonRef = db.collection("people").doc();
        resolvedPersonId = newPersonRef.id;
        tx.set(newPersonRef, {
          workspace_id: workspaceId,
          display_name: displayName || email,
          email: email,
          normalized_email: normalized,
          title: null,
          organization: null,
          avatar_url: null,
          user_id: uid,
          status: "active",
          created_by: uid,
          created_at: FieldValue.serverTimestamp(),
          updated_at: FieldValue.serverTimestamp(),
        });
      }

      tx.update(inviteRef, {
        status: "accepted",
        accepted_by_user_id: uid,
        accepted_at: FieldValue.serverTimestamp(),
        updated_at: FieldValue.serverTimestamp(),
      });

      return resolvedPersonId;
    });
  } catch (err) {
    if (err instanceof Error && err.message === "INVITE_NOT_PENDING") {
      sendError(res, 409, "This invitation is no longer pending.");
      return;
    }
    logger.error("acceptInvite transaction failed", { invite_id, error: String(err) });
    sendError(res, 500, "Couldn't accept this invitation. Please try again.");
    return;
  }

  res.set(CORS_HEADERS).status(200).json({ workspace_id: workspaceId, person_id: personId, role });
});

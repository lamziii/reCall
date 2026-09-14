// Local-only browser fixture. Never points at a real Firebase project.
const project = 'demo-recall-readiness'
const email = 'readiness@example.test'
const password = 'Recall-test-2026!'
const auth = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
}).then((response) => response.json())
let uid = auth.localId
if (!uid) {
  const signedIn = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
  }).then((response) => response.json())
  uid = signedIn.localId
}
if (!uid) throw new Error('Local Auth emulator fixture creation failed')
const workspace = `ws-${uid}`
function field(value) {
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') return { integerValue: String(value) }
  if (value === null) return { nullValue: null }
  return { stringValue: value }
}
for (const [path, values] of [
  [`users/${uid}`, { uid, email, display_name: 'Readiness Test', workspace_id: workspace, role: 'owner', onboarding_completed: true, onboarding_status: 'completed', tutorial_completed: true }],
  [`workspaces/${workspace}`, { owner_id: uid, name: 'Readiness Test Workspace', plan: 'pro', onboarding_completed: true }],
  [`workspaces/${workspace}/members/${uid}`, { role: 'owner' }],
]) {
  const response = await fetch(`http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents/${path}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, field(value)])) }),
  })
  if (!response.ok) throw new Error(`Local fixture write failed: ${response.status}`)
}
console.log(`Local browser fixture ready: ${email} / ${password}`)

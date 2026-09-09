// Remembers a company invite token across the sign-in / sign-up hop, so an
// invited person lands back on their invitation after creating an account.
const KEY = "vw_pending_org_invite";

export function rememberInvite(token: string) {
  try {
    window.localStorage.setItem(KEY, token);
  } catch {
    // storage unavailable — the link still works when already signed in
  }
}

export function readInvite(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearInvite() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

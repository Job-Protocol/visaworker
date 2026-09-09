// Remembers a strategy-call claim token across the sign-in / sign-up hop, so
// the case someone was promised on the call is prefilled when they land back.
const KEY = "vw_pending_call_claim";

export function rememberClaim(token: string) {
  try {
    window.localStorage.setItem(KEY, token);
  } catch {
    // storage unavailable — the flow still works, just without the prefill
  }
}

export function readClaim(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("claim");
    if (fromUrl) {
      window.localStorage.setItem(KEY, fromUrl);
      return fromUrl;
    }
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearClaim() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

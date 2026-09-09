/**
 * Send the browser to a Stripe Checkout URL.
 *
 * Stripe refuses to render inside an iframe, so when we're framed (the Lovable
 * preview, or any embed) we escape to the top window and fall back to a new tab
 * if the parent frame is cross-origin and blocks us.
 */
export function goToCheckout(url: string) {
  if (typeof window === "undefined") return;
  const framed = window.top !== window.self;
  if (!framed) {
    window.location.href = url;
    return;
  }
  try {
    window.top!.location.href = url;
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

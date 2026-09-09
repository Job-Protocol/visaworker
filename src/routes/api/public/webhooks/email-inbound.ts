// Inbound replies to account-manager emails (Resend inbound → this endpoint).
// Signature is verified inside the handler before anything is read.
import { createFileRoute } from "@tanstack/react-router";

import { handleInboundEmail } from "@/ee/server";

export const Route = createFileRoute("/api/public/webhooks/email-inbound")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await handleInboundEmail(request);
        } catch (e) {
          console.error("[email-inbound] handler failed", e);
          // Always 200 so the provider stops retrying a message we cannot process.
          return new Response(JSON.stringify({ ignored: true, reason: "error" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});

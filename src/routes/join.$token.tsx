import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { acceptOrgInvite } from "@/ee";
import { rememberInvite, clearInvite } from "@/lib/pending-invite";

export const Route = createFileRoute("/join/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Accept your invitation — visaworker.ai" },
      {
        name: "description",
        content: "Accept your company's invitation and open your visa petition workspace.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Accept your invitation — visaworker.ai" },
      { property: "og:description", content: "Your company is covering your visa petition." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const accept = useServerFn(acceptOrgInvite);

  const [state, setState] = useState<"checking" | "signedOut" | "joining" | "done" | "error">(
    "checking",
  );
  const [orgName, setOrgName] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      rememberInvite(token);
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!data.user) {
        setState("signedOut");
        return;
      }
      setState("joining");
      try {
        const res = await accept({ data: { token } });
        if (cancelled) return;
        clearInvite();
        setOrgName(res.orgName);
        setUnlocked(res.unlocked);
        setState("done");
      } catch (e) {
        if (cancelled) return;
        clearInvite();
        setMessage(e instanceof Error ? e.message : "Something went wrong.");
        setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, accept]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-md border border-border bg-parchment p-10 text-center shadow-plate">
        {state === "checking" || state === "joining" ? (
          <p className="text-sm text-muted-foreground">Opening your invitation…</p>
        ) : state === "signedOut" ? (
          <>
            <p className="eyebrow text-crimson">Invitation</p>
            <h1 className="mt-3 font-serif text-3xl leading-tight text-navy">
              Your petition is covered.
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Create your account or sign in, and your company's invitation is applied
              automatically.
            </p>
            <Button asChild className="mt-7 w-full">
              <Link to="/auth">Continue</Link>
            </Button>
          </>
        ) : state === "done" ? (
          <>
            <p className="eyebrow text-crimson">Welcome</p>
            <h1 className="mt-3 font-serif text-3xl leading-tight text-navy">
              You're in{orgName ? `, with ${orgName}` : ""}.
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {unlocked
                ? "Your case is unlocked and paid for. Pick up where you left off."
                : "Start a case and it's covered by your company."}
            </p>
            <Button className="mt-7 w-full" onClick={() => navigate({ to: "/projects" })}>
              Go to your petitions
            </Button>
          </>
        ) : (
          <>
            <p className="eyebrow text-crimson">Invitation</p>
            <h1 className="mt-3 font-serif text-3xl leading-tight text-navy">
              We couldn't use this link.
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">{message}</p>
            <Button asChild variant="outline" className="mt-7 w-full">
              <Link to="/projects">Go to your petitions</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { redeemOrgCode } from "@/ee";

/**
 * Small "my company is paying" box: the employee types the join code their
 * employer gave them and their newest unpaid case unlocks.
 */
export function JoinCompanyBox({ projectId }: { projectId?: string }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const redeem = useServerFn(redeemOrgCode);
  const qc = useQueryClient();

  const m = useMutation({
    mutationFn: () =>
      redeem({ data: { code: code.trim(), ...(projectId ? { projectId } : {}) } }),
    onSuccess: (res) => {
      if (res.unlocked) {
        toast.success(`${res.orgName} is covering this case.`);
      } else {
        toast.success(`You've joined ${res.orgName}. Start a case and it's covered.`);
      }
      setCode("");
      setOpen(false);
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-muted-foreground underline decoration-border hover:text-crimson"
      >
        My company is paying — enter a join code
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="COMPANY CODE"
        className="h-9 w-44 font-mono tracking-widest"
      />
      <Button size="sm" onClick={() => m.mutate()} disabled={m.isPending || code.trim().length < 4}>
        {m.isPending ? "Checking…" : "Unlock"}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </div>
  );
}

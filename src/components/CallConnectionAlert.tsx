import { useState } from "react";
import { useStore } from "zustand";
import { ConnectivityBanner } from "@/components/ConnectivityBanner";
import { useMiddleware } from "@/middleware/react/hooks";
import { useDebugInfo } from "@/providers/DebugProvider";

/**
 * Só a falha do ICE vira aviso. Os outros problemas aparecem também em chamada que funciona:
 * o FreeSWITCH tem IP público e dispensa o STUN, e `SYMMETRIC_NAT_SUSPECTED` sai em toda
 * chamada de saída que toca por mais de 10 s. Esses ficam só no diagnóstico.
 */
export function CallConnectionAlert() {
  const { store } = useMiddleware();
  const { recentIssues } = useDebugInfo();
  const callId = useStore(store, (s) => s.active?.id);
  const [dismissedCallId, setDismissedCallId] = useState<string | null>(null);

  const failed = recentIssues.some((r) => r.callId === callId && r.issue === "ICE_CONNECTION_FAILED");
  if (!callId || !failed || dismissedCallId === callId) return null;

  return (
    <ConnectivityBanner
      issue="ICE_CONNECTION_FAILED"
      onDismiss={() => setDismissedCallId(callId)}
      onOpenDebug={() => store.getState().setDiagnosticsCallId(callId)}
    />
  );
}

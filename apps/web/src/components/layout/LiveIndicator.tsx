"use client";

import { StatusDot, type Tone } from "@/components/ui/StatusDot";
import { useLiveSocket } from "@/lib/useLiveSocket";

const LABEL = { open: "Live channel connected", connecting: "Connecting…", closed: "Live channel offline" } as const;
const TONE: Record<keyof typeof LABEL, Tone> = { open: "ok", connecting: "warn", closed: "error" };

export function LiveIndicator() {
  const conn = useLiveSocket();
  return (
    <div className="flex items-center gap-2 text-xs text-ns-muted" aria-live="polite">
      <StatusDot tone={TONE[conn.status]} label={LABEL[conn.status]} />
      <span>{LABEL[conn.status]}</span>
      {conn.status === "closed" && conn.reconnectAttempt > 0 && (
        <span className="text-ns-faint">(retrying)</span>
      )}
    </div>
  );
}

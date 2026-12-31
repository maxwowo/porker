import { cn } from "../lib/cn";
import { Pill } from "./Pill";

export type ConnectionStatus = "connecting" | "open" | "reconnecting" | "closed";

interface StatusStyle {
  label: string;
  dot: string;
  pulsing?: boolean;
}

const statuses: Record<ConnectionStatus, StatusStyle> = {
  connecting: { label: "Connecting", dot: "bg-warn", pulsing: true },
  open: { label: "Live", dot: "bg-good" },
  reconnecting: { label: "Reconnecting", dot: "bg-warn", pulsing: true },
  closed: { label: "Offline", dot: "bg-danger" },
};

export function StatusPill({
  status,
  className,
}: {
  status: ConnectionStatus;
  className?: string;
}) {
  const { label, dot, pulsing } = statuses[status];

  return (
    <Pill aria-live="polite" className={className}>
      <span className="relative flex size-2">
        {pulsing || status === "open" ? (
          <span
            className={cn(
              "absolute inset-0 rounded-full opacity-60",
              dot,
              pulsing ? "animate-ping" : "animate-pulse",
            )}
          />
        ) : null}
        <span className={cn("relative size-2 rounded-full", dot)} />
      </span>
      {label}
    </Pill>
  );
}

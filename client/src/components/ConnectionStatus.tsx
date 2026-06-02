interface Props {
  status: "connecting" | "connected" | "disconnected" | "error";
}

const STATUS_CONFIG = {
  connected: { dot: "bg-green-400", label: "Live", pulse: true },
  connecting: { dot: "bg-yellow-400", label: "Connecting…", pulse: true },
  disconnected: { dot: "bg-gray-400", label: "Reconnecting…", pulse: false },
  error: { dot: "bg-red-500", label: "Connection Error", pulse: false },
};

export default function ConnectionStatus({ status }: Props) {
  const cfg = STATUS_CONFIG[status];
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 backdrop-blur border border-slate-700 text-xs font-medium">
      <span className="relative flex h-2 w-2">
        {cfg.pulse && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cfg.dot} opacity-75`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${cfg.dot}`} />
      </span>
      <span className="text-slate-300">{cfg.label}</span>
    </div>
  );
}

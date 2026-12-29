import { ChevronDown, Loader2 } from "lucide-react";

export default function RecoveryStatusSelect({ status, onChange, disabled = false, recordLabel = "record" }) {
  const normalized = status === "Completed" ? "Completed" : "Pending";
  const isCompleted = normalized === "Completed";

  return (
    <span
      className={`status-select-wrap ${isCompleted ? "status-completed" : "status-pending"} ${disabled ? "is-updating" : ""}`}
      title="Change account recovery status"
    >
      <span className="status-badge-dot" aria-hidden="true" />
      <select
        className="status-select"
        value={normalized}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value;
          if (next !== normalized) onChange?.(next);
        }}
        aria-label={`Account recovery status for ${recordLabel}`}
      >
        <option value="Pending">Pending</option>
        <option value="Completed">Completed</option>
      </select>
      {disabled ? (
        <Loader2 size={11} className="status-select-chevron spin" aria-hidden="true" />
      ) : (
        <ChevronDown size={11} className="status-select-chevron" aria-hidden="true" />
      )}
    </span>
  );
}

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => onClose?.(), 3200);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  const Icon = type === "error" ? AlertCircle : CheckCircle2;

  return (
    <div className={`toast toast-${type}`} role="status">
      <Icon size={18} />
      <span>{message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

const DEFAULT_DURATION_MS = 4200;

let counter = 0;
const nextId = () => {
  counter += 1;
  return `toast-${Date.now()}-${counter}`;
};

function ToastItem({ toast, onDismiss }) {
  const Icon = {
    success: CheckCircle2,
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
  }[toast.variant] || Info;

  return (
    <div className={`toast toast-${toast.variant}`} role={toast.variant === 'error' ? 'alert' : 'status'}>
      <Icon size={18} className="toast-icon" />
      <div className="toast-body">
        {toast.title ? <div className="toast-title">{toast.title}</div> : null}
        {toast.message ? <div className="toast-message">{toast.message}</div> : null}
      </div>
      <button type="button" className="toast-dismiss" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>
        <X size={14} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const show = useCallback((input) => {
    const toast = {
      id: nextId(),
      variant: 'info',
      duration: DEFAULT_DURATION_MS,
      ...(typeof input === 'string' ? { message: input } : input),
    };

    setToasts((current) => [...current, toast]);

    if (toast.duration > 0) {
      const timer = setTimeout(() => dismiss(toast.id), toast.duration);
      timersRef.current.set(toast.id, timer);
    }

    return toast.id;
  }, [dismiss]);

  // Convenience helpers
  const success = useCallback((message, opts) => show({ ...opts, message, variant: 'success' }), [show]);
  const error = useCallback((message, opts) => show({ ...opts, message, variant: 'error' }), [show]);
  const warning = useCallback((message, opts) => show({ ...opts, message, variant: 'warning' }), [show]);
  const info = useCallback((message, opts) => show({ ...opts, message, variant: 'info' }), [show]);

  // Clean up any pending timers on unmount.
  useEffect(() => () => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
  }, []);

  const value = useMemo(() => ({ show, success, error, warning, info, dismiss }), [show, success, error, warning, info, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return ctx;
}

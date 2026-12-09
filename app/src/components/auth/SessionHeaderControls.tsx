import { useState } from 'react';
import { LogOut, Loader2 } from 'lucide-react';

export default function SessionHeaderControls() {
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Network errors on logout are non-fatal: the user is sent back to the entry page regardless.
    } finally {
      window.location.href = '/';
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loggingOut}
      className="w-11 h-11 inline-flex items-center justify-center rounded-xl border border-line bg-surface text-subtle hover:text-navy hover:border-navy/30 transition-colors disabled:opacity-50"
      title="إنهاء الجلسة والعودة لصفحة الدخول"
      aria-label="إنهاء الجلسة والعودة لصفحة الدخول"
    >
      {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <LogOut className="w-4 h-4" aria-hidden="true" />}
    </button>
  );
}

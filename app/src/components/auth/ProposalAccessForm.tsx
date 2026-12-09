import { useState, type FormEvent } from 'react';
import { Lock, ArrowLeft, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';

interface ProposalAccessFormProps {
  onSuccess?: () => void;
  targetRole?: 'proposal' | 'lab';
}

/**
 * Opens a signed session for the requested area via /api/auth/login.
 * The project showcase ("proposal" role) is passwordless by design; the lab
 * keeps its own independent access code. Auth logic is unchanged from the
 * original implementation — only labels and styling differ.
 */
export default function ProposalAccessForm({ onSuccess, targetRole = 'proposal' }: ProposalAccessFormProps) {
  const [accessCode, setAccessCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLab = targetRole === 'lab';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isLab && !accessCode.trim()) {
      setError('يرجى إدخال رمز الدخول');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isLab ? { code: accessCode.trim(), role: 'lab' } : { role: 'proposal' }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.href = isLab ? '/lab' : '/proposal';
        }
      } else {
        setError(
          data.error ||
            (isLab ? 'رمز الدخول غير صحيح أو غير مصرح له.' : 'تعذر فتح عرض المشروع. يرجى المحاولة لاحقًا.'),
        );
      }
    } catch {
      setError(isLab ? 'تعذر التحقق من رمز الدخول. يرجى المحاولة لاحقًا.' : 'تعذر فتح عرض المشروع. يرجى المحاولة لاحقًا.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="space-y-4">
        {isLab && (
          <div>
            <label htmlFor="access-code" className="block text-sm font-bold text-navy mb-2 text-right">
              رمز الدخول الفني:
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                <Lock className="w-4 h-4 text-teal" aria-hidden="true" />
              </div>
              <input
                id="access-code"
                name="access-code"
                type={showPassword ? 'text' : 'password'}
                autoComplete="off"
                value={accessCode}
                onChange={(event) => {
                  setAccessCode(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="أدخل رمز الدخول"
                className="field !pr-10 !pl-11 text-right"
                disabled={loading}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'إخفاء رمز الدخول' : 'إظهار رمز الدخول'}
                className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-subtle hover:text-teal"
              >
                {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-2 p-3 rounded-xl border border-red-300 bg-red-50 text-red-800 text-sm text-right">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{isLab ? 'جارٍ التحقق من الصلاحية…' : 'جارٍ فتح العرض…'}</span>
            </>
          ) : (
            <>
              <span>{isLab ? 'الدخول إلى المختبر الفني' : 'الدخول إلى عرض المشروع'}</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

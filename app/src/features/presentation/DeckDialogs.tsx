import { useState, type FormEvent, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { SLIDE_COUNT, stepCount, thumbSrc } from './deck';

interface ShellProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description: string;
  readonly wide?: boolean;
  readonly children: ReactNode;
}

/** Dialog above every deck layer (the show overlay sits at z-[90]). */
function DeckDialog({ open, onOpenChange, title, description, wide = false, children }: ShellProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[120] bg-[#06121F]/80" />
        <DialogPrimitive.Content
          data-deck-modal=""
          dir="rtl"
          className={`fixed inset-0 z-[121] m-auto h-fit w-[calc(100vw-2rem)] ${
            wide ? 'max-w-6xl' : 'max-w-sm'
          } max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-white/10 bg-[#102A43] p-5 sm:p-6 text-white shadow-2xl focus:outline-none`}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="text-lg font-bold">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-sm text-white/70">{description}</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close className="deck-icon-btn" aria-label="إغلاق">
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

interface OverviewProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly current: number;
  readonly onSelect: (slide: number) => void;
}

/** Grid of all 44 slides for jumping anywhere quickly. */
export function OverviewDialog({ open, onOpenChange, current, onSelect }: OverviewProps) {
  return (
    <DeckDialog open={open} onOpenChange={onOpenChange} wide title="جميع الشرائح" description={`${SLIDE_COUNT} شريحة بالترتيب. اختر شريحة للانتقال إليها.`}>
      <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3" data-testid="deck-overview">
        {Array.from({ length: SLIDE_COUNT }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <button
              type="button"
              onClick={() => { onSelect(n); onOpenChange(false); }}
              aria-label={`الشريحة ${n}${stepCount(n) ? ` · ${stepCount(n)} خطوات كشف` : ''}`}
              aria-current={n === current ? 'true' : undefined}
              className={`block w-full overflow-hidden rounded-lg border-2 bg-white text-start ${n === current ? 'border-[#00A3B8]' : 'border-transparent hover:border-white/50'}`}
            >
              <img src={thumbSrc(n)} alt="" loading="lazy" decoding="async" className="block w-full aspect-video object-contain" />
              <span className="block bg-[#0B2036] px-2 py-1 text-xs font-bold text-white">{n}</span>
            </button>
          </li>
        ))}
      </ol>
    </DeckDialog>
  );
}

interface GotoProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onGo: (slide: number) => void;
}

/** "G" shortcut: jump to a slide number. */
export function GotoDialog({ open, onOpenChange, onGo }: GotoProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > SLIDE_COUNT) {
      setError(`أدخل رقماً من 1 إلى ${SLIDE_COUNT}.`);
      return;
    }
    onGo(n);
    setValue('');
    setError('');
    onOpenChange(false);
  };

  return (
    <DeckDialog open={open} onOpenChange={(o) => { setError(''); onOpenChange(o); }} title="الانتقال إلى شريحة" description={`رقم الشريحة من 1 إلى ${SLIDE_COUNT}.`}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label htmlFor="deck-goto-input" className="text-sm text-white/80">رقم الشريحة</label>
        <input
          id="deck-goto-input"
          type="number"
          inputMode="numeric"
          min={1}
          max={SLIDE_COUNT}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="rounded-lg border border-white/20 bg-white px-3 py-2 text-[#102A43] text-lg font-bold focus:outline-none focus:ring-2 focus:ring-[#00A3B8]"
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? 'deck-goto-error' : undefined}
          autoFocus
        />
        {error && <p id="deck-goto-error" className="text-sm text-[#FCA5A5]" role="alert">{error}</p>}
        <button type="submit" className="deck-btn deck-btn-primary justify-center">انتقال</button>
      </form>
    </DeckDialog>
  );
}

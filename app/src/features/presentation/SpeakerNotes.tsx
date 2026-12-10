import { useEffect, useState } from 'react';
import { FileWarning, NotebookText } from 'lucide-react';

/**
 * Speaker notes extracted verbatim from the original PowerPoint (app/source/presentation.pptx, kept outside public/ so it is never deployed).
 * The JSON is loaded lazily so it lives in its own chunk and is fetched only by the presenter
 * console; the audience window never imports this module.
 */
type NotesMap = Readonly<Record<string, string>>;
type NotesState = { status: 'loading' } | { status: 'ready'; notes: NotesMap } | { status: 'error' };

let cache: Promise<NotesMap> | null = null;

function loadNotes(): Promise<NotesMap> {
  cache ??= import('./speaker-notes.json').then((module) => module.default as NotesMap);
  return cache;
}

interface SpeakerNotesProps {
  readonly slide: number;
}

export default function SpeakerNotes({ slide }: SpeakerNotesProps) {
  const [state, setState] = useState<NotesState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    loadNotes()
      .then((notes) => { if (active) setState({ status: 'ready', notes }); })
      .catch(() => {
        cache = null;
        if (active) setState({ status: 'error' });
      });
    return () => { active = false; };
  }, []);

  const text = state.status === 'ready' ? (state.notes[String(slide)] ?? '').trim() : '';

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4" data-testid="speaker-notes" data-notes-state={state.status}>
      <p className="flex items-center gap-2 text-sm font-bold">
        {state.status === 'error'
          ? <FileWarning className="h-4 w-4 text-[#FCD34D]" aria-hidden="true" />
          : <NotebookText className="h-4 w-4 text-[#5EEAD4]" aria-hidden="true" />}
        ملاحظات المتحدث · الشريحة {slide}
      </p>
      {state.status === 'loading' && <p className="mt-2 text-sm text-white/60">جارٍ تحميل الملاحظات…</p>}
      {state.status === 'error' && (
        <p className="mt-2 text-sm text-white/75" role="alert">تعذر تحميل ملاحظات المتحدث. أعد تحميل الصفحة.</p>
      )}
      {state.status === 'ready' && (
        <div
          className="mt-2 max-h-[45vh] overflow-y-auto whitespace-pre-line text-[15px] leading-8 text-white/90"
          data-testid="speaker-notes-text"
        >
          {text || 'لا توجد ملاحظات لهذه الشريحة في ملف PowerPoint الأصلي.'}
        </div>
      )}
      <p className="mt-3 text-[11px] text-white/45">المصدر: ملاحظات ملف PowerPoint الأصلي كما هي. لا تظهر في نافذة الجمهور.</p>
    </div>
  );
}

import { FileText, Headphones, MessagesSquare, Network, PlayCircle, Presentation, type LucideIcon } from 'lucide-react';
import { scrollToSection } from '../config/site';
import { useActiveSection } from '../hooks/useActiveSection';

/**
 * Fixed quick-access bar at the bottom of phone screens (hidden from md up, so desktop navigation is
 * unchanged). Each item links to an existing section id; the html scroll-padding-top keeps the section
 * title clear of the sticky header. The page reserves matching space via BOTTOM_NAV_SPACE in App.
 */

interface BottomNavItem {
  readonly id: string;
  /** Short visible label. */
  readonly label: string;
  /** Full name for screen readers; starts with the visible label. */
  readonly name: string;
  readonly icon: LucideIcon;
}

const BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  { id: 'ecosystem', label: 'المنظومة', name: 'المنظومة المقترحة', icon: Network },
  { id: 'media-video', label: 'الفيديو', name: 'الفيديو التعريفي', icon: PlayCircle },
  { id: 'media-podcast', label: 'البودكاست', name: 'البودكاست', icon: Headphones },
  { id: 'media-presentation', label: 'العرض', name: 'العرض التقديمي', icon: Presentation },
  { id: 'media-document', label: 'الوثائق', name: 'الوثائق: الدراسة الاستثمارية والمخطط التقني', icon: FileText },
  { id: 'contact', label: 'تواصل', name: 'تواصل وطلب اجتماع تعريفي', icon: MessagesSquare },
];

const IDS = BOTTOM_NAV_ITEMS.map((item) => item.id);

/** Bottom padding the page needs so the bar never covers content: bar height plus the device safe area. */
export const BOTTOM_NAV_SPACE = 'pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0';

export default function MobileBottomNav() {
  const active = useActiveSection(IDS);

  return (
    <nav
      aria-label="التنقل السريع"
      data-testid="mobile-bottom-nav"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md shadow-[0_-6px_18px_rgb(11_31_58/0.08)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      {/* 4.25rem in total with the 1px top border, matching BOTTOM_NAV_SPACE. */}
      <ul className="grid grid-cols-6 h-[calc(4.25rem-1px)]">
        {BOTTOM_NAV_ITEMS.map(({ id, label, name, icon: Icon }) => {
          const current = active === id;
          return (
            <li key={id} className="min-w-0">
              <a
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  scrollToSection(`#${id}`);
                }}
                aria-label={name}
                aria-current={current ? 'location' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-[10px] min-[360px]:text-[10.5px] min-[380px]:text-[11px] font-bold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal ${
                  current ? 'text-teal' : 'text-subtle hover:text-navy'
                }`}
              >
                <span
                  className={`absolute top-0 inset-x-3 h-[3px] rounded-b-full transition-colors ${current ? 'bg-teal' : 'bg-transparent'}`}
                  aria-hidden="true"
                />
                <span
                  className={`flex h-8 w-11 items-center justify-center rounded-full transition-colors ${current ? 'bg-teal-soft' : ''}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={current ? 2.4 : 2} />
                </span>
                <span className="max-w-full truncate" aria-hidden="true">{label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

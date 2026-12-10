import { useEffect, useState } from 'react';

/**
 * Id of the observed section that crosses the middle band of the viewport ('' when none does).
 * Shared by the desktop header navigation and the mobile bottom bar.
 */
export function useActiveSection(ids: readonly string[]): string {
  const [active, setActive] = useState('');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActive(visible[0].target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

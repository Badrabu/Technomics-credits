import { useEffect, useRef } from 'react';

/**
 * Ensures Recharts-rendered SVGs have a meaningful <title> and aria-label
 * instead of an empty <title></title>.
 */
export function useRechartsSvgA11y(label: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const applyLabel = () => {
      const svgs = container.querySelectorAll('svg');
      svgs.forEach((svg) => {
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', label);
        let titleEl = svg.querySelector(':scope > title');
        if (!titleEl) {
          titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title');
          svg.insertBefore(titleEl, svg.firstChild);
        }
        if (titleEl.textContent !== label) {
          titleEl.textContent = label;
        }
      });
    };

    applyLabel();
    const observer = new MutationObserver(() => applyLabel());
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [label]);

  return containerRef;
}

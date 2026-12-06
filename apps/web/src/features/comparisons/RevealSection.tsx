import { Box } from '@mui/material';
import { useEffect, useRef, type ReactNode } from 'react';

import './results.css';

export function RevealSection({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        element.classList.add('results-reveal--entered');
        observer.unobserve(element);
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={ref}
      id={id}
      component="section"
      className="results-reveal"
      sx={{ scrollMarginTop: 96 }}
    >
      {children}
    </Box>
  );
}

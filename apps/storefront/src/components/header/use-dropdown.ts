'use client';

import { type PointerEvent as ReactPointerEvent, useEffect, useId, useRef, useState } from 'react';

/**
 * Open state for a header dropdown: opens on click, or on hover with a mouse; Escape, clicks and
 * focus outside close it.
 */
export function useDropdown<Root extends HTMLElement = HTMLDivElement>() {
  const [open, setOpen] = useState(false);
  const root = useRef<Root>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    }
    function onFocus(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  function hover(next: boolean) {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(next), next ? 80 : 180);
  }

  return {
    open,
    close: () => setOpen(false),
    root,
    button,
    panelId,
    rootProps: {
      onPointerEnter: (e: ReactPointerEvent) => e.pointerType === 'mouse' && hover(true),
      onPointerLeave: (e: ReactPointerEvent) => e.pointerType === 'mouse' && hover(false),
    },
    buttonProps: {
      'aria-expanded': open,
      'aria-controls': panelId,
      onClick: () => {
        clearTimeout(hoverTimer.current);
        setOpen((v) => !v);
      },
    },
  };
}

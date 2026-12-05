'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Icon, type IconName } from './icons';
import { buttonClass } from './ui';

/** Lets a form inside a sheet close it after a successful save (see ActionForm). */
const SheetCloseContext = createContext<(() => void) | null>(null);
export const useCloseSheet = () => useContext(SheetCloseContext);

/**
 * A panel that slides in from the right over the page (native <dialog>: focus stays inside,
 * Escape and the backdrop close it). Used for "add / connect / set up" forms, so they open in
 * front of the merchant instead of growing at the bottom of a long page.
 */
export function Sheet({
  title,
  description,
  children,
  onClose,
  wide,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // Start in the first field, so the merchant can type straight away.
    dialog
      .querySelector<HTMLElement>(
        'input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea',
      )
      ?.focus();
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);
  const close = useCallback(() => ref.current?.close(), []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className={`sheet fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full ${
        wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
      } bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-[2px]`}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-4 border-b border-slate-100 px-6 py-5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg leading-7 font-semibold text-slate-900">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="-mr-2 rounded-md p-1.5 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <SheetCloseContext value={close}>{children}</SheetCloseContext>
        </div>
      </div>
    </dialog>
  );
}

/** A button that opens its content in a Sheet. Content can be server-rendered (forms included). */
export function SheetButton({
  label,
  title,
  description,
  icon,
  variant = 'primary',
  size,
  fullWidth,
  wide,
  openUrl,
  children,
}: {
  label: ReactNode;
  title: string;
  description?: ReactNode;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  wide?: boolean;
  /** Also opens this page in a new tab (e.g. a gateway's API keys page). */
  openUrl?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (openUrl) window.open(openUrl, '_blank', 'noopener,noreferrer');
          setOpen(true);
        }}
        className={`${buttonClass(variant, size)} ${fullWidth ? 'w-full' : ''}`}
      >
        {icon ? <Icon name={icon} className="-ml-0.5 h-4 w-4" /> : null}
        {label}
      </button>
      {open ? (
        <Sheet title={title} description={description} wide={wide} onClose={() => setOpen(false)}>
          {children}
        </Sheet>
      ) : null}
    </>
  );
}

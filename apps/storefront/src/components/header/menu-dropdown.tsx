'use client';

import { isMegaMenu, type ResolvedLeaf, type ResolvedLink } from '@repo/contracts';
import { MenuLink } from '@/components/content';
import { ArrowRightIcon, ChevronDownIcon } from './icons';
import { useDropdown } from './use-dropdown';

const itemClass =
  '-mx-2 block rounded-md px-2 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950';

/**
 * A main-menu link with a dropdown (desktop header). Its links show as one list; when they have
 * links of their own, the panel becomes a wide mega menu with one column per link.
 */
export function MenuDropdown({
  link,
  linkClassName,
}: {
  link: ResolvedLink;
  linkClassName: string;
}) {
  const { open, close, root, button, panelId, rootProps, buttonProps } = useDropdown();
  const mega = isMegaMenu(link);
  const viewAll: ResolvedLeaf | null = link.href
    ? { title: 'View all', href: link.href, external: link.external }
    : null;

  return (
    <div ref={root} className={mega ? 'static' : 'relative'} {...rootProps}>
      <button
        ref={button}
        type="button"
        {...buttonProps}
        className={`inline-flex items-center gap-1 [text-transform:inherit] ${linkClassName}`}
      >
        {link.title}
        <ChevronDownIcon className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div
          id={panelId}
          className={`dropdown-panel absolute top-full z-50 pt-3 text-left normal-case tracking-normal ${
            mega ? 'inset-x-0' : 'left-1/2 -translate-x-1/2'
          }`}
          onClick={(e) => {
            // Following any link closes the panel.
            if ((e.target as HTMLElement).closest('a')) close();
          }}
        >
          <div
            className={`rounded-lg border border-zinc-200 bg-page shadow-xl ${
              mega ? 'mx-auto max-w-5xl p-6' : 'w-64 p-4'
            }`}
          >
            {mega ? (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-x-8 gap-y-6">
                {link.children.map((column) => (
                  <div key={`${column.title}-${column.href}`}>
                    {column.href ? (
                      <MenuLink
                        link={column}
                        className="text-sm font-semibold text-zinc-900 hover:underline"
                      />
                    ) : (
                      <p className="text-sm font-semibold text-zinc-900">{column.title}</p>
                    )}
                    {column.children.length > 0 ? (
                      <ul className="mt-2 space-y-0.5">
                        {column.children.map((leaf) => (
                          <li key={`${leaf.title}-${leaf.href}`}>
                            <MenuLink link={leaf} className={itemClass} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {link.children.map((child) => (
                  <li key={`${child.title}-${child.href}`}>
                    <MenuLink link={child} className={itemClass} />
                  </li>
                ))}
              </ul>
            )}
            {viewAll ? (
              <MenuLink
                link={viewAll}
                className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-200 pt-4 text-sm font-semibold text-zinc-900 hover:underline"
              >
                <ArrowRightIcon />
              </MenuLink>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

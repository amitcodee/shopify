import { TEMPLATE_LOOKS, THEME_INDUSTRIES } from '@repo/contracts';
import { container, CtaBand } from './page-parts';
import { TemplateGallery } from './template-gallery';
import { TEMPLATE_INDUSTRY_COPY } from './template-industries';

export type TemplatesQuery = Record<'price' | 'industry' | 'look' | 'sort' | 'page' | 'q', string>;

/** Comma list from the address, keeping only known ids. */
const list = (value: string, known: readonly string[]) =>
  value.split(',').filter((v) => known.includes(v));

/** The public template store, laid out like a theme store: title, filters and a grid. */
export function TemplatesPage({ query }: { query: TemplatesQuery }) {
  return (
    <>
      <section className="bg-mk-bg pb-24">
        <div className={`${container} pt-12 sm:pt-16`}>
          <h1 className="text-4xl font-semibold tracking-tight text-mk-fg sm:text-5xl">
            Browse all templates
          </h1>
          <p className="mt-3 max-w-2xl text-base text-mk-muted">
            Store designs made for Indian businesses. Preview any of them free, then change colors,
            fonts and sections without code.
          </p>
          <nav aria-label="Templates by store type" className="mt-8">
            <ul className="flex flex-wrap gap-2">
              {TEMPLATE_INDUSTRY_COPY.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/templates/${c.id}`}
                    className="inline-flex h-9 items-center rounded-full px-4 text-sm text-mk-fg ring-1 ring-mk-line hover:bg-mk-surface-2"
                  >
                    {THEME_INDUSTRIES.find((i) => i.id === c.id)?.label ?? c.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-10 sm:mt-12">
            <TemplateGallery
              initial={{
                price: list(query.price, ['free', 'paid']),
                industry: list(
                  query.industry,
                  THEME_INDUSTRIES.map((i) => i.id),
                ),
                look: list(
                  query.look,
                  TEMPLATE_LOOKS.map((l) => l.id),
                ),
                sort: query.sort,
                page: Number.parseInt(query.page, 10) || 1,
                q: query.q,
              }}
            />
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

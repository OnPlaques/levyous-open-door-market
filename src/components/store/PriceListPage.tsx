import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";

import type { AGRI_PAGE, HOUSEHOLD_PAGE, SPARES_PAGE } from "@/config/store";
import { publishedCatalogueQueryOptions } from "@/data/published-catalogue";
import { formatKsh } from "@/lib/school-order";
import { groupWholesale, searchWholesale } from "@/lib/wholesale";

type PageCopy = typeof HOUSEHOLD_PAGE | typeof AGRI_PAGE | typeof SPARES_PAGE;

type PriceListPageProps = {
  /** Which owner-managed list this page shows. */
  list: "household" | "agri" | "spares";
  /** Pictures shown at the top of the page, so it matches its card on the main page. */
  images?: { src: string; alt: string; fit?: "white" | "black" }[];
  copy: PageCopy;
  open: boolean;
  onClose: () => void;
};

// Opens as its own full page, like the Wholesale, School and Events pages.
// The items and prices are added by the owner in the admin area.
export function PriceListPage({
  list,
  copy: HOUSEHOLD_PAGE,
  images = [],
  open,
  onClose,
}: PriceListPageProps) {
  const published = useQuery(publishedCatalogueQueryOptions);
  const section = published.data?.[list];
  const items =
    section && section.visible ? section.items.filter((item) => item.available !== false) : [];
  const [query, setQuery] = useState("");
  const result = useMemo(() => searchWholesale(query, items), [query, items]);
  const groups = useMemo(() => groupWholesale(result.matches), [result.matches]);

  return (
    <section
      className="events wholesale-page"
      data-open={open}
      aria-label={HOUSEHOLD_PAGE.bannerTitle}
    >
      <div className="events-panel" id={`${list}-page-panel`} inert={!open}>
        <div className="page-bar">
          <span className="page-bar-title">{HOUSEHOLD_PAGE.bannerTitle}</span>
          <button
            type="button"
            className="page-close"
            aria-label="Close and go back to the main page"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="events-panel-inner">
          <div className="wp-body">
            {images.length > 0 ? (
              <div className="wp-banner">
                {images.map((image) => (
                  <img
                    key={image.src}
                    src={image.src}
                    alt={image.alt}
                    data-fit={image.fit}
                    decoding="async"
                  />
                ))}
              </div>
            ) : null}
            <div className="wp-head">
              <p className="eyebrow">{HOUSEHOLD_PAGE.eyebrow}</p>
              <h2>{HOUSEHOLD_PAGE.title}</h2>
              <p>{HOUSEHOLD_PAGE.description}</p>
            </div>

            {items.length === 0 ? (
              <div className="wp-notice" role="status">
                <p>{HOUSEHOLD_PAGE.emptyTitle}</p>
                <p className="wp-notice-text">{HOUSEHOLD_PAGE.emptyText}</p>
              </div>
            ) : (
              <>
                <label className="wp-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    placeholder={HOUSEHOLD_PAGE.searchLabel}
                    aria-label={HOUSEHOLD_PAGE.searchLabel}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>

                {result.noMatch ? (
                  <div className="wp-notice" role="status">
                    <p>Sorry, we could not find “{result.noMatch.typed}”.</p>
                    <p className="wp-notice-text">Ask us at the shop or call 0725 520 386.</p>
                  </div>
                ) : null}

                {groups.map((group) => (
                  <section className="wp-group" key={group.name}>
                    <h3>{group.name}</h3>
                    <ul className="wp-items">
                      {group.items.map((item) => (
                        <li className="wp-item wp-item--browse" key={item.id}>
                          <span className="wp-item-main">
                            <span className="wp-name">{item.name}</span>
                            {item.unit ? <span className="wp-unit">{item.unit}</span> : null}
                          </span>
                          <span className="wp-price">
                            {item.price === null ? "Ask for price" : formatKsh(item.price)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}

                <p className="wp-note">{HOUSEHOLD_PAGE.note}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

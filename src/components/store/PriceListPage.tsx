import { useEffect, useMemo, useRef, useState } from "react";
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
  copy: PageCopy;
  open: boolean;
  onClose: () => void;
};

// Opens as its own full page, like the Wholesale, School and Events pages.
// The items and prices are added by the owner in the admin area.
export function PriceListPage({ list, copy: HOUSEHOLD_PAGE, open, onClose }: PriceListPageProps) {
  const published = useQuery(publishedCatalogueQueryOptions);
  const section = published.data?.[list];
  const items =
    section && section.visible ? section.items.filter((item) => item.available !== false) : [];
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState<{ src: string; name: string } | null>(null);
  const zoomRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = zoomRef.current;
    if (!dialog) return;
    if (zoom && !dialog.open) dialog.showModal();
    if (!zoom && dialog.open) dialog.close();
  }, [zoom]);

  // The picture goes back when the customer taps anywhere else or scrolls on.
  useEffect(() => {
    if (!zoom) return;
    const close = () => setZoom(null);
    const openedAt = performance.now();
    let startY = 0;
    const onScroll = () => {
      if (performance.now() - openedAt > 250) close();
    };
    const onTouchStart = (event: TouchEvent) => {
      startY = event.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (Math.abs((event.touches[0]?.clientY ?? 0) - startY) > 8) close();
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [zoom]);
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
                          {item.image ? (
                            <button
                              type="button"
                              className="wp-thumb-btn"
                              aria-label={`See ${item.name} bigger`}
                              onClick={() => setZoom({ src: item.image ?? "", name: item.name })}
                            >
                              <img
                                className="wp-thumb"
                                src={item.image}
                                alt=""
                                width={56}
                                height={56}
                                loading="lazy"
                                decoding="async"
                              />
                            </button>
                          ) : null}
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
      <dialog
        ref={zoomRef}
        className="photo-zoom"
        aria-label={zoom?.name ?? "Product photo"}
        onClose={() => setZoom(null)}
        onClick={() => setZoom(null)}
      >
        {zoom ? <img src={zoom.src} alt={zoom.name} width={800} height={800} /> : null}
      </dialog>
    </section>
  );
}

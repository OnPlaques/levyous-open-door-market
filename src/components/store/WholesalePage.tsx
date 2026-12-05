import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Search, X } from "lucide-react";

import { WhatsAppLink } from "@/components/store/StoreActions";
import { WHOLESALE_CATALOG, WHOLESALE_PAGE } from "@/config/store";
import { publishedCatalogueQueryOptions } from "@/data/published-catalogue";
import type { PublishedItem } from "@/lib/catalogue";
import { getWhatsAppUrl } from "@/lib/contact";
import { formatKsh, getSchoolOrderSummary, type SchoolOrderLine } from "@/lib/school-order";
import {
  alternativesFor,
  buildWholesaleMessage,
  groupWholesale,
  isAvailable,
  searchWholesale,
} from "@/lib/wholesale";

type WholesalePageProps = {
  open: boolean;
  onClose: () => void;
};

// Opens as its own full page, the same way the School and Events banners do.
// The owner's published list (with prices) is used when there is one; until
// then the page shows the general list of what we supply.
export function WholesalePage({ open, onClose }: WholesalePageProps) {
  const published = useQuery(publishedCatalogueQueryOptions);
  const live = published.data?.wholesale;
  const items = live && live.visible ? live.items : [];
  const isLive = items.length > 0;

  return (
    <section className="events wholesale-page" data-open={open} aria-label={WHOLESALE_PAGE.bannerTitle}>
      <div className="events-panel" id="wholesale-page-panel" inert={!open}>
        <div className="page-bar">
          <span className="page-bar-title">{WHOLESALE_PAGE.bannerTitle}</span>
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
              <p className="eyebrow">{WHOLESALE_PAGE.eyebrow}</p>
              <h2>{WHOLESALE_PAGE.title}</h2>
              <p>{isLive ? WHOLESALE_PAGE.liveDescription : WHOLESALE_PAGE.description}</p>
            </div>
            {isLive ? <LiveList items={items} /> : <GeneralList />}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The general list, shown until the owner publishes products and prices. */
function GeneralList() {
  return (
    <>
      {WHOLESALE_CATALOG.map((group) => (
        <section className="wp-group" key={group.title}>
          <h3>{group.title}</h3>
          <ul className="wp-list">
            {group.items.map((item) => (
              <li key={item.name}>
                <span className="wp-name">{item.name}</span>
                <span className="wp-packs">
                  {item.packs.map((pack) => (
                    <span className="wp-pack" key={pack}>
                      {pack}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="wp-note">{WHOLESALE_PAGE.note}</p>
      <div className="wp-send">
        <WhatsAppLink message={WHOLESALE_PAGE.message} className="button button--accent">
          <MessageCircle aria-hidden="true" />
          {WHOLESALE_PAGE.sendLabel}
        </WhatsAppLink>
      </div>
    </>
  );
}

function priceText(item: PublishedItem) {
  return item.price === null ? "Ask for price" : formatKsh(item.price);
}

/** The owner's list: choose products, set how many, see the total, send it. */
function LiveList({ items }: { items: readonly PublishedItem[] }) {
  const [query, setQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const result = useMemo(() => searchWholesale(query, items), [query, items]);
  const groups = useMemo(() => groupWholesale(result.matches), [result.matches]);
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);

  const lines: SchoolOrderLine[] = [];
  for (const [id, quantity] of Object.entries(quantities)) {
    const item = byId.get(id);
    if (!item || !isAvailable(item) || quantity <= 0) continue;
    lines.push({ key: id, name: item.name, detail: item.unit, unitPrice: item.price, quantity });
  }
  const summary = getSchoolOrderSummary(lines);

  function setQuantity(id: string, quantity: number) {
    setQuantities((current) => {
      const next = { ...current };
      if (!Number.isFinite(quantity) || quantity <= 0) delete next[id];
      else next[id] = Math.min(Math.floor(quantity), 9999);
      return next;
    });
  }

  function renderStepper(item: PublishedItem) {
    const quantity = quantities[item.id] ?? 0;
    if (quantity === 0) {
      return (
        <button
          type="button"
          className="wp-add"
          aria-label={`Add ${item.name} ${item.unit}`}
          onClick={() => setQuantity(item.id, 1)}
        >
          Add
        </button>
      );
    }
    return (
      <span className="wp-step">
        <button
          type="button"
          aria-label={`One less ${item.name} ${item.unit}`}
          onClick={() => setQuantity(item.id, quantity - 1)}
        >
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={9999}
          value={quantity}
          aria-label={`How many ${item.name} ${item.unit}`}
          onChange={(event) => setQuantity(item.id, Number(event.target.value))}
        />
        <button
          type="button"
          aria-label={`One more ${item.name} ${item.unit}`}
          onClick={() => setQuantity(item.id, quantity + 1)}
        >
          +
        </button>
      </span>
    );
  }

  function renderAlternatives(options: readonly PublishedItem[], lead: string) {
    if (options.length === 0) return null;
    return (
      <div className="wp-alts">
        {lead ? <p>{lead}</p> : null}
        <ul>
          {options.map((option) => (
            <li key={option.id}>
              <span className="wp-alt-name">
                {option.name}
                {option.unit ? <small> · {option.unit}</small> : null}
              </span>
              <span className="wp-price">{priceText(option)}</span>
              {renderStepper(option)}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const totalLabel = summary.unpricedCount > 0 ? "Total so far" : "Total";
  const countLabel = `${summary.itemCount} ${summary.itemCount === 1 ? "item" : "items"}`;

  return (
    <>
      <label className="wp-search">
        <Search aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder={WHOLESALE_PAGE.searchLabel}
          aria-label={WHOLESALE_PAGE.searchLabel}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      {result.noMatch ? (
        <div className="wp-notice" role="status">
          <p>
            Sorry, we do not have “{result.noMatch.typed}”.
            {result.noMatch.alternatives.length > 0 && result.noMatch.type
              ? ` Other ${result.noMatch.type.toLowerCase()} we have:`
              : ""}
          </p>
          {renderAlternatives(result.noMatch.alternatives, "")}
        </div>
      ) : null}

      {groups.map((group) => (
        <section className="wp-group" key={group.name}>
          <h3>{group.name}</h3>
          <ul className="wp-items">
            {group.items.map((item) => {
              const available = isAvailable(item);
              return (
                <li className="wp-item" data-unavailable={!available} key={item.id}>
                  <span className="wp-item-main">
                    <span className="wp-name">{item.name}</span>
                    {item.unit ? <span className="wp-unit">{item.unit}</span> : null}
                  </span>
                  {available ? (
                    <>
                      <span className="wp-price">{priceText(item)}</span>
                      {renderStepper(item)}
                    </>
                  ) : (
                    <span className="wp-sorry">Not available for now</span>
                  )}
                  {!available ? (
                    renderAlternatives(
                      alternativesFor(item, items),
                      `Sorry, ${item.name} is not available for now. We have these instead:`,
                    )
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <p className="wp-note">{WHOLESALE_PAGE.note}</p>

      <section className="wp-yourlist" id="wp-list" aria-label="Your list">
        <h3>Your list</h3>
        {lines.length === 0 ? (
          <p className="wp-empty">Add products above and your total will show here.</p>
        ) : (
          <>
            <ul className="wp-lines">
              {lines.map((line) => (
                <li key={line.key}>
                  <span className="wp-line-name">
                    {line.name}
                    {line.detail ? <small> · {line.detail}</small> : null}
                  </span>
                  <span className="wp-line-sum">
                    {line.quantity} ×{" "}
                    {line.unitPrice === null ? "ask" : formatKsh(line.unitPrice)}
                  </span>
                  <span className="wp-line-total">
                    {line.unitPrice === null ? "—" : formatKsh(line.unitPrice * line.quantity)}
                  </span>
                  <button
                    type="button"
                    className="wp-remove"
                    aria-label={`Remove ${line.name} ${line.detail}`}
                    onClick={() => setQuantity(line.key, 0)}
                  >
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="wp-total">
              <span>{totalLabel}</span>
              <strong>{formatKsh(summary.total)}</strong>
            </p>
            {summary.unpricedCount > 0 ? (
              <p className="wp-note wp-note--left">
                Some items have no price yet. We will confirm them when you send the list.
              </p>
            ) : null}
          </>
        )}
        <div className="wp-send">
          {lines.length > 0 ? (
            <a
              className="button button--accent"
              href={getWhatsAppUrl(
                buildWholesaleMessage(WHOLESALE_PAGE.listIntro, lines, WHOLESALE_PAGE.listOutro),
              )}
              target="_blank"
              rel="noopener"
            >
              <MessageCircle aria-hidden="true" />
              Send list on WhatsApp
            </a>
          ) : (
            <button type="button" className="button button--accent" disabled>
              <MessageCircle aria-hidden="true" />
              Send list on WhatsApp
            </button>
          )}
        </div>
      </section>

      {lines.length > 0 ? (
        <div className="wp-bar">
          <span>
            {countLabel} · {formatKsh(summary.total)}
          </span>
          <button
            type="button"
            onClick={() =>
              document.getElementById("wp-list")?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            View list
          </button>
        </div>
      ) : null}
    </>
  );
}

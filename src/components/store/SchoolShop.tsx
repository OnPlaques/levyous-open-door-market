import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BedDouble,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cookie,
  Droplets,
  Footprints,
  GraduationCap,
  MessageCircle,
  Minus,
  NotebookPen,
  PencilRuler,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

import { SCHOOL } from "@/config/store";
import type { SchoolGroup, SchoolItem } from "@/config/store";
import { publishedCatalogueQueryOptions } from "@/data/published-catalogue";
import { toSchoolGroups } from "@/lib/catalogue";
import { getWhatsAppUrl } from "@/lib/contact";
import { buildSchoolOrderMessage, formatKsh, getSchoolOrderSummary } from "@/lib/school-order";
import type { SchoolOrderLine } from "@/lib/school-order";

const groupIcons = {
  book: NotebookPen,
  pencil: PencilRuler,
  shoe: Footprints,
  bed: BedDouble,
  soap: Droplets,
  snack: Cookie,
};

type Cart = Record<string, SchoolOrderLine>;

function ItemRow({
  item,
  cart,
  onChange,
}: {
  item: SchoolItem;
  cart: Cart;
  onChange: (line: SchoolOrderLine, quantity: number) => void;
}) {
  const [variantIndex, setVariantIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, string>>({});

  const variant = item.variants[variantIndex] ?? item.variants[0];
  const choiceValues = (item.choices ?? []).map(
    (choice) => picked[choice.label] ?? choice.values[0] ?? "",
  );
  const detail = [variant?.label ?? "", ...choiceValues].filter(Boolean).join(", ");
  const key = `${item.id}|${detail}`;
  const quantity = cart[key]?.quantity ?? 0;
  const price = variant?.price ?? null;
  const line: SchoolOrderLine = { key, name: item.name, detail, unitPrice: price, quantity };
  const inList = Object.keys(cart).some((cartKey) => cartKey.startsWith(`${item.id}|`));

  return (
    <li className="school-item" data-picked={inList}>
      <div className="school-item-head">
        <div>
          <h3>{item.name}</h3>
          {item.note && <p className="school-item-note">{item.note}</p>}
        </div>
        <span className="school-price" data-unpriced={price === null}>
          {price === null ? "Ask for price" : formatKsh(price)}
        </span>
      </div>
      <div className="school-item-controls">
        {item.variants.length > 1 && (
          <label className="school-field">
            {item.variantLabel ?? "Option"}
            <select
              value={variantIndex}
              onChange={(event) => setVariantIndex(Number(event.target.value))}
            >
              {item.variants.map((option, index) => (
                <option key={option.label} value={index}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {(item.choices ?? []).map((choice, index) => (
          <label className="school-field" key={choice.label}>
            {choice.label}
            <select
              value={choiceValues[index]}
              onChange={(event) =>
                setPicked((current) => ({ ...current, [choice.label]: event.target.value }))
              }
            >
              {choice.values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
        {quantity === 0 ? (
          <button
            type="button"
            className="school-add"
            onClick={() => onChange(line, 1)}
            aria-label={`Add ${item.name} to your list`}
          >
            <Plus aria-hidden="true" /> Add
          </button>
        ) : (
          <div className="school-stepper">
            <button
              type="button"
              onClick={() => onChange(line, quantity - 1)}
              aria-label={`One less ${item.name}`}
            >
              <Minus aria-hidden="true" />
            </button>
            <output aria-label={`${item.name} quantity`}>{quantity}</output>
            <button
              type="button"
              onClick={() => onChange(line, quantity + 1)}
              aria-label={`One more ${item.name}`}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function SchoolShop({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const [groupIndex, setGroupIndex] = useState(0);
  const [cart, setCart] = useState<Cart>({});
  // The group tabs scroll sideways. These show whether there is more to the left or right.
  const groupsRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [moved, setMoved] = useState(false);

  const lines = useMemo(() => Object.values(cart), [cart]);
  const summary = getSchoolOrderSummary(lines);
  // Prices and items come from the owner's published school list. Until one is
  // published, the built-in list is shown with "Ask for price".
  const published = useQuery(publishedCatalogueQueryOptions);
  const live = published.data?.school;
  const groups: SchoolGroup[] = useMemo(() => {
    const items = live && live.visible ? live.items.filter((i) => i.available !== false) : [];
    return items.length > 0
      ? toSchoolGroups(items)
      : SCHOOL.groups.map((g) => ({
          ...g,
          items: g.items.map((i) => ({
            ...i,
            variants: i.variants.map((v) => ({ ...v, price: null })),
          })),
        }));
  }, [live]);
  const group = groups[groupIndex] ?? groups[0];

  const updateEdges = useCallback(() => {
    const row = groupsRef.current;
    if (!row) return;
    const left = row.scrollLeft > 4;
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
    setEdges((current) =>
      current.left === left && current.right === right ? current : { left, right },
    );
  }, []);

  useEffect(() => {
    const row = groupsRef.current;
    if (!row) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    return () => observer.disconnect();
  }, [updateEdges, open, groups.length]);

  const scrollGroups = (direction: -1 | 1) =>
    groupsRef.current?.scrollBy({
      left: direction * Math.max(160, (groupsRef.current?.clientWidth ?? 0) * 0.7),
      behavior: "smooth",
    });

  const chooseGroup = (index: number, button: HTMLButtonElement) => {
    setGroupIndex(index);
    button.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  const setQuantity = (line: SchoolOrderLine, quantity: number) =>
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[line.key];
      else next[line.key] = { ...line, quantity: Math.min(quantity, 999) };
      return next;
    });

  const totalLabel =
    summary.unpricedCount === 0
      ? formatKsh(summary.total)
      : summary.total > 0
        ? `${formatKsh(summary.total)} + items to price`
        : "Shop will confirm";
  const countLabel = `${summary.itemCount} ${summary.itemCount === 1 ? "item" : "items"}`;

  return (
    <section className="events school" id="school" aria-label="School shopping" data-open={open}>
      <button
        type="button"
        className="events-tab"
        aria-expanded={open}
        aria-controls="school-panel"
        onClick={onToggle}
      >
        <span className="events-tab-icon">
          <GraduationCap aria-hidden="true" />
        </span>
        <span className="events-tab-copy">
          <strong>{SCHOOL.bannerTitle}</strong>
          <small>{SCHOOL.bannerNote}</small>
        </span>
        <ChevronDown className="events-tab-chevron" aria-hidden="true" />
      </button>
      <div className="events-panel" id="school-panel" inert={!open}>
        <div className="page-bar">
          <span className="page-bar-title">{SCHOOL.bannerTitle}</span>
          <button
            type="button"
            className="page-close"
            aria-label="Close and go back to the main page"
            onClick={onToggle}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="events-panel-inner">
          <div className="school-body">
            <div className="school-intro">
              <h2>{SCHOOL.title}</h2>
              <p>{SCHOOL.description}</p>
            </div>

            <div className="school-shop">
              <div>
                <div className="school-groups-wrap" data-left={edges.left} data-right={edges.right}>
                  {edges.left ? (
                    <button
                      type="button"
                      className="school-groups-arrow"
                      data-side="left"
                      aria-label="Show the groups on the left"
                      onClick={() => scrollGroups(-1)}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                  ) : null}
                  <div
                    className="school-groups"
                    ref={groupsRef}
                    onScroll={() => {
                      updateEdges();
                      setMoved(true);
                    }}
                    role="tablist"
                    aria-label="School item groups"
                  >
                    {groups.map((entry, index) => {
                      const Icon = groupIcons[entry.icon];
                      return (
                        <button
                          key={entry.name}
                          type="button"
                          role="tab"
                          aria-selected={index === groupIndex}
                          onClick={(event) => chooseGroup(index, event.currentTarget)}
                        >
                          <Icon aria-hidden="true" />
                          {entry.name}
                        </button>
                      );
                    })}
                  </div>
                  {edges.right ? (
                    <button
                      type="button"
                      className="school-groups-arrow"
                      data-side="right"
                      aria-label="Show more groups on the right"
                      onClick={() => scrollGroups(1)}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                {edges.right && !moved ? (
                  <p className="school-groups-hint">
                    Swipe to see more groups <ArrowRight aria-hidden="true" />
                  </p>
                ) : null}
                <ul className="school-items" key={group?.name}>
                  {group?.items.map((item) => (
                    <ItemRow key={item.id} item={item} cart={cart} onChange={setQuantity} />
                  ))}
                </ul>
              </div>

              <aside className="school-list" id="school-list" aria-label="Your school list">
                <h3>
                  <ShoppingCart aria-hidden="true" /> Your list
                </h3>
                {lines.length === 0 ? (
                  <p className="school-list-empty">
                    Nothing picked yet. Tap “Add” on the items you need.
                  </p>
                ) : (
                  <>
                    <ul>
                      {lines.map((line) => (
                        <li key={line.key}>
                          <div>
                            <strong>{line.name}</strong>
                            <small>
                              {[line.detail, `Qty ${line.quantity}`].filter(Boolean).join(" · ")}
                            </small>
                          </div>
                          <div className="school-list-line-end">
                            {line.unitPrice !== null && formatKsh(line.unitPrice * line.quantity)}
                            <button
                              type="button"
                              className="school-list-remove"
                              onClick={() => setQuantity(line, 0)}
                              aria-label={`Remove ${line.name} from your list`}
                            >
                              <Trash2 aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="school-total">
                      <span>Total · {countLabel}</span>
                      <span>{totalLabel}</span>
                    </div>
                  </>
                )}
                {lines.length === 0 ? (
                  <button type="button" className="button button--accent" disabled>
                    <MessageCircle aria-hidden="true" /> Proceed to pay
                  </button>
                ) : (
                  <a
                    className="button button--accent"
                    href={getWhatsAppUrl(buildSchoolOrderMessage(SCHOOL.messageIntro, lines))}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle aria-hidden="true" /> Proceed to pay
                  </a>
                )}
                <p className="school-list-note">{SCHOOL.listNote}</p>
              </aside>
            </div>

            {lines.length > 0 && (
              <div className="school-bar">
                <span>
                  {countLabel} · {totalLabel}
                </span>
                <a
                  href="#school-list"
                  onClick={(event) => {
                    event.preventDefault();
                    document
                      .getElementById("school-list")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  View list
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

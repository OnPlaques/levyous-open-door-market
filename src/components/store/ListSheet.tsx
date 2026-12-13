import { useEffect, useRef, useState } from "react";
import { MessageCircle, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";

import { getWhatsAppUrl } from "@/lib/contact";
import { formatKsh, getSchoolOrderSummary, type SchoolOrderLine } from "@/lib/school-order";

type ListSheetProps = {
  lines: readonly SchoolOrderLine[];
  onQuantity: (key: string, quantity: number) => void;
  onClear: () => void;
  /** The WhatsApp message for this list. */
  message: string;
  title?: string;
};

/**
 * The customer's list. Nothing shows until they add a first item; then a bar slides up at the
 * bottom, and tapping it opens the full list to change amounts and send it on WhatsApp.
 */
export function ListSheet({
  lines,
  onQuantity,
  onClear,
  message,
  title = "Your list",
}: ListSheetProps) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const summary = getSchoolOrderSummary(lines);
  const count = `${summary.itemCount} ${summary.itemCount === 1 ? "item" : "items"}`;
  const totalLabel = summary.unpricedCount > 0 ? "Total so far" : "Total";
  const empty = lines.length === 0;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !empty && !element.open) element.showModal();
    if ((!open || empty) && element.open) element.close();
  }, [open, empty]);

  useEffect(() => {
    if (empty) setOpen(false);
  }, [empty]);

  return (
    <>
      {empty ? null : (
        <div className="list-bar" role="region" aria-label={title}>
          <span className="list-bar-info">
            <ShoppingCart aria-hidden="true" />
            {/* Keyed by the count so it gives a small bump each time something is added. */}
            <b key={summary.itemCount}>{count}</b>
            {summary.total > 0 ? <span>· {formatKsh(summary.total)}</span> : null}
          </span>
          <button type="button" onClick={() => setOpen(true)}>
            View list
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        className="list-sheet"
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) setOpen(false);
        }}
      >
        <div className="list-sheet-head">
          <h3>{title}</h3>
          <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
            <X aria-hidden="true" />
          </button>
        </div>
        <ul className="list-sheet-lines">
          {lines.map((line) => (
            <li key={line.key}>
              <div className="list-sheet-name">
                <strong>{line.name}</strong>
                <small>
                  {[
                    line.detail,
                    line.unitPrice === null ? "Ask for price" : formatKsh(line.unitPrice),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </div>
              <div className="school-stepper list-sheet-step">
                <button
                  type="button"
                  aria-label={`One less ${line.name}`}
                  onClick={() => onQuantity(line.key, line.quantity - 1)}
                >
                  {line.quantity === 1 ? (
                    <Trash2 aria-hidden="true" />
                  ) : (
                    <Minus aria-hidden="true" />
                  )}
                </button>
                <output aria-label={`${line.name} quantity`}>{line.quantity}</output>
                <button
                  type="button"
                  aria-label={`One more ${line.name}`}
                  onClick={() => onQuantity(line.key, line.quantity + 1)}
                >
                  <Plus aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <p className="list-sheet-total">
          <span>{totalLabel}</span>
          <strong>{formatKsh(summary.total)}</strong>
        </p>
        {summary.unpricedCount > 0 ? (
          <p className="list-sheet-note">Some items have no price yet. We will confirm them.</p>
        ) : null}
        <a
          className="button button--accent list-sheet-send"
          href={getWhatsAppUrl(message)}
          target="_blank"
          rel="noopener"
        >
          <MessageCircle aria-hidden="true" /> Send list on WhatsApp
        </a>
        <button type="button" className="list-sheet-clear" onClick={onClear}>
          Clear my list
        </button>
      </dialog>
    </>
  );
}

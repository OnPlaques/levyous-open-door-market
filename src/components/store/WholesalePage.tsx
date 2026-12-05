import { MessageCircle, X } from "lucide-react";

import { WhatsAppLink } from "@/components/store/StoreActions";
import { WHOLESALE_CATALOG, WHOLESALE_PAGE } from "@/config/store";

type WholesalePageProps = {
  open: boolean;
  onClose: () => void;
};

// Opens as its own full page, the same way the School and Events banners do.
export function WholesalePage({ open, onClose }: WholesalePageProps) {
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
              <p>{WHOLESALE_PAGE.description}</p>
            </div>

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
          </div>
        </div>
      </div>
    </section>
  );
}

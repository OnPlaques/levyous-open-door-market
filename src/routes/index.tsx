import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUp,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  CupSoda,
  GlassWater,
  GraduationCap,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  PartyPopper,
  Phone,
  Plus,
  ShoppingBag,
  Store,
  Truck,
  Wheat,
  X,
} from "lucide-react";

import { SchoolShop } from "@/components/store/SchoolShop";
import { CallLink, WhatsAppLink } from "@/components/store/StoreActions";
import {
  AREA_REGION,
  AREAS,
  EVENTS,
  FAQS,
  HOUSEHOLD_PAGE,
  PAGE_COPY,
  RETAIL,
  STORE,
  WHOLESALE,
  WHOLESALE_PAGE,
} from "@/config/store";
import avif480 from "@/assets/hero/shop-480.avif";
import avif800 from "@/assets/hero/shop-800.avif";
import avif1200 from "@/assets/hero/shop-1200.avif";
import avif1672 from "@/assets/hero/shop-1672.avif";
import webp480 from "@/assets/hero/shop-480.webp";
import webp800 from "@/assets/hero/shop-800.webp";
import webp1200 from "@/assets/hero/shop-1200.webp";
import webp1672 from "@/assets/hero/shop-1672.webp";
import { AreaPins } from "@/components/store/AreaPins";
import { HouseholdPage } from "@/components/store/HouseholdPage";
import { WholesalePage } from "@/components/store/WholesalePage";
import { getHoursSummary, getStoreStatus } from "@/lib/store-hours";
import type { StoreStatus } from "@/lib/store-hours";

const eventIcons = {
  package: Package,
  wheat: Wheat,
  glass: GlassWater,
  cup: CupSoda,
  party: PartyPopper,
  plus: Plus,
};

const hoursSummary = getHoursSummary(STORE.hours);

const highlightIcons = { bag: ShoppingBag, school: GraduationCap, truck: Truck };
const NAV_LINKS = [
  { href: "#shop", label: "Shop" },
  { href: "#school", label: "School" },
  { href: "#events", label: "Events" },
  { href: "#visit", label: "Visit" },
  { href: "#faq", label: "FAQs" },
];

const title = "Levyous Food Store – Retail and wholesale in Murram, Solai";
const description =
  "Shop utensils, household items, drinks, snacks and school supplies in Murram, Solai. Retail for families and wholesale for kiosks, dukas and small shops.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `${STORE.siteUrl}/og-image.png` },
      { name: "twitter:image", content: `${STORE.siteUrl}/og-image.png` },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Store",
          name: STORE.name,
          logo: `${STORE.siteUrl}/levyous-logo.png`,
          image: `${STORE.siteUrl}/og-image.png`,
          description,
          address: {
            "@type": "PostalAddress",
            streetAddress: "Murram area, past Kamukunji trading centre",
            addressLocality: "Solai",
            addressRegion: "Nakuru County",
            addressCountry: "KE",
          },
          ...(STORE.phoneHref ? { telephone: STORE.phoneHref } : {}),
          openingHoursSpecification: STORE.hours.map((entry) => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: entry.day,
            opens: entry.open,
            closes: entry.close,
          })),
          areaServed: [AREA_REGION, ...AREAS],
          ...(STORE.googleMapsConfirmed ? { hasMap: STORE.googleMapsUrl } : {}),
        }),
      },
    ],
  }),
  component: Index,
});

function OpenStatus() {
  // Worked out straight away (also on the server) so the badge never changes text after load.
  const [status, setStatus] = useState<StoreStatus>(() => getStoreStatus(new Date(), STORE.hours));

  useEffect(() => {
    const update = () => setStatus(getStoreStatus(new Date(), STORE.hours));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="status-badge" data-open={status.isOpen} suppressHydrationWarning>
      <span className="status-dot" aria-hidden="true" />
      <span suppressHydrationWarning>{status.label}</span>
    </div>
  );
}

function Index() {
  const [shoppingMode, setShoppingMode] = useState<"retail" | "wholesale">("retail");
  const [eventsOpen, setEventsOpen] = useState(false);
  const shopPanel = shoppingMode === "retail" ? RETAIL : WHOLESALE;
  const [schoolOpen, setSchoolOpen] = useState(false);
  const [wholesaleOpen, setWholesaleOpen] = useState(false);
  const [householdOpen, setHouseholdOpen] = useState(false);
  const openedInApp = useRef(false);

  // The School and Events banners open as their own full page. The address
  // hash (#school, #events) drives it, so the phone's Back button closes it too.
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash;
      setSchoolOpen(hash === "#school");
      setEventsOpen(hash === "#events");
      setWholesaleOpen(hash === "#wholesale");
      setHouseholdOpen(hash === "#household");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const openPage = useCallback((name: "school" | "events" | "wholesale" | "household") => {
    openedInApp.current = true;
    window.location.hash = name;
  }, []);

  const closePage = useCallback(() => {
    if (openedInApp.current) {
      openedInApp.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setSchoolOpen(false);
      setEventsOpen(false);
      setWholesaleOpen(false);
      setHouseholdOpen(false);
    }
  }, []);

  const pageOpen = schoolOpen || eventsOpen || wholesaleOpen || householdOpen;

  useEffect(() => {
    document.documentElement.style.overflow = pageOpen ? "hidden" : "";
    if (!pageOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePage();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [pageOpen, closePage]);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      frame = 0;
      const distance = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      document.documentElement.style.setProperty(
        "--scroll-progress",
        String(Math.min(1, window.scrollY / distance)),
      );
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="site-shell">
      <div className="scroll-progress" aria-hidden="true" />

      <header className="site-header">
        <div className="header-inner">
          <a className="brand-lockup" href="#top" aria-label="Levyous Food Store, back to top">
            <img className="brand-logo" src="/levyous-mark.png" alt="Levyous Food Store" />
            <span className="brand-lockup-copy">
              <strong>Levyous</strong>
              <small>Food Store · Solai</small>
            </span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <WhatsAppLink
              message={RETAIL.message}
              className="button button--outline button--small header-whatsapp"
            >
              <MessageCircle aria-hidden="true" /> WhatsApp
            </WhatsAppLink>
            <CallLink className="button button--primary button--small">Call us</CallLink>
          </div>
        </div>
      </header>

      <nav className="mobile-nav" aria-label="Jump to a section">
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>

      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow eyebrow--pill">{PAGE_COPY.heroEyebrow}</p>
              <h1 id="hero-title">
                <span className="hero-title-line">{PAGE_COPY.heroTitleLead}</span>
                <span className="hero-title-line hero-title-accent">
                  {PAGE_COPY.heroTitleAccent}
                </span>
                <span className="hero-title-line">{PAGE_COPY.heroTitleEnd}</span>
              </h1>
              <p className="hero-description">
                <strong>{STORE.name}</strong> — {PAGE_COPY.heroDescription}
              </p>
              <div className="hero-actions">
                <WhatsAppLink
                  message={RETAIL.message}
                  className="button button--accent button--large"
                >
                  <MessageCircle aria-hidden="true" /> Order on WhatsApp
                </WhatsAppLink>
                <a className="button button--light button--large" href="#shop">
                  See what we sell <ArrowRight aria-hidden="true" />
                </a>
              </div>
              {!STORE.hoursConfirmed && (
                <p className="hero-footnote">
                  Opening hours shown are samples awaiting confirmation.
                </p>
              )}
            </div>
            <div className="hero-media">
              <img className="hero-seal" src="/levyous-mark.png" alt="" width={72} height={63} />
              <picture className="hero-photo">
                <source
                  type="image/avif"
                  srcSet={`${avif480} 480w, ${avif800} 800w, ${avif1200} 1200w, ${avif1672} 1672w`}
                  sizes="(min-width: 960px) 50vw, 100vw"
                />
                <source
                  type="image/webp"
                  srcSet={`${webp480} 480w, ${webp800} 800w, ${webp1200} 1200w, ${webp1672} 1672w`}
                  sizes="(min-width: 960px) 50vw, 100vw"
                />
                <img
                  src={webp1200}
                  alt="The Levyous shopfront in Murram, Solai, painted purple and orange with blue doors"
                  width={1672}
                  height={941}
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
              <div className="hero-card">
                <span className="hero-card-icon">
                  <MapPin aria-hidden="true" />
                </span>
                <div>
                  <strong>{STORE.location}</strong>
                  <OpenStatus />
                </div>
              </div>
            </div>
          </div>
          <ul className="highlights">
            {PAGE_COPY.heroHighlights.map((item) => {
              const Icon = highlightIcons[item.icon];
              return (
                <li key={item.title}>
                  <span className="highlight-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="banner-stack">
          <SchoolShop
            open={schoolOpen}
            onToggle={() => (schoolOpen ? closePage() : openPage("school"))}
          />

          <section
            className="events"
            id="events"
            aria-label="Shopping for weddings and events"
            data-open={eventsOpen}
          >
            <button
              type="button"
              className="events-tab"
              aria-expanded={eventsOpen}
              aria-controls="events-panel"
              onClick={() => (eventsOpen ? closePage() : openPage("events"))}
            >
              <span className="events-tab-icon">
                <PartyPopper aria-hidden="true" />
              </span>
              <span className="events-tab-copy">
                <strong>{EVENTS.bannerTitle}</strong>
                <small>{EVENTS.bannerNote}</small>
              </span>
              <ChevronDown className="events-tab-chevron" aria-hidden="true" />
            </button>
            <div className="events-panel" id="events-panel" inert={!eventsOpen}>
              <div className="page-bar">
                <span className="page-bar-title">{EVENTS.bannerTitle}</span>
                <button
                  type="button"
                  className="page-close"
                  aria-label="Close and go back to the main page"
                  onClick={closePage}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <div className="events-panel-inner">
                <div className="events-body">
                  <div className="events-copy">
                    <h2>{EVENTS.title}</h2>
                    <p>{EVENTS.description}</p>
                    <WhatsAppLink message={EVENTS.message} className="button button--accent">
                      <MessageCircle aria-hidden="true" />
                      Send your event list
                    </WhatsAppLink>
                  </div>
                  <ul className="events-items">
                    {EVENTS.items.map((item) => {
                      const Icon = eventIcons[item.icon];
                      return (
                        <li key={item.name}>
                          <Icon aria-hidden="true" />
                          {item.name}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="section" id="shop" aria-labelledby="shop-title">
          <div className="section-head">
            <div className="section-heading">
              <p className="eyebrow">Your list, your way</p>
              <h2 id="shop-title">{PAGE_COPY.retailTitle}</h2>
              <p>{PAGE_COPY.retailDescription}</p>
            </div>
            <div className="mode-switch" role="tablist" aria-label="Choose how to buy">
              <button
                type="button"
                role="tab"
                aria-selected={shoppingMode === "retail"}
                aria-controls="retail-panel"
                onClick={() => setShoppingMode("retail")}
              >
                <ShoppingBag aria-hidden="true" /> Retail
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={shoppingMode === "wholesale"}
                aria-controls="wholesale-panel"
                onClick={() => setShoppingMode("wholesale")}
              >
                <PackageCheck aria-hidden="true" /> Wholesale
              </button>
            </div>
          </div>

          <div
            id={`${shoppingMode}-panel`}
            key={shoppingMode}
            role="tabpanel"
            className="wholesale-panel"
          >
            <div className="wholesale-intro">
              <p className="eyebrow">{shopPanel.eyebrow}</p>
              <h3>{shopPanel.title}</h3>
              <p>{shopPanel.description}</p>
              <ul className="benefit-list">
                {shopPanel.benefits.map((benefit) => (
                  <li key={benefit}>
                    <Check aria-hidden="true" /> {benefit}
                  </li>
                ))}
              </ul>
              {shoppingMode === "retail" && (
                <button
                  type="button"
                  className="button button--primary wholesale-link"
                  onClick={() => openPage("household")}
                >
                  {HOUSEHOLD_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              )}
              {shoppingMode === "wholesale" && (
                <button
                  type="button"
                  className="button button--primary wholesale-link"
                  onClick={() => openPage("wholesale")}
                >
                  {WHOLESALE_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              )}
            </div>
            <ol className="wholesale-steps">
              {shopPanel.steps.map((step) => (
                <li className="wholesale-step" key={step.number}>
                  <span>{step.number}</span>
                  <div>
                    <h4>{step.title}</h4>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <WholesalePage open={wholesaleOpen} onClose={closePage} />
        <HouseholdPage open={householdOpen} onClose={closePage} />

        <section className="areas-section" id="areas" aria-labelledby="areas-title">
          <div className="areas-inner">
            <div className="areas-copy">
              <p className="eyebrow">Close to home</p>
              <h2 id="areas-title">{PAGE_COPY.areasTitle}</h2>
              <p>{PAGE_COPY.areasDescription}</p>
            </div>
            <AreaPins />
          </div>
        </section>

        {STORE.googleReviewUrl && (
          <section className="section review-band" aria-labelledby="reviews-title">
            <h2 id="reviews-title">{PAGE_COPY.reviewTitle}</h2>
            <a
              href={STORE.googleReviewUrl}
              target="_blank"
              rel="noreferrer"
              className="button button--outline"
            >
              Leave a Google review <ArrowRight aria-hidden="true" />
            </a>
          </section>
        )}

        <section className="section" id="visit" aria-labelledby="visit-title">
          <div className="visit-grid">
            <div className="visit-copy">
              <p className="eyebrow">Visit the store</p>
              <h2 id="visit-title">{PAGE_COPY.visitTitle}</h2>
              <div className="visit-actions">
                <CallLink className="button button--primary">Call the shop</CallLink>
                {STORE.googleMapsConfirmed && (
                  <a
                    className="button button--outline"
                    href={STORE.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin aria-hidden="true" /> Get directions
                  </a>
                )}
              </div>
            </div>
            <div className="info-card">
              <div className="info-row">
                <span className="info-icon">
                  <MapPin aria-hidden="true" />
                </span>
                <div>
                  <h3>Where we are</h3>
                  <p className="info-note">{STORE.address}</p>
                </div>
              </div>
              <div className="info-row">
                <span className="info-icon">
                  <Clock3 aria-hidden="true" />
                </span>
                <div>
                  <h3>Opening hours</h3>
                  {hoursSummary.map((group) => (
                    <p className="info-main" key={group.days}>
                      {group.days}
                      <span>{group.time}</span>
                    </p>
                  ))}
                  {!STORE.hoursConfirmed && (
                    <p className="info-note">Sample hours. Please confirm before visiting.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section faq-section" id="faq" aria-labelledby="faq-title">
          <div className="faq-grid">
            <div className="faq-intro">
              <p className="eyebrow">Good to know</p>
              <h2 id="faq-title">Before you shop.</h2>
              <p>{PAGE_COPY.faqIntro}</p>
              <WhatsAppLink message={RETAIL.message} className="button button--outline">
                <MessageCircle aria-hidden="true" /> Ask us on WhatsApp
              </WhatsAppLink>
            </div>
            <div className="faq-list">
              {FAQS.map((faq, index) => (
                <details className="faq-item" key={faq.question} open={index === 0}>
                  <summary>
                    {faq.question}
                    <Plus aria-hidden="true" />
                  </summary>
                  <div className="faq-answer">{faq.answer}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-band" aria-labelledby="cta-title">
          <div className="cta-inner">
            <div>
              <h2 id="cta-title">{PAGE_COPY.ctaTitle}</h2>
              <p>{PAGE_COPY.ctaText}</p>
            </div>
            <div className="cta-actions">
              <WhatsAppLink
                message={RETAIL.message}
                className="button button--accent button--large"
              >
                <MessageCircle aria-hidden="true" /> Send your list
              </WhatsAppLink>
              {STORE.phoneDisplay && (
                <CallLink className="button button--light button--large">
                  Call {STORE.phoneDisplay}
                </CallLink>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <a className="brand-lockup" href="#top">
              <img className="brand-logo" src="/levyous-mark.png" alt="Levyous Food Store" />
              <span className="brand-lockup-copy">
                <strong>{STORE.name}</strong>
                <small>Retail + wholesale</small>
              </span>
            </a>
            <p>Everyday food and household essentials for local families and small businesses.</p>
          </div>
          <div className="footer-links">
            <h2>Find us</h2>
            <span>
              <MapPin aria-hidden="true" /> Murram, Solai
            </span>
            <span>
              <Store aria-hidden="true" /> Past Kamukunji trading centre
            </span>
          </div>
          <div className="footer-links" id="contact-details">
            <h2>Talk to us</h2>
            {STORE.phoneDisplay ? (
              <CallLink className="footer-contact-link">Call {STORE.phoneDisplay}</CallLink>
            ) : (
              <span>
                <Phone aria-hidden="true" /> Phone number being added
              </span>
            )}
            <WhatsAppLink
              message="Hello Levyous Food Store, I would like to place an order. Here is my list:"
              className="footer-whatsapp"
            >
              <MessageCircle aria-hidden="true" /> Chat on WhatsApp
            </WhatsAppLink>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {STORE.name}. Retail and wholesale.
            </span>
            <a href={STORE.googleMapsUrl} target="_blank" rel="noreferrer">
              View on Google Maps
            </a>
          </div>
        </div>
      </footer>

      <a className="to-top" href="#top" aria-label="Back to top">
        <ArrowUp aria-hidden="true" />
      </a>
    </div>
  );
}

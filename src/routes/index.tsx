import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  CupSoda,
  GlassWater,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  PackageCheck,
  PartyPopper,
  Phone,
  Plus,
  ShoppingBag,
  Store,
  Wheat,
} from "lucide-react";

import { CategoryShowcase } from "@/components/store/CategoryShowcase";
import { SchoolHeroCard, SchoolShop } from "@/components/store/SchoolShop";
import { BrandMark } from "@/components/store/StoreIllustration";
import { CallLink, DirectionsLink, WhatsAppLink } from "@/components/store/StoreActions";
import { AREAS, EVENTS, FAQS, PAGE_COPY, STORE, WHOLESALE } from "@/config/store";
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

const title = "Levyous Food Store – Retail and wholesale in Marram, Solai";
const description =
  "Shop groceries, school items, drinks and household essentials in Marram, Solai. Retail for families and wholesale for kiosks, dukas and small shops.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "GroceryStore",
          name: STORE.name,
          description,
          address: {
            "@type": "PostalAddress",
            streetAddress: "Marram area, past Kamukunji trading centre",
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
          areaServed: [...AREAS],
          ...(STORE.googleMapsConfirmed ? { hasMap: STORE.googleMapsUrl } : {}),
        }),
      },
    ],
  }),
  component: Index,
});

function OpenStatus() {
  const [status, setStatus] = useState<StoreStatus | null>(null);

  useEffect(() => {
    const update = () => setStatus(getStoreStatus(new Date(), STORE.hours));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="status-badge" data-open={status?.isOpen}>
      <span className="status-dot" aria-hidden="true" />
      <span>{status?.label ?? "Checking today’s hours…"}</span>
    </div>
  );
}

function Index() {
  const [shoppingMode, setShoppingMode] = useState<"retail" | "wholesale">("retail");
  const [eventsOpen, setEventsOpen] = useState(false);
  const [schoolOpen, setSchoolOpen] = useState(false);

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

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [shoppingMode]);

  return (
    <div className="site-shell">
      <div className="scroll-progress" aria-hidden="true" />

      <header className="site-header">
        <div className="header-inner">
          <a className="brand-lockup" href="#top" aria-label="Levyous Food Store, back to top">
            <BrandMark small />
            <span className="brand-lockup-copy">
              <strong>Levyous</strong>
              <small>Food Store · Solai</small>
            </span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="#shop">Shop</a>
            <a href="#school" onClick={() => setSchoolOpen(true)}>
              School
            </a>
            <a href="#events" onClick={() => setEventsOpen(true)}>
              Events
            </a>
            <a href="#visit">Visit</a>
            <a href="#faq">FAQs</a>
          </nav>
          <CallLink className="button button--primary button--small">Call us</CallLink>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">{PAGE_COPY.heroEyebrow}</p>
            <h1 id="hero-title">
              <span className="hero-title-line">{PAGE_COPY.heroTitleLead}</span>
              <span className="hero-title-line hero-title-accent">{PAGE_COPY.heroTitleAccent}</span>
              <span className="hero-title-line">{PAGE_COPY.heroTitleEnd}</span>
            </h1>
            <p className="hero-description">
              <strong>{STORE.name}</strong> — {PAGE_COPY.heroDescription}
            </p>
            <OpenStatus />
            <div className="hero-actions">
              <WhatsAppLink
                message="Hello Levyous Food Store, I would like to place an order. Here is my list:"
                className="button button--accent"
              >
                <MessageCircle aria-hidden="true" />
                Order on WhatsApp
              </WhatsAppLink>
              <DirectionsLink className="button button--outline">
                <Navigation aria-hidden="true" />
                Get directions
              </DirectionsLink>
            </div>
            {!STORE.hoursConfirmed && (
              <p className="hero-footnote">
                Opening hours shown are samples awaiting confirmation.
              </p>
            )}
          </div>
          <SchoolHeroCard onOpen={() => setSchoolOpen(true)} />
          <a className="sr-only" href="#shop">
            Skip to shopping categories
          </a>
        </section>

        <SchoolShop open={schoolOpen} onToggle={() => setSchoolOpen((open) => !open)} />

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
            onClick={() => setEventsOpen((open) => !open)}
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

        <section className="section" id="shop" aria-labelledby="shop-title">
          <div className="shopping-header" data-reveal>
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
                <ShoppingBag aria-hidden="true" className="mr-1 inline size-4" /> Retail
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={shoppingMode === "wholesale"}
                aria-controls="wholesale-panel"
                onClick={() => setShoppingMode("wholesale")}
              >
                <PackageCheck aria-hidden="true" className="mr-1 inline size-4" /> Wholesale
              </button>
            </div>
          </div>

          {shoppingMode === "retail" ? (
            <div id="retail-panel" role="tabpanel">
              <CategoryShowcase />
            </div>
          ) : (
            <div id="wholesale-panel" role="tabpanel" className="wholesale-panel" data-reveal>
              <div className="wholesale-intro">
                <p className="eyebrow">{WHOLESALE.eyebrow}</p>
                <h3>{WHOLESALE.title}</h3>
                <p>{WHOLESALE.description}</p>
                <ul className="benefit-list">
                  {WHOLESALE.benefits.map((benefit) => (
                    <li key={benefit}>
                      <Check aria-hidden="true" /> {benefit}
                    </li>
                  ))}
                </ul>
                <WhatsAppLink message={WHOLESALE.message} className="button button--cream">
                  <MessageCircle aria-hidden="true" />
                  Request wholesale prices
                </WhatsAppLink>
              </div>
              <div className="wholesale-steps">
                {WHOLESALE.steps.map((step) => (
                  <div className="wholesale-step" key={step.number}>
                    <span>{step.number}</span>
                    <h4>{step.title}</h4>
                    <p>{step.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="areas-section" id="areas" aria-labelledby="areas-title">
          <div className="areas-inner" data-reveal>
            <div className="areas-copy">
              <p className="eyebrow">Close to home</p>
              <h2 id="areas-title">{PAGE_COPY.areasTitle}</h2>
              <p>{PAGE_COPY.areasDescription}</p>
            </div>
            <div className="areas-side">
              <ul className="area-chips">
                {AREAS.map((area) => (
                  <li key={area}>
                    <MapPin aria-hidden="true" />
                    {area}
                  </li>
                ))}
              </ul>
              <WhatsAppLink
                message="Hello Levyous Food Store, I would like to ask about shopping or delivery in my area. I am in:"
                className="button button--cream"
              >
                <MessageCircle aria-hidden="true" /> Ask about your area
              </WhatsAppLink>
            </div>
          </div>
        </section>

        <section className="section" id="visit" aria-labelledby="visit-title">
          <div className="visit-copy" data-reveal>
            <p className="eyebrow">Visit the store</p>
            <h2 id="visit-title">{PAGE_COPY.visitTitle}</h2>
          </div>
          <div className="visit-grid">
            <div className="map-card" data-reveal>
              <iframe
                title="Map showing the Marram area in Solai, Nakuru County"
                src={STORE.googleMapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="map-label">
                <div>
                  <strong>{STORE.name}</strong>
                  <span>
                    {STORE.googleMapsConfirmed
                      ? "Past Kamukunji trading centre"
                      : "Marram area map · exact pin being added"}
                  </span>
                </div>
                <DirectionsLink className="button button--primary button--small">Go</DirectionsLink>
              </div>
            </div>
            <div className="info-card" data-reveal>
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
                  <Phone aria-hidden="true" />
                </span>
                <div>
                  <h3>Call the shop</h3>
                  <a className="info-link" href={`tel:${STORE.phoneHref}`}>
                    {STORE.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {STORE.googleReviewUrl && (
          <section className="section review-band" aria-labelledby="reviews-title" data-reveal>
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

        <section className="section faq-section" id="faq" aria-labelledby="faq-title">
          <div className="section-heading" data-reveal>
            <p className="eyebrow">Good to know</p>
            <h2 id="faq-title">Before you shop.</h2>
          </div>
          <div className="faq-list" data-reveal>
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
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <a className="brand-lockup" href="#top">
              <BrandMark small />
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
              <MapPin aria-hidden="true" /> Marram, Solai
            </span>
            <a href={STORE.googleMapsUrl} target="_blank" rel="noreferrer">
              <Navigation aria-hidden="true" /> Get directions
            </a>
          </div>
          <div className="footer-links" id="contact-details">
            <h2>Talk to us</h2>
            {STORE.phoneDisplay ? (
              <a href={`tel:${STORE.phoneHref}`}>
                <Phone aria-hidden="true" /> {STORE.phoneDisplay}
              </a>
            ) : (
              <span>
                <Phone aria-hidden="true" /> Phone number being added
              </span>
            )}
            <WhatsAppLink
              message="Hello Levyous Food Store, I would like to make an enquiry."
              className=""
            >
              <MessageCircle aria-hidden="true" /> WhatsApp the shop
            </WhatsAppLink>
            <span>
              <Store aria-hidden="true" /> Past Kamukunji trading centre
            </span>
          </div>
          <div className="footer-bottom">
            © {new Date().getFullYear()} {STORE.name}. Retail and wholesale.
          </div>
        </div>
      </footer>

      <nav className="mobile-actions" aria-label="Quick contact actions">
        <CallLink className="button">Call</CallLink>
        <WhatsAppLink
          message="Hello Levyous Food Store, I would like to place an order. Here is my list:"
          className="button button--mobile-primary"
        >
          <MessageCircle aria-hidden="true" /> WhatsApp
        </WhatsAppLink>
        <a href={STORE.googleMapsUrl} target="_blank" rel="noreferrer" className="button">
          <Navigation aria-hidden="true" /> Directions
        </a>
      </nav>
    </div>
  );
}

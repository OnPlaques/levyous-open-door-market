import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUp,
  ArrowRight,
  Check,
  ChevronDown,
  Menu,
  Clock3,
  CupSoda,
  GlassWater,
  GraduationCap,
  MapPin,
  MessageCircle,
  Package,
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
  AGRI_PAGE,
  FAQ_VISIBLE,
  FAQS,
  SPARES_PAGE,
  HOUSEHOLD_PAGE,
  SCHOOL,
  PAGE_COPY,
  RETAIL,
  STORE,
  WHOLESALE,
  WHOLESALE_PAGE,
} from "@/config/store";
import avif480 from "@/assets/hero/shop-480.avif";
import flourImg from "@/assets/shop/flour-wide.webp";
import riceImg from "@/assets/shop/rice-wide.webp";
import diapersImg from "@/assets/shop/diapers-wide.webp";
import bikeImg from "@/assets/shop/bike-wide.webp";
import hotpotsImg from "@/assets/shop/hotpots-wide.webp";
import avif800 from "@/assets/hero/shop-800.avif";
import avif1200 from "@/assets/hero/shop-1200.avif";
import avif1672 from "@/assets/hero/shop-1672.avif";
import webp480 from "@/assets/hero/shop-480.webp";
import webp800 from "@/assets/hero/shop-800.webp";
import webp1200 from "@/assets/hero/shop-1200.webp";
import webp1672 from "@/assets/hero/shop-1672.webp";
import cattleImg from "@/assets/shop/cattle-wide.webp";
import cookwareImg from "@/assets/shop/cookware-wide.webp";
import hotpotImg from "@/assets/shop/hotpot-wide.webp";
import maizeImg from "@/assets/shop/maize-wide.webp";
import sparesImg from "@/assets/shop/spares-wide.webp";
import { HouseholdPage } from "@/components/store/HouseholdPage";
import { SocialLinks } from "@/components/store/SocialLinks";
import { PriceListPage } from "@/components/store/PriceListPage";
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
const MENU_SHOP = [
  { href: "#household", label: "Household and utensils" },
  { href: "#school", label: "School supplies" },
  { href: "#agri", label: "Farm supplies" },
  { href: "#spares", label: "Spare parts" },
  { href: "#wholesale", label: "Wholesale for shops" },
];
const MENU_MORE = [
  { href: "#events", label: "Weddings and events" },
  { href: "#visit", label: "Find us" },
  { href: "#faq", label: "FAQs" },
];

const title = "Levyous Food Store – Retail and wholesale in Murram, Solai";
const description =
  "Shop groceries, household items, school supplies, farm supplies and spare parts in Murram, Solai. Retail for families and wholesale for kiosks, dukas and small shops.";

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
            streetAddress: "Murram, past Kamukunji trading centre",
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
  const [eventsOpen, setEventsOpen] = useState(false);
  const [schoolOpen, setSchoolOpen] = useState(false);
  const [wholesaleOpen, setWholesaleOpen] = useState(false);
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [agriOpen, setAgriOpen] = useState(false);
  const [sparesOpen, setSparesOpen] = useState(false);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
      setAgriOpen(hash === "#agri");
      setSparesOpen(hash === "#spares");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const openPage = useCallback(
    (name: "school" | "events" | "wholesale" | "household" | "agri" | "spares") => {
      openedInApp.current = true;
      window.location.hash = name;
    },
    [],
  );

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
      setAgriOpen(false);
      setSparesOpen(false);
    }
  }, []);

  // The menu closes on Escape, on a tap outside it, or when a page opens.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    const onTap = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest(".site-header")) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onTap);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onTap);
    };
  }, [menuOpen]);

  // An open answer closes once it has scrolled out of view.
  useEffect(() => {
    const onScroll = () => {
      document.querySelectorAll<HTMLDetailsElement>(".faq-item[open]").forEach((item) => {
        const box = item.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) item.open = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const pageOpen =
    schoolOpen || eventsOpen || wholesaleOpen || householdOpen || agriOpen || sparesOpen;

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

  const otherAreas = AREAS.filter((area) => area !== "Murram");
  const servingList =
    otherAreas.length > 1
      ? `${otherAreas.slice(0, -1).join(", ")} and ${otherAreas[otherAreas.length - 1]}`
      : otherAreas.join("");

  return (
    <div className="site-shell">
      <div className="scroll-progress" aria-hidden="true" />

      <header className="site-header">
        <div className="header-inner">
          <a className="brand-lockup" href="#top" aria-label="Levyous Food Store, back to top">
            <img className="brand-logo" src="/levyous-mark.png" alt="Levyous Food Store" />
            <span className="brand-lockup-copy">
              <strong>Levyous</strong>
              <small>Food Store</small>
            </span>
          </a>
          <div className="header-actions">
            <button
              type="button"
              className="menu-button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
          <nav
            className="site-menu"
            id="site-menu"
            aria-label="Main menu"
            hidden={!menuOpen}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setMenuOpen(false);
            }}
          >
            <p className="site-menu-title">What we sell</p>
            {MENU_SHOP.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <p className="site-menu-title">More</p>
            {MENU_MORE.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <CallLink className="button button--primary site-menu-call">Call the shop</CallLink>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <picture className="hero-photo">
            <source
              type="image/avif"
              srcSet={`${avif480} 480w, ${avif800} 800w, ${avif1200} 1200w, ${avif1672} 1558w`}
              sizes="100vw"
            />
            <source
              type="image/webp"
              srcSet={`${webp480} 480w, ${webp800} 800w, ${webp1200} 1200w, ${webp1672} 1558w`}
              sizes="100vw"
            />
            <img
              src={webp1672}
              alt="The Levyous shopfront in Murram, painted purple and orange with blue doors"
              width={1558}
              height={792}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <div className="hero-inner">
            <p className="eyebrow eyebrow--pill">{PAGE_COPY.heroEyebrow}</p>
            <h1 id="hero-title">
              <span className="hero-title-line">{PAGE_COPY.heroTitleLead}</span>
              <span className="hero-title-line">{PAGE_COPY.heroTitleAccent}</span>
              <span className="hero-title-line">{PAGE_COPY.heroTitleEnd}</span>
            </h1>
            <p className="hero-description">{PAGE_COPY.heroDescription}</p>
            <div className="hero-actions">
              <a className="button button--accent button--large" href="#shop">
                See what we sell
              </a>
            </div>
          </div>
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
          <div className="section-heading section-heading--center">
            <p className="eyebrow">What we sell</p>
            <h2 id="shop-title">{PAGE_COPY.retailTitle}</h2>
          </div>
          <div className="buy-grid">
            <article className="buy-item" id="retail" aria-labelledby="retail-title">
              <div className="buy-media">
                <img
                  src={cookwareImg}
                  data-fit="white"
                  alt="A set of blue non-stick pots and pans"
                  width={144}
                  height={144}
                  decoding="async"
                  fetchPriority="low"
                />
                <img
                  src={hotpotImg}
                  alt="Stainless steel hot pots with glass lids"
                  width={144}
                  height={162}
                  decoding="async"
                  fetchPriority="low"
                />
                <img
                  src={hotpotsImg}
                  alt="A set of four steel serving pots with lids"
                  width={360}
                  height={251}
                  decoding="async"
                  fetchPriority="low"
                />
              </div>
              <div className="buy-body">
                <p className="eyebrow">Retail</p>
                <h3 id="retail-title">{RETAIL.title}</h3>
                <p>{RETAIL.description}</p>
                <button type="button" className="text-link" onClick={() => openPage("household")}>
                  {HOUSEHOLD_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
            <article
              className="buy-item buy-item--wholesale"
              id="wholesale"
              aria-labelledby="wholesale-title"
            >
              <div className="buy-media">
                {[
                  { src: flourImg, alt: "Packets of maize flour stacked high" },
                  { src: riceImg, alt: "Sacks of rice" },
                  { src: diapersImg, alt: "Packs of baby diapers" },
                ].map((image) => (
                  <img
                    key={image.src}
                    src={image.src}
                    alt={image.alt}
                    width={300}
                    height={400}
                    decoding="async"
                    fetchPriority="low"
                  />
                ))}
              </div>
              <div className="buy-body">
                <p className="eyebrow">Wholesale</p>
                <h3 id="wholesale-title">{WHOLESALE.title}</h3>
                <p>{WHOLESALE.description}</p>
                <button type="button" className="text-link" onClick={() => openPage("wholesale")}>
                  {WHOLESALE_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
            <article className="buy-item" id="farm" aria-labelledby="farm-title">
              <div className="buy-media">
                <img
                  src={cattleImg}
                  alt="A cow and her calf"
                  width={144}
                  height={144}
                  decoding="async"
                  fetchPriority="low"
                />
                <img
                  src={maizeImg}
                  alt="Maize growing on the farm"
                  width={144}
                  height={144}
                  decoding="async"
                  fetchPriority="low"
                />
              </div>
              <div className="buy-body">
                <p className="eyebrow">For farmers</p>
                <h3 id="farm-title">{AGRI_PAGE.bannerTitle}</h3>
                <p>Animal salt, animal medicines, pesticides, seeds and more, with prices.</p>
                <button type="button" className="text-link" onClick={() => openPage("agri")}>
                  {AGRI_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
            <article className="buy-item" id="parts" aria-labelledby="parts-title">
              <div className="buy-media">
                <img
                  src={bikeImg}
                  data-fit="white"
                  alt="A motorbike wheel with spare parts"
                  width={166}
                  height={166}
                  decoding="async"
                  fetchPriority="low"
                />
                <img
                  src={sparesImg}
                  alt="Motorbike spare parts"
                  width={144}
                  height={144}
                  decoding="async"
                  fetchPriority="low"
                />
              </div>
              <div className="buy-body">
                <p className="eyebrow">For machines and vehicles</p>
                <h3 id="parts-title">{SPARES_PAGE.bannerTitle}</h3>
                <p>Spare parts we keep in the shop, with prices.</p>
                <button type="button" className="text-link" onClick={() => openPage("spares")}>
                  {SPARES_PAGE.linkLabel} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </section>

        <WholesalePage open={wholesaleOpen} onClose={closePage} />
        <HouseholdPage open={householdOpen} onClose={closePage} />
        <PriceListPage list="agri" copy={AGRI_PAGE} open={agriOpen} onClose={closePage} />
        <PriceListPage list="spares" copy={SPARES_PAGE} open={sparesOpen} onClose={closePage} />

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

        <section className="section find" id="visit" aria-labelledby="visit-title">
          <div className="find-card">
            <div className="find-copy">
              <h2 id="visit-title">{PAGE_COPY.visitTitle}</h2>
              <p className="find-address">
                <MapPin aria-hidden="true" /> {STORE.address}
              </p>
              <div className="find-hours">
                <Clock3 aria-hidden="true" />
                <div>
                  {hoursSummary.map((group) => (
                    <p key={group.days}>
                      {group.days} <span>{group.time}</span>
                    </p>
                  ))}
                  {!STORE.hoursConfirmed && (
                    <small>Sample hours. Please confirm before visiting.</small>
                  )}
                </div>
              </div>
              {servingList && (
                <p className="find-serving">
                  {PAGE_COPY.servingLabel} {servingList}.
                </p>
              )}
            </div>
            <div className="find-side">
              <p className="find-side-title">Prefer to order first?</p>
              <p>Send your list and we will have it ready.</p>
              <WhatsAppLink message={RETAIL.message} className="button button--accent">
                <MessageCircle aria-hidden="true" /> Order on WhatsApp
              </WhatsAppLink>
              <CallLink className="button button--light">Call the shop</CallLink>
              {STORE.googleMapsConfirmed && (
                <a
                  className="button button--light"
                  href={STORE.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="section faq-section" id="faq" aria-labelledby="faq-title">
          <div className="section-heading section-heading--center">
            <p className="eyebrow">Good to know</p>
            <h2 id="faq-title">Before you shop.</h2>
          </div>
          <div className="faq-list">
            {(showAllFaqs ? FAQS : FAQS.slice(0, FAQ_VISIBLE)).map((faq) => (
              <details className="faq-item" key={faq.question} {...{ name: "faq" }}>
                <summary>
                  {faq.question}
                  <Plus aria-hidden="true" />
                </summary>
                <div className="faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
          {FAQS.length > FAQ_VISIBLE ? (
            <button
              type="button"
              className="faq-more"
              aria-expanded={showAllFaqs}
              onClick={() => setShowAllFaqs((value) => !value)}
            >
              {showAllFaqs ? "Show fewer questions" : "See more questions"}
            </button>
          ) : null}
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
            <p>Groceries, household items, school supplies, farm supplies and spare parts.</p>
            <SocialLinks message={RETAIL.message} />
          </div>
          <nav className="footer-col" aria-label="Shop">
            <h3>Shop</h3>
            <a href="#household">Household and utensils</a>
            <a href="#school">School supplies</a>
            <a href="#agri">Farm supplies</a>
            <a href="#spares">Spare parts</a>
            <a href="#wholesale">Wholesale for shops</a>
          </nav>
          <div className="footer-col">
            <h3>Visit us</h3>
            <p>{STORE.address}</p>
            {hoursSummary.map((group) => (
              <p key={group.days}>
                {group.days} <span>{group.time}</span>
              </p>
            ))}
            {STORE.phoneDisplay ? (
              <CallLink className="footer-call">{STORE.phoneDisplay}</CallLink>
            ) : null}
          </div>
        </div>
        <p className="footer-bottom">
          © {new Date().getFullYear()} {STORE.name}
        </p>
      </footer>

      <a className="to-top" href="#top" aria-label="Back to top">
        <ArrowUp aria-hidden="true" />
      </a>
    </div>
  );
}

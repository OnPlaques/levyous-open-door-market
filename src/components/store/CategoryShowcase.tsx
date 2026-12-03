import { useEffect, useRef } from "react";
import { Apple, ArrowUpRight, CookingPot, Cookie, CupSoda, Sparkles, SprayCan } from "lucide-react";

import { CATEGORIES } from "@/config/store";
import { WhatsAppLink } from "./StoreActions";

const icons = {
  basket: CookingPot,
  carrot: Apple,
  spray: SprayCan,
  cup: CupSoda,
  cookie: Cookie,
  sparkles: Sparkles,
};

export function CategoryShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const distance = Math.max(rect.height - window.innerHeight, 1);
      const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, -rect.top / distance));
      section.style.setProperty("--category-scale", String(0.76 + progress * 0.24));
      section.style.setProperty("--category-lift", `${(1 - progress) * 42}px`);
      section.style.setProperty("--category-opacity", String(0.6 + progress * 0.4));
      section.style.setProperty("--scroll-progress", String(progress));
    };

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    reducedMotion.addEventListener("change", requestUpdate);
    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      reducedMotion.removeEventListener("change", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="category-scroll" ref={sectionRef}>
      <div className="category-sticky">
        <div className="scroll-instruction" aria-hidden="true">
          <span>Scroll to open the shelves</span>
          <span className="scroll-instruction-line" />
          <span>Tap a category to ask</span>
        </div>
        <ul className="category-grid" aria-label="Shop by category">
          {CATEGORIES.map((category, index) => {
            const Icon = icons[category.icon];
            return (
              <li className="contents" key={category.name}>
                <WhatsAppLink
                  message={category.message}
                  className={`category-card category-card--${category.accent}`}
                  ariaLabel={`Ask about ${category.name} on WhatsApp`}
                >
                  <div className="category-card-top">
                    <span className="category-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <ArrowUpRight className="category-arrow" aria-hidden="true" />
                  </div>
                  <div>
                    <h3>{category.name}</h3>
                    <p>{category.note}</p>
                  </div>
                  <span className="category-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </WhatsAppLink>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

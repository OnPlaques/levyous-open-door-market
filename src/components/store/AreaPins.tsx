import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { MapPin } from "lucide-react";

import { AREAS, AREA_REGION } from "@/config/store";

// Pins drop in once, when the section first scrolls into view, then stay put.
export function AreaPins() {
  const ref = useRef<HTMLDivElement>(null);
  const [dropped, setDropped] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setDropped(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDropped(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="area-map" ref={ref} data-dropped={dropped}>
      <noscript>
        <style>{".area-pin{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <p className="area-map-region">
        <MapPin aria-hidden="true" />
        <strong>{AREA_REGION}</strong>
        <span>and everywhere inside it</span>
      </p>
      <ul className="area-pins" aria-label={`Places we serve inside ${AREA_REGION}`}>
        {AREAS.map((area, index) => (
          <li className="area-pin" data-home={area === "Marram"} key={area} style={{ "--i": index } as CSSProperties}>
            <span className="area-pin-mark" aria-hidden="true">
              <MapPin />
            </span>
            <span className="area-pin-name">{area}</span>
            {area === "Marram" && <small className="area-pin-note">Our shop</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}

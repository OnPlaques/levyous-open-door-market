import { MapPin } from "lucide-react";

import { AREAS, AREA_REGION } from "@/config/store";

// Always visible and identical on the server and in the browser, so nothing
// appears or moves after the page opens.
export function AreaPins() {
  return (
    <div className="area-map">
      <p className="area-map-region">
        <MapPin aria-hidden="true" />
        <strong>{AREA_REGION}</strong>
        <span>and everywhere inside it</span>
      </p>
      <ul className="area-pins" aria-label={`Places we serve inside ${AREA_REGION}`}>
        {AREAS.map((area) => (
          <li className="area-pin" data-home={area === "Murram"} key={area}>
            <span className="area-pin-mark" aria-hidden="true">
              <MapPin />
            </span>
            <span className="area-pin-name">{area}</span>
            {area === "Murram" && <small className="area-pin-note">Our shop</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}

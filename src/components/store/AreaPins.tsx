import { MapPin } from "lucide-react";

import { AREAS, AREA_REGION, STORE } from "@/config/store";

// Always visible and identical on the server and in the browser, so nothing
// appears or moves after the page opens.
export function AreaPins() {
  return (
    <div className="area-map">
      <div className="area-map-shop">
        <span className="area-map-marker">
          <img src="/levyous-mark.png" alt="" width={56} height={49} />
        </span>
        <div>
          <p className="area-map-label">Our shop</p>
          <p className="area-map-place">{STORE.location}</p>
          <p className="area-map-note">{STORE.address}</p>
        </div>
      </div>
      <p className="area-map-region">
        <MapPin aria-hidden="true" />
        <strong>{AREA_REGION}</strong>
        <span>and everywhere inside it</span>
      </p>
      <ul className="area-pins" aria-label={`Places we serve inside ${AREA_REGION}`}>
        {AREAS.map((area) => (
          <li className="area-pin" data-home={area === "Murram"} key={area}>
            <MapPin aria-hidden="true" />
            <span className="area-pin-name">{area}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

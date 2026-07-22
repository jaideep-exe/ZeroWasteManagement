import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useEffect } from "react";
import L from "leaflet";

// Custom marker icons by status, built from inline SVG so no external icon assets are needed.
function makeIcon(color) {
  return L.divIcon({
    className: "",
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid #14201C;box-shadow:0 0 0 2px ${color}55;"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
}

const ICONS = {
  AVAILABLE: makeIcon("#E8893A"),
  CLAIMED: makeIcon("#5C7A5E"),
  COMPLETED: makeIcon("#3A5447"),
  EXPIRED: makeIcon("#9B5340")
};

// Rough center of the three served cities (Varanasi, Lucknow, Balrampur) so the
// map opens showing all of them at once instead of just one city.
const DEFAULT_CENTER = [26.4, 82.1];
const DEFAULT_ZOOM = 7;

// Automatically zooms/pans to fit every active donation marker on screen.
// Falls back to the default multi-city view when there are no donations yet.
function FitBounds({ donations }) {
  const map = useMap();

  useEffect(() => {
    if (!donations.length) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      return;
    }
    const bounds = L.latLngBounds(donations.map((d) => [d.latitude, d.longitude]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
  }, [donations, map]);

  return null;
}

export default function DonationMap({ donations, height = "420px" }) {
  return (
    <div style={{ height }} className="rounded-2xl overflow-hidden border border-char-700">
      <MapContainer center={DEFAULT_CENTER} zoom={DEFAULT_ZOOM} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds donations={donations} />
        {donations.map((d) => (
          <Marker key={d.id} position={[d.latitude, d.longitude]} icon={ICONS[d.status] || ICONS.AVAILABLE}>
            <Popup>
              <div className="text-sm">
                <strong>{d.title}</strong>
                <br />
                {d.quantity} {d.unit} · {d.status}
                <br />
                <span className="text-xs opacity-70">{d.address}</span>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

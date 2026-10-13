"use client";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Default Leaflet marker icons reference image files via a path that breaks
// under bundlers (webpack rewrites the URLs). Point them at a CDN instead -
// simplest fix that avoids fiddling with next.config asset copying.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Renders one pin per branch. Clicking a pin opens a popup with the branch
// name/city and a link to that branch's detail page.
export default function BranchMap({ branches }) {
  if (!branches || branches.length === 0) return null;

  const center = [
    branches.reduce((sum, b) => sum + b.latitude, 0) / branches.length,
    branches.reduce((sum, b) => sum + b.longitude, 0) / branches.length,
  ];

  return (
    <div className="border border-line" style={{ height: 420 }}>
      <MapContainer center={center} zoom={5} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {branches.map((b) => (
          <Marker key={b.id} position={[b.latitude, b.longitude]}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{b.name}</p>
                <p className="text-ink/60">{b.city}</p>
                <a href={`/service/${b.serviceId}/branch/${b.id}`} className="text-signal underline">
                  View details →
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

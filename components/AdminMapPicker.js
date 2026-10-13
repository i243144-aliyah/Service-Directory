"use client";
import { useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function ClickToPlace({ onPick }) {
  useMapEvents({ click(e) { onPick(e.latlng.lat, e.latlng.lng); } });
  return null;
}

function RecenterOnChange({ position }) {
  const map = useMap();
  if (position) map.setView(position, map.getZoom() < 10 ? 12 : map.getZoom());
  return null;
}

// Click anywhere on the map to drop/move the pin, or search an address to
// jump there first (uses OpenStreetMap's free Nominatim geocoder - no API key).
export default function AdminMapPicker({ latitude, longitude, onChange }) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const position = latitude != null && longitude != null ? [latitude, longitude] : null;
  const defaultCenter = position || [30.3753, 69.3451]; // Pakistan-ish default

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
      const results = await res.json();
      if (!results.length) {
        setSearchError("No location found for that search.");
      } else {
        onChange(parseFloat(results[0].lat), parseFloat(results[0].lon));
      }
    } catch {
      setSearchError("Address search failed — you can still click the map directly.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSearch} className="flex gap-2 mb-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search an address to jump there…"
          className="flex-1 border border-line bg-white px-3 py-2 text-sm"
        />
        <button type="submit" disabled={searching} className="border border-line px-3 py-2 text-sm bg-white disabled:opacity-50">
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
      {searchError && <p className="text-xs text-red-600 mb-2">{searchError}</p>}

      <div className="border border-line" style={{ height: 300 }}>
        <MapContainer center={defaultCenter} zoom={position ? 12 : 5} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPlace onPick={onChange} />
          <RecenterOnChange position={position} />
          {position && <Marker position={position} />}
        </MapContainer>
      </div>
      <p className="text-xs text-ink/50 mt-1">
        {position ? `Pin set at ${position[0].toFixed(5)}, ${position[1].toFixed(5)}` : "Click the map to place a pin."}
      </p>
    </div>
  );
}

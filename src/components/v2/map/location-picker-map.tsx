'use client';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { useTheme } from 'next-themes';

const TILES = {
  dark: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  light: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
};
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors';
const pinIcon = L.divIcon({ className: '', iconSize: [0, 0], html: '<span class="styra-drop"><i></i></span>' });
const NAIROBI = { lat: -1.2864, lng: 36.8172 };

function Clicks({ onPick }: { onPick: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
function Follow({ to }: { to: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (to) map.flyTo([to.lat, to.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
  }, [to, map]);
  return null;
}

/** Tap to drop the pin, drag it to fine-tune. */
export function LocationPickerMap({ value, onChange }: { value: { lat: number; lng: number } | null; onChange: (p: { lat: number; lng: number }) => void }) {
  const { resolvedTheme } = useTheme();
  const center = value ?? NAIROBI;
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={value ? 16 : 12} className="isolate z-0 h-full w-full" attributionControl>
      <TileLayer url={resolvedTheme === 'light' ? TILES.light : TILES.dark} attribution={ATTRIBUTION} />
      <Clicks onPick={onChange} />
      <Follow to={value} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={pinIcon}
          draggable
          eventHandlers={{ dragend: (e) => onChange({ lat: (e.target as L.Marker).getLatLng().lat, lng: (e.target as L.Marker).getLatLng().lng }) }}
        />
      )}
    </MapContainer>
  );
}

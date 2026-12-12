import { useMemo } from "react";
import { APIProvider, Map, AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LiveAgent, Order } from "../lib/api/endpoints";

const markerIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:14px;height:14px;background:#22C55E;border:2px solid #052e16;border-radius:999px;box-shadow:0 0 0 4px rgba(34,197,94,0.2)"></span>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function LeafletMap({
  agents,
  center,
}: {
  agents: LiveAgent[];
  center: [number, number];
}) {
  return (
    <MapContainer
      center={center}
      zoom={12}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {agents.map((a) => (
        <Marker
          key={a.agentId}
          position={[a.lastLocation.coordinates[1], a.lastLocation.coordinates[0]]}
          icon={markerIcon}
        >
          <Popup>
            <div style={{ fontSize: 12 }}>
              <strong>{a.name}</strong>
              <div>Last check-in: {fmtTime(a.lastCheckInAt)}</div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function GoogleAgentsMap({
  agents,
  center,
}: {
  agents: LiveAgent[];
  center: [number, number];
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return (
      <div className="h-full w-full relative">
        <LeafletMap agents={agents} center={center} />
        <div
          className="absolute top-3 left-3 z-[500] text-[11px] px-2 py-1 rounded-md bg-surface/90 border border-white/10 text-muted"
        >
          Google Maps key missing — showing OpenStreetMap fallback
        </div>
      </div>
    );
  }
  return (
    <APIProvider apiKey={apiKey}>
      <Map
        defaultCenter={{ lat: center[0], lng: center[1] }}
        defaultZoom={12}
        mapId="nexus-fieldforce-live"
        gestureHandling="greedy"
        disableDefaultUI={false}
        style={{ height: "100%", width: "100%" }}
        colorScheme="DARK"
      >
        {agents.map((a) => (
          <AdvancedMarker
            key={a.agentId}
            position={{ lat: a.lastLocation.coordinates[1], lng: a.lastLocation.coordinates[0] }}
            title={`${a.name} - ${fmtTime(a.lastCheckInAt)}`}
          >
            <Pin background="#22C55E" borderColor="#052e16" glyphColor="#052e16" />
          </AdvancedMarker>
        ))}
      </Map>
    </APIProvider>
  );
}

/* ts-ignore */
export function AgentMap({
  agents,
  heatmapOrders,
}: {
  agents: LiveAgent[];
  heatmapOrders?: Order[];
}) {
  const first = useMemo(() => agents[0], [agents]);
  const center: [number, number] = useMemo(
    () => first ? [first.lastLocation.coordinates[1], first.lastLocation.coordinates[0]] : [30.0444, 31.2357],
    [first],
  );

  return <GoogleAgentsMap agents={agents} center={center} />;
}
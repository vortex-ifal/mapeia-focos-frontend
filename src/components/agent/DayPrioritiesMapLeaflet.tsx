"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, OSM_ATTRIBUTION, OSM_TILE_URL } from "@/components/manager/map/map-constants";
import { createOccurrenceDivIcon } from "@/components/manager/map/leaflet-icons";
import { getAgentOccurrenceDetailsPath } from "@/controllers/agent/agent-occurrence-details.controller";
import type { AgentPriorityItem } from "@/types/agent-priorities";

function validPosition(item: AgentPriorityItem): item is AgentPriorityItem & { latitude: number; longitude: number } {
  return typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    item.latitude >= -90 && item.latitude <= 90 &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude) &&
    item.longitude >= -180 && item.longitude <= 180 &&
    !(item.latitude === 0 && item.longitude === 0);
}

export function DayPrioritiesMapLeaflet({ occurrences }: { occurrences: AgentPriorityItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const mapped = useMemo(() => occurrences.filter(validPosition), [occurrences]);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { center: DEFAULT_MAP_CENTER, zoom: DEFAULT_MAP_ZOOM, zoomControl: true });
    L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    const frame = requestAnimationFrame(() => map.invalidateSize());
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;
    markers.clearLayers();
    const bounds: L.LatLngTuple[] = [];
    mapped.forEach((occurrence, index) => {
      const coords: L.LatLngTuple = [occurrence.latitude, occurrence.longitude];
      bounds.push(coords);
      const marker = L.marker(coords, { icon: createOccurrenceDivIcon(index === 0) });
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = occurrence.displayCode;
      const location = document.createElement("p");
      location.textContent = occurrence.address;
      const link = document.createElement("a");
      link.href = getAgentOccurrenceDetailsPath(occurrence.id);
      link.textContent = "Ver ocorrência";
      link.className = "font-bold text-mf-primary underline";
      popup.append(title, location, link);
      marker.bindPopup(popup);
      markers.addLayer(marker);
    });
    if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28], maxZoom: 16 });
    else if (bounds.length === 1) map.setView(bounds[0], 16);
    else map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
    const frame = requestAnimationFrame(() => map.invalidateSize());
    return () => cancelAnimationFrame(frame);
  }, [mapped]);

  return (
    <section aria-label="Mapa das prioridades do dia">
      <div ref={containerRef} role="region" aria-label="Mapa interativo das prioridades do dia"
        className="h-[430px] w-full rounded-mf-md border border-mf-border bg-mf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mf-primary" tabIndex={0} />
      {mapped.length === 0 ? (
        <p role="status" className="mt-3 rounded-mf-md bg-mf-info-soft p-3 text-mf-label text-mf-info">
          Nenhuma ocorrência atribuída possui coordenadas válidas. Consulte os endereços na lista.
        </p>
      ) : (
        <p className="mt-2 text-mf-caption text-mf-muted">
          {mapped.length} de {occurrences.length} ocorrência(s) com localização no mapa. Toque em um marcador para consultar a ocorrência.
        </p>
      )}
      {mapped.length < occurrences.length && mapped.length > 0 ? (
        <p className="mt-2 text-mf-label text-mf-muted">Sem localização exata:</p>
      ) : null}
      {mapped.length < occurrences.length ? (
        <ul className="mt-1 space-y-1 text-mf-label">
          {occurrences.filter((item) => !validPosition(item)).map((item) => (
            <li key={item.id}>
              <Link className="font-semibold text-mf-primary underline" href={getAgentOccurrenceDetailsPath(item.id)}>
                {item.displayCode} — {item.address}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

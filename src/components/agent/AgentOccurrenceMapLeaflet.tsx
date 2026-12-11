"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import clsx from "clsx";
import "leaflet/dist/leaflet.css";

import { MapControlsLegend } from "@/components/manager/map/MapControlsLegend";
import {
  DETAIL_MAP_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from "@/components/manager/map/map-constants";
import { createOccurrenceDivIcon } from "@/components/manager/map/leaflet-icons";

export type AgentOccurrenceMapProps = {
  latitude: number | null;
  longitude: number | null;
  displayCode?: string;
  className?: string;
};

export function AgentOccurrenceMapLeaflet({
  latitude,
  longitude,
  displayCode,
  className,
}: AgentOccurrenceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const hasCoordinates = typeof latitude === "number" && Number.isFinite(latitude) &&
    latitude >= -90 && latitude <= 90 &&
    typeof longitude === "number" && Number.isFinite(longitude) &&
    longitude >= -180 && longitude <= 180 &&
    !(latitude === 0 && longitude === 0);

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !hasCoordinates) {
      return;
    }

    const centerLatLng: [number, number] = [latitude, longitude];

    const map = L.map(containerRef.current, {
      center: centerLatLng,
      zoom: DETAIL_MAP_ZOOM,
      zoomControl: true,
    });

    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    const frame = requestAnimationFrame(() => map.invalidateSize());

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;
    mapRef.current = map;

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [hasCoordinates, latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;

    if (!map || !layerGroup || !hasCoordinates) {
      return;
    }

    layerGroup.clearLayers();

    const centerLatLng: [number, number] = [latitude, longitude];

    // Light beige halo representing the focus radius
    const halo = L.circle(centerLatLng, {
      radius: 90,
      color: "transparent",
      fillColor: "#FAEBC8",
      fillOpacity: 0.7,
    });
    layerGroup.addLayer(halo);

    // Selected occurrence marker
    const marker = L.marker(centerLatLng, {
      icon: createOccurrenceDivIcon(true),
      zIndexOffset: 1000,
    });

    if (displayCode) {
      marker.bindTooltip(displayCode, {
        direction: "top",
      });
    }

    layerGroup.addLayer(marker);
    map.setView(centerLatLng, DETAIL_MAP_ZOOM);
  }, [hasCoordinates, latitude, longitude, displayCode]);

  return (
    <div
      aria-label="Mapa da ocorrência"
      className={clsx(
        `
          relative
          h-[240px]
          w-full
          min-w-0
          overflow-hidden
          rounded-[16px]
          border
          border-mf-border
          bg-mf-subtle
        `,
        className,
      )}
    >
      {hasCoordinates ? (
        <div
          ref={containerRef}
          role="region"
          tabIndex={0}
          aria-label="Mapa georreferenciado da ocorrência"
          className="h-full w-full rounded-[16px] focus:outline-none"
        />
      ) : (
        <div role="status" className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-mf-body-sm text-mf-muted">
          <strong className="text-mf-ink">Localização exata não disponível</strong>
          <span>Esta ocorrência não possui coordenadas geográficas. Consulte o endereço informado.</span>
        </div>
      )}

      {hasCoordinates ? <MapControlsLegend
        className="
          absolute
          bottom-3
          left-3
          right-3
          z-[1000]
          !w-auto
          !max-w-none
          shadow-sm
        "
      /> : null}
    </div>
  );
}

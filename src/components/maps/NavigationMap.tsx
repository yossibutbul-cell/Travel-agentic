"use client";

import { useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Coordinates } from "@/types";

interface TourStop {
  id: string;
  order: number;
  latitude: number;
  longitude: number;
  title: string;
  description?: string | null;
  triggerRadiusM: number;
}
import { OSM_TILE_URL, OSM_ATTRIBUTION, getMultiStopRoute } from "@/lib/maps";

// Fix for default marker icons
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;

interface NavigationMapProps {
  stops: TourStop[];
  userLocation: Coordinates | null;
  currentStopIndex: number;
  visitedStopIds: Set<string>;
  onStopReached?: (stopId: string) => void;
  className?: string;
}

function createStopIcon(
  number: number,
  status: "visited" | "current" | "upcoming"
) {
  const colors = {
    visited: "#10B981", // green
    current: "#2563EB", // blue
    upcoming: "#6B7280", // gray
  };

  return L.divIcon({
    className: "stop-marker",
    html: `
      <div style="
        width: ${status === "current" ? "36px" : "28px"};
        height: ${status === "current" ? "36px" : "28px"};
        background: ${colors[status]};
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: ${status === "current" ? "16px" : "12px"};
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        ${status === "current" ? "animation: pulse 2s infinite;" : ""}
      ">${number}</div>
      <style>
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      </style>
    `,
    iconSize: [status === "current" ? 36 : 28, status === "current" ? 36 : 28],
    iconAnchor: [
      status === "current" ? 18 : 14,
      status === "current" ? 18 : 14,
    ],
  });
}

function createUserIcon() {
  return L.divIcon({
    className: "user-marker",
    html: `
      <div style="
        position: relative;
        width: 24px;
        height: 24px;
      ">
        <div style="
          position: absolute;
          width: 24px;
          height: 24px;
          background: #2563EB;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.4);
        "></div>
        <div style="
          position: absolute;
          width: 48px;
          height: 48px;
          background: rgba(37, 99, 235, 0.2);
          border-radius: 50%;
          top: -12px;
          left: -12px;
          animation: pulse-ring 2s infinite;
        "></div>
      </div>
      <style>
        @keyframes pulse-ring {
          0% { transform: scale(0.8); opacity: 1; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      </style>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export function NavigationMap({
  stops,
  userLocation,
  currentStopIndex,
  visitedStopIds,
  className = "h-[60vh] w-full",
}: NavigationMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const routeRef = useRef<L.Polyline | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const firstStop = stops[0];
    const center: [number, number] = firstStop
      ? [firstStop.latitude, firstStop.longitude]
      : [40.7128, -74.006];

    mapRef.current = L.map(containerRef.current, {
      center,
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(mapRef.current);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update markers
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Add stop markers
    stops.forEach((stop, index) => {
      let status: "visited" | "current" | "upcoming";
      if (visitedStopIds.has(stop.id)) {
        status = "visited";
      } else if (index === currentStopIndex) {
        status = "current";
      } else {
        status = "upcoming";
      }

      const marker = L.marker([stop.latitude, stop.longitude], {
        icon: createStopIcon(index + 1, status),
      }).addTo(mapRef.current!);

      marker.bindPopup(`
        <div style="min-width: 150px;">
          <strong>${index + 1}. ${stop.title}</strong>
          ${stop.description ? `<p style="margin: 8px 0 0; font-size: 12px;">${stop.description.slice(0, 100)}...</p>` : ""}
          ${status === "visited" ? '<p style="color: #10B981; margin: 8px 0 0; font-size: 12px;">Visited</p>' : ""}
        </div>
      `);

      markersRef.current.push(marker);
    });
  }, [stops, currentStopIndex, visitedStopIds]);

  // Update route
  useEffect(() => {
    if (!mapRef.current || stops.length < 2) return;

    // Remove existing route
    if (routeRef.current) {
      routeRef.current.remove();
      routeRef.current = null;
    }

    // Get walking route
    const coords = stops.map((s) => ({ lat: s.latitude, lng: s.longitude }));
    getMultiStopRoute(coords).then((route) => {
      if (route && mapRef.current) {
        const latLngs = route.coordinates.map(
          ([lng, lat]) => [lat, lng] as [number, number]
        );
        routeRef.current = L.polyline(latLngs, {
          color: "#2563EB",
          weight: 5,
          opacity: 0.8,
        }).addTo(mapRef.current);

        // Send route to back
        routeRef.current.bringToBack();
      }
    });
  }, [stops]);

  // Update user location
  useEffect(() => {
    if (!mapRef.current) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon(),
        zIndexOffset: 1000,
      })
        .addTo(mapRef.current)
        .bindPopup("You are here");
    }
  }, [userLocation]);

  // Center on user or current stop
  const centerOnUser = useCallback(() => {
    if (mapRef.current && userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 17);
    }
  }, [userLocation]);

  const centerOnCurrentStop = useCallback(() => {
    if (mapRef.current && stops[currentStopIndex]) {
      const stop = stops[currentStopIndex];
      mapRef.current.setView([stop.latitude, stop.longitude], 17);
    }
  }, [stops, currentStopIndex]);

  // Auto-center on user when they move
  useEffect(() => {
    if (mapRef.current && userLocation) {
      // Only auto-center if user is somewhat close to the current view
      const center = mapRef.current.getCenter();
      const distance = mapRef.current.distance(
        [userLocation.lat, userLocation.lng],
        [center.lat, center.lng]
      );

      // If user moved more than 500m from center, re-center
      if (distance > 500) {
        mapRef.current.panTo([userLocation.lat, userLocation.lng]);
      }
    }
  }, [userLocation]);

  return (
    <div className="relative">
      <div ref={containerRef} className={className} />

      {/* Map controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2 z-[1000]">
        <button
          onClick={centerOnUser}
          className="bg-white p-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors"
          title="Center on my location"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="3" />
            <line x1="12" y1="2" x2="12" y2="4" />
            <line x1="12" y1="20" x2="12" y2="22" />
            <line x1="2" y1="12" x2="4" y2="12" />
            <line x1="20" y1="12" x2="22" y2="12" />
          </svg>
        </button>
        <button
          onClick={centerOnCurrentStop}
          className="bg-white p-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors"
          title="Center on next stop"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Coordinates } from "@/types";
import { OSM_TILE_URL, OSM_ATTRIBUTION, getBounds } from "@/lib/maps";

// Fix for default marker icons in webpack/Next.js
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface MapViewProps {
  center?: Coordinates;
  zoom?: number;
  markers?: Array<{
    id: string;
    position: Coordinates;
    title?: string;
    popup?: string;
    color?: "blue" | "red" | "green" | "orange";
  }>;
  routeLine?: [number, number][];
  userLocation?: Coordinates | null;
  className?: string;
  fitBounds?: boolean;
  interactive?: boolean;
}

const markerColors = {
  blue: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
  red: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  green: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  orange: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png",
};

export function MapView({
  center = { lat: 40.7128, lng: -74.006 }, // NYC default
  zoom = 13,
  markers = [],
  routeLine,
  userLocation,
  className = "h-[400px] w-full",
  fitBounds = true,
  interactive = true,
}: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const routeRef = useRef<L.Polyline | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: interactive,
      dragging: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      scrollWheelZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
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
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Add new markers
    markers.forEach((markerData, index) => {
      const icon = L.icon({
        iconUrl: markerColors[markerData.color || "blue"],
        iconRetinaUrl: markerColors[markerData.color || "blue"],
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });

      const marker = L.marker([markerData.position.lat, markerData.position.lng], {
        icon,
        title: markerData.title,
      }).addTo(mapRef.current!);

      if (markerData.popup) {
        marker.bindPopup(markerData.popup);
      } else if (markerData.title) {
        marker.bindPopup(`<strong>${index + 1}. ${markerData.title}</strong>`);
      }

      markersRef.current.push(marker);
    });

    // Fit bounds to markers
    if (fitBounds && markers.length > 0) {
      const coords = markers.map((m) => m.position);
      if (userLocation) {
        coords.push(userLocation);
      }
      const bounds = getBounds(coords);
      if (bounds) {
        mapRef.current.fitBounds(bounds);
      }
    }
  }, [markers, fitBounds, userLocation]);

  // Update route line
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove existing route
    if (routeRef.current) {
      routeRef.current.remove();
      routeRef.current = null;
    }

    // Add new route
    if (routeLine && routeLine.length > 1) {
      // OSRM returns [lng, lat], Leaflet expects [lat, lng]
      const latLngs = routeLine.map(([lng, lat]) => [lat, lng] as [number, number]);
      routeRef.current = L.polyline(latLngs, {
        color: "#2563EB",
        weight: 4,
        opacity: 0.8,
      }).addTo(mapRef.current);
    }
  }, [routeLine]);

  // Update user location marker
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove existing user marker
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    // Add user location marker
    if (userLocation) {
      const userIcon = L.divIcon({
        className: "user-location-marker",
        html: `
          <div style="
            width: 20px;
            height: 20px;
            background: #2563EB;
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          "></div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon,
        zIndexOffset: 1000,
      })
        .addTo(mapRef.current)
        .bindPopup("You are here");
    }
  }, [userLocation]);

  // Update center/zoom when props change
  useEffect(() => {
    if (!mapRef.current || !center) return;
    if (!fitBounds) {
      mapRef.current.setView([center.lat, center.lng], zoom);
    }
  }, [center, zoom, fitBounds]);

  return <div ref={containerRef} className={className} />;
}

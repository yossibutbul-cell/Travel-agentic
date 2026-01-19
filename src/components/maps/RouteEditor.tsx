"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Coordinates, RoutePoint } from "@/types";
import { OSM_TILE_URL, OSM_ATTRIBUTION, getMultiStopRoute, reverseGeocode } from "@/lib/maps";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Trash2, GripVertical, Plus, Navigation } from "lucide-react";
import { toast } from "sonner";

// Fix for default marker icons
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface RouteEditorProps {
  stops: RoutePoint[];
  onStopsChange: (stops: RoutePoint[]) => void;
  onStopSelect?: (stopId: string) => void;
  selectedStopId?: string | null;
  className?: string;
}

function createNumberedIcon(number: number, isSelected: boolean = false) {
  return L.divIcon({
    className: "custom-numbered-marker",
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: ${isSelected ? "#2563EB" : "#1f2937"};
        border: 2px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 14px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      ">${number}</div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function RouteEditor({
  stops,
  onStopsChange,
  onStopSelect,
  selectedStopId,
  className = "h-[500px] w-full",
}: RouteEditorProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const routeRef = useRef<L.Polyline | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = L.map(containerRef.current, {
      center: [40.7128, -74.006], // NYC default
      zoom: 13,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(mapRef.current);

    // Click handler to add new stops
    mapRef.current.on("click", async (e: L.LeafletMouseEvent) => {
      const newStop: RoutePoint = {
        id: `stop-${Date.now()}`,
        order: stops.length,
        coordinates: { lat: e.latlng.lat, lng: e.latlng.lng },
        title: `Stop ${stops.length + 1}`,
        triggerRadiusM: 30,
      };

      // Try to get address
      const address = await reverseGeocode(newStop.coordinates);
      if (address) {
        const shortAddress = address.split(",").slice(0, 2).join(",");
        newStop.title = shortAddress;
      }

      onStopsChange([...stops, newStop]);
      toast.success("Stop added! Click on it to edit details.");
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update markers when stops change
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    // Add markers for each stop
    stops.forEach((stop, index) => {
      const isSelected = stop.id === selectedStopId;
      const marker = L.marker([stop.coordinates.lat, stop.coordinates.lng], {
        icon: createNumberedIcon(index + 1, isSelected),
        draggable: true,
      }).addTo(mapRef.current!);

      // Click handler
      marker.on("click", () => {
        onStopSelect?.(stop.id);
      });

      // Drag handler
      marker.on("dragend", () => {
        const newPos = marker.getLatLng();
        const updatedStops = stops.map((s) =>
          s.id === stop.id
            ? { ...s, coordinates: { lat: newPos.lat, lng: newPos.lng } }
            : s
        );
        onStopsChange(updatedStops);
      });

      // Popup with basic info
      marker.bindPopup(`
        <strong>${index + 1}. ${stop.title}</strong>
        ${stop.audioUrl ? "<br><small>Has audio guide</small>" : ""}
      `);

      markersRef.current.set(stop.id, marker);
    });

    // Fit bounds if we have stops
    if (stops.length > 0) {
      const bounds = L.latLngBounds(
        stops.map((s) => [s.coordinates.lat, s.coordinates.lng] as [number, number])
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [stops, selectedStopId, onStopsChange, onStopSelect]);

  // Update route line
  useEffect(() => {
    if (!mapRef.current) return;

    // Remove existing route
    if (routeRef.current) {
      routeRef.current.remove();
      routeRef.current = null;
    }

    // Get and draw route if we have 2+ stops
    if (stops.length >= 2) {
      const coords = stops.map((s) => s.coordinates);
      getMultiStopRoute(coords).then((route) => {
        if (route && mapRef.current) {
          const latLngs = route.coordinates.map(
            ([lng, lat]) => [lat, lng] as [number, number]
          );
          routeRef.current = L.polyline(latLngs, {
            color: "#2563EB",
            weight: 4,
            opacity: 0.7,
            dashArray: "10, 10",
          }).addTo(mapRef.current);
        }
      });
    }
  }, [stops]);

  // Search location
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim() || !mapRef.current) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`,
        { headers: { "User-Agent": "TravelAgentic/1.0" } }
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        mapRef.current.setView([parseFloat(lat), parseFloat(lon)], 15);
        toast.success("Location found! Click on the map to add a stop.");
      } else {
        toast.error("Location not found. Try a different search.");
      }
    } catch {
      toast.error("Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery]);

  // Delete stop
  const handleDeleteStop = useCallback(
    (stopId: string) => {
      const updatedStops = stops
        .filter((s) => s.id !== stopId)
        .map((s, index) => ({ ...s, order: index }));
      onStopsChange(updatedStops);
      toast.success("Stop removed");
    },
    [stops, onStopsChange]
  );

  // Reorder stop
  const handleMoveStop = useCallback(
    (stopId: string, direction: "up" | "down") => {
      const index = stops.findIndex((s) => s.id === stopId);
      if (
        (direction === "up" && index === 0) ||
        (direction === "down" && index === stops.length - 1)
      ) {
        return;
      }

      const newIndex = direction === "up" ? index - 1 : index + 1;
      const newStops = [...stops];
      [newStops[index], newStops[newIndex]] = [newStops[newIndex], newStops[index]];

      onStopsChange(newStops.map((s, i) => ({ ...s, order: i })));
    },
    [stops, onStopsChange]
  );

  // Get current location
  const handleGetLocation = useCallback(() => {
    if (!navigator.geolocation || !mapRef.current) {
      toast.error("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        mapRef.current?.setView(
          [position.coords.latitude, position.coords.longitude],
          15
        );
        toast.success("Centered on your location");
      },
      () => {
        toast.error("Could not get your location");
      }
    );
  }, []);

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Map */}
      <div className="flex-1">
        <div className="mb-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search for a location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-9"
            />
          </div>
          <Button onClick={handleSearch} disabled={isSearching} variant="secondary">
            Search
          </Button>
          <Button onClick={handleGetLocation} variant="outline" size="icon">
            <Navigation className="h-4 w-4" />
          </Button>
        </div>
        <div ref={containerRef} className={className} />
        <p className="text-sm text-muted-foreground mt-2">
          Click on the map to add stops. Drag markers to reposition.
        </p>
      </div>

      {/* Stops List */}
      <div className="w-full lg:w-80 space-y-2">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Tour Stops ({stops.length})</h3>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              toast.info("Click on the map to add a new stop");
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Stop
          </Button>
        </div>

        {stops.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border rounded-lg">
            <p>No stops yet</p>
            <p className="text-sm">Click on the map to add your first stop</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {stops.map((stop, index) => (
              <div
                key={stop.id}
                className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-colors ${
                  selectedStopId === stop.id
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                }`}
                onClick={() => onStopSelect?.(stop.id)}
              >
                <div className="flex flex-col gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveStop(stop.id, "up");
                    }}
                    disabled={index === 0}
                    className="p-0.5 hover:bg-muted rounded disabled:opacity-30"
                  >
                    <GripVertical className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveStop(stop.id, "down");
                    }}
                    disabled={index === stops.length - 1}
                    className="p-0.5 hover:bg-muted rounded disabled:opacity-30"
                  >
                    <GripVertical className="h-3 w-3" />
                  </button>
                </div>

                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {index + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{stop.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {stop.audioUrl ? "Audio guide added" : "No audio yet"}
                  </p>
                </div>

                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteStop(stop.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

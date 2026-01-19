"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  MapMouseEvent,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Plus, Trash2, Search, Loader2, LocateFixed, Route } from "lucide-react";
import { toast } from "sonner";
import { TourStopDoc } from "@/lib/firestore/types";

interface MapStopPickerProps {
  stops: TourStopDoc[];
  onAddStop: (lat: number, lng: number) => void;
  onSelectStop: (stop: TourStopDoc) => void;
  onDeleteStop: (stopId: string) => void;
  city?: string;
  country?: string;
}

interface RouteInfo {
  distance: string;
  duration: string;
}

const DEFAULT_CENTER = { lat: 48.8566, lng: 2.3522 }; // Paris as default
const DEFAULT_ZOOM = 14;

// Inner component to handle map panning (needs to be inside APIProvider)
function MapController({ panTo }: { panTo: { lat: number; lng: number } | null }) {
  const map = useMap();

  useEffect(() => {
    if (map && panTo) {
      map.panTo(panTo);
    }
  }, [map, panTo]);

  return null;
}

// Component to render the walking route between stops
function RouteRenderer({
  stops,
  onRouteCalculated
}: {
  stops: TourStopDoc[];
  onRouteCalculated: (info: RouteInfo | null) => void;
}) {
  const map = useMap();
  const routesLibrary = useMapsLibrary("routes");
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService | null>(null);
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer | null>(null);

  // Initialize directions service and renderer
  useEffect(() => {
    if (!routesLibrary || !map) return;

    const service = new routesLibrary.DirectionsService();
    const renderer = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: true, // We use our own markers
      polylineOptions: {
        strokeColor: "#3b82f6",
        strokeOpacity: 0.8,
        strokeWeight: 4,
      },
    });

    setDirectionsService(service);
    setDirectionsRenderer(renderer);

    return () => {
      renderer.setMap(null);
    };
  }, [routesLibrary, map]);

  // Calculate and display route when stops change
  useEffect(() => {
    if (!directionsService || !directionsRenderer || stops.length < 2) {
      // Clear route if less than 2 stops
      if (directionsRenderer) {
        directionsRenderer.setDirections({ routes: [] } as google.maps.DirectionsResult);
      }
      onRouteCalculated(null);
      return;
    }

    const sortedStops = [...stops].sort((a, b) => a.order - b.order);

    // Origin is the first stop
    const origin = { lat: sortedStops[0].latitude, lng: sortedStops[0].longitude };

    // Destination is the last stop
    const destination = {
      lat: sortedStops[sortedStops.length - 1].latitude,
      lng: sortedStops[sortedStops.length - 1].longitude
    };

    // Waypoints are all stops in between
    const waypoints = sortedStops.slice(1, -1).map((stop) => ({
      location: { lat: stop.latitude, lng: stop.longitude },
      stopover: true,
    }));

    directionsService.route(
      {
        origin,
        destination,
        waypoints,
        travelMode: google.maps.TravelMode.WALKING,
        optimizeWaypoints: false, // Keep the order as specified
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result) {
          directionsRenderer.setDirections(result);

          // Calculate total distance and duration
          let totalDistance = 0;
          let totalDuration = 0;
          result.routes[0].legs.forEach((leg) => {
            totalDistance += leg.distance?.value || 0;
            totalDuration += leg.duration?.value || 0;
          });

          onRouteCalculated({
            distance: totalDistance < 1000
              ? `${totalDistance} m`
              : `${(totalDistance / 1000).toFixed(1)} km`,
            duration: totalDuration < 3600
              ? `${Math.round(totalDuration / 60)} min`
              : `${Math.floor(totalDuration / 3600)}h ${Math.round((totalDuration % 3600) / 60)}min`,
          });
        } else {
          console.error("Directions request failed:", status);
          // Clear the route on error
          directionsRenderer.setDirections({ routes: [] } as google.maps.DirectionsResult);
          onRouteCalculated(null);
        }
      }
    );
  }, [stops, directionsService, directionsRenderer, onRouteCalculated]);

  // We don't render anything visible - the DirectionsRenderer handles it
  return null;
}

export function MapStopPicker({
  stops,
  onAddStop,
  onSelectStop,
  onDeleteStop,
  city,
  country,
}: MapStopPickerProps) {
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [panTo, setPanTo] = useState<{ lat: number; lng: number } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  // Calculate initial center based on stops (memoized to prevent recalculation)
  const initialCenter = useMemo(() => {
    if (stops.length > 0) {
      const avgLat = stops.reduce((sum, s) => sum + s.latitude, 0) / stops.length;
      const avgLng = stops.reduce((sum, s) => sum + s.longitude, 0) / stops.length;
      return { lat: avgLat, lng: avgLng };
    }
    return DEFAULT_CENTER;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRouteCalculated = useCallback((info: RouteInfo | null) => {
    setRouteInfo(info);
  }, []);

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      if (!isAddingMode) return;

      const latLng = event.detail.latLng;
      if (latLng) {
        onAddStop(latLng.lat, latLng.lng);
        setIsAddingMode(false);
      }
    },
    [isAddingMode, onAddStop]
  );

  const handleMarkerClick = (stop: TourStopDoc) => {
    setSelectedStopId(stop.id);
    onSelectStop(stop);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || !apiKey) return;

    setIsSearching(true);
    try {
      const query = city && country
        ? `${searchQuery}, ${city}, ${country}`
        : searchQuery;

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}`
      );
      const data = await response.json();

      if (data.results && data.results.length > 0) {
        const location = data.results[0].geometry.location;
        setPanTo({ lat: location.lat, lng: location.lng });
      }
    } catch (error) {
      console.error("Error searching location:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPanTo({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsGettingLocation(false);
        toast.success("Moved to your current location");
      },
      (error) => {
        let message = "Unable to get your location";
        if (error.code === error.PERMISSION_DENIED) {
          message = "Location permission denied";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          message = "Location information unavailable";
        } else if (error.code === error.TIMEOUT) {
          message = "Location request timed out";
        }
        toast.error(message);
        setIsGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  if (!apiKey) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-medium">Google Maps API Key Required</p>
            <p className="text-sm mt-2">
              Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env file to enable the map.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Tour Map</CardTitle>
          <Button
            variant={isAddingMode ? "default" : "outline"}
            size="sm"
            onClick={() => setIsAddingMode(!isAddingMode)}
          >
            <Plus className="mr-2 h-4 w-4" />
            {isAddingMode ? "Click map to add stop" : "Add Stop on Map"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              placeholder="Search for a location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleSearchKeyPress}
            />
          </div>
          <Button
            variant="outline"
            onClick={handleSearch}
            disabled={isSearching || !searchQuery.trim()}
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleGetCurrentLocation}
            disabled={isGettingLocation}
            title="Use current location"
          >
            {isGettingLocation ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
          </Button>
        </div>

        {isAddingMode && (
          <div className="p-3 bg-primary/10 rounded-lg text-sm text-primary">
            Click anywhere on the map to add a new stop
          </div>
        )}

        {/* Route Info */}
        {routeInfo && (
          <div className="flex items-center gap-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
            <Route className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div className="flex gap-4 text-sm">
              <span className="text-blue-700 dark:text-blue-300">
                <strong>Distance:</strong> {routeInfo.distance}
              </span>
              <span className="text-blue-700 dark:text-blue-300">
                <strong>Walking time:</strong> {routeInfo.duration}
              </span>
            </div>
          </div>
        )}

        {/* Map */}
        <div className="h-[400px] rounded-lg overflow-hidden border">
          <APIProvider apiKey={apiKey}>
            <Map
              defaultCenter={initialCenter}
              defaultZoom={DEFAULT_ZOOM}
              gestureHandling="greedy"
              disableDefaultUI={false}
              mapId="tour-stop-picker"
              onClick={handleMapClick}
              style={{ width: "100%", height: "100%" }}
            >
              <MapController panTo={panTo} />
              <RouteRenderer stops={stops} onRouteCalculated={handleRouteCalculated} />
              {stops
                .sort((a, b) => a.order - b.order)
                .map((stop, index) => (
                  <AdvancedMarker
                    key={stop.id}
                    position={{ lat: stop.latitude, lng: stop.longitude }}
                    onClick={() => handleMarkerClick(stop)}
                  >
                    <div className="relative">
                      <Pin
                        background={selectedStopId === stop.id ? "#2563eb" : "#ef4444"}
                        borderColor={selectedStopId === stop.id ? "#1d4ed8" : "#dc2626"}
                        glyphColor="#ffffff"
                      >
                        <span className="font-bold text-xs">{index + 1}</span>
                      </Pin>
                    </div>
                  </AdvancedMarker>
                ))}
            </Map>
          </APIProvider>
        </div>

        {/* Stops List */}
        {stops.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Stops ({stops.length})</Label>
            <div className="max-h-[200px] overflow-y-auto space-y-1">
              {stops
                .sort((a, b) => a.order - b.order)
                .map((stop, index) => (
                  <div
                    key={stop.id}
                    className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                      selectedStopId === stop.id
                        ? "bg-primary/10 border border-primary"
                        : "bg-muted/50 hover:bg-muted"
                    }`}
                    onClick={() => handleMarkerClick(stop)}
                  >
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{stop.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {stop.latitude.toFixed(5)}, {stop.longitude.toFixed(5)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteStop(stop.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import { useState, useCallback, useEffect } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  MapMouseEvent,
  useMap,
} from "@vis.gl/react-google-maps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Loader2, LocateFixed, X } from "lucide-react";
import { toast } from "sonner";

interface StartingPointPickerProps {
  onLocationSelect: (lat: number, lng: number) => void;
  onLocationClear: () => void;
  selectedLocation: { lat: number; lng: number } | null;
  city?: string;
  country?: string;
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

export function StartingPointPicker({
  onLocationSelect,
  onLocationClear,
  selectedLocation,
  city,
  country,
}: StartingPointPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [panTo, setPanTo] = useState<{ lat: number; lng: number } | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  // Pan to city/country when they change
  useEffect(() => {
    if (city && country && apiKey) {
      const geocodeLocation = async () => {
        try {
          const response = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(`${city}, ${country}`)}&key=${apiKey}`
          );
          const data = await response.json();

          if (data.results && data.results.length > 0) {
            const location = data.results[0].geometry.location;
            setPanTo({ lat: location.lat, lng: location.lng });
          }
        } catch (error) {
          console.error("Error geocoding city:", error);
        }
      };
      geocodeLocation();
    }
  }, [city, country, apiKey]);

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const latLng = event.detail.latLng;
      if (latLng) {
        onLocationSelect(latLng.lat, latLng.lng);
      }
    },
    [onLocationSelect]
  );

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
      } else {
        toast.error("Location not found");
      }
    } catch (error) {
      console.error("Error searching location:", error);
      toast.error("Error searching location");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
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
        const { latitude, longitude } = position.coords;
        setPanTo({ lat: latitude, lng: longitude });
        onLocationSelect(latitude, longitude);
        setIsGettingLocation(false);
        toast.success("Using your current location as starting point");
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
      <CardHeader>
        <CardTitle>Starting Point *</CardTitle>
        <CardDescription>
          Click on the map to set where your tour begins
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search and Location Controls */}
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
            type="button"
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
            type="button"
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

        {/* Selected Location Display */}
        {selectedLocation ? (
          <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                Starting point selected
              </span>
              <span className="text-xs text-green-600 dark:text-green-400">
                ({selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)})
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onLocationClear}
              className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Click on the map to select the starting point for your tour
            </p>
          </div>
        )}

        {/* Map */}
        <div className="h-[350px] rounded-lg overflow-hidden border">
          <APIProvider apiKey={apiKey}>
            <Map
              defaultCenter={DEFAULT_CENTER}
              defaultZoom={DEFAULT_ZOOM}
              gestureHandling="greedy"
              disableDefaultUI={false}
              mapId="starting-point-picker"
              onClick={handleMapClick}
              style={{ width: "100%", height: "100%", cursor: "crosshair" }}
            >
              <MapController panTo={panTo} />
              {selectedLocation && (
                <AdvancedMarker position={selectedLocation}>
                  <Pin
                    background="#22c55e"
                    borderColor="#16a34a"
                    glyphColor="#ffffff"
                  >
                    <span className="font-bold text-xs">1</span>
                  </Pin>
                </AdvancedMarker>
              )}
            </Map>
          </APIProvider>
        </div>
      </CardContent>
    </Card>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { SelectedMapPlace } from '@/src/components/maps/PlaceAutocompleteInput';
import { dispatchMapsQuotaExceeded, isMapsQuotaError } from '@/src/lib/googleMapsQuota';

export type SupportedTravelMode = 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING';

export interface RouteRequestTrigger {
  origin: SelectedMapPlace;
  destination: SelectedMapPlace;
  travelMode: SupportedTravelMode;
  avoidTolls: boolean;
  avoidHighways: boolean;
  nonce: number;
}

export interface ComputedRouteStep {
  id: string;
  instructions: string;
  distance: string;
  duration: string;
}

export interface ComputedRouteSummary {
  distanceText: string;
  durationText: string;
  warnings: string[];
  steps: ComputedRouteStep[];
}

interface PlacePinMarkerProps {
  place: SelectedMapPlace;
  role: 'origin' | 'destination' | 'searched';
  isOpen: boolean;
  onSelect: () => void;
  onClose: () => void;
}

const PIN_STYLES: Record<
  PlacePinMarkerProps['role'],
  { background: string; borderColor: string; glyphColor: string; glyphText: string; label: string }
> = {
  origin: {
    background: '#10B981',
    borderColor: '#047857',
    glyphColor: '#FFFFFF',
    glyphText: 'A',
    label: 'Origin',
  },
  destination: {
    background: '#FF2D55',
    borderColor: '#9F1239',
    glyphColor: '#FFFFFF',
    glyphText: 'B',
    label: 'Destination',
  },
  searched: {
    background: '#3B82F6',
    borderColor: '#1D4ED8',
    glyphColor: '#FFFFFF',
    glyphText: 'P',
    label: 'Selected Place',
  },
};

function PlacePinMarker({ place, role, isOpen, onSelect, onClose }: PlacePinMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const pinStyle = PIN_STYLES[role];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={`${pinStyle.label}: ${place.displayName}`}
        onClick={onSelect}
      >
        <Pin
          background={pinStyle.background}
          borderColor={pinStyle.borderColor}
          glyphColor={pinStyle.glyphColor}
          glyphText={pinStyle.glyphText}
        />
      </AdvancedMarker>

      {isOpen && marker ? (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="space-y-1 p-0.5 text-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
              {pinStyle.label}
            </p>
            <p className="text-sm font-semibold text-slate-900">{place.displayName}</p>
            <p className="text-xs text-slate-600">{place.formattedAddress}</p>
            <p className="font-mono text-[10px] text-slate-500">
              {place.location.lat.toFixed(5)}, {place.location.lng.toFixed(5)}
            </p>
          </div>
        </InfoWindow>
      ) : null}
    </>
  );
}

function MapViewportSync({ focusPlace }: { focusPlace: SelectedMapPlace | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusPlace) return;
    if (focusPlace.viewport) {
      map.fitBounds(focusPlace.viewport, 48);
    } else {
      map.panTo(focusPlace.location);
      const currentZoom = map.getZoom() ?? 11;
      if (currentZoom < 14) {
        map.setZoom(14);
      }
    }
  }, [map, focusPlace]);

  return null;
}

function RoutePolylineController({
  routeTrigger,
  onRouteLoading,
  onRouteComputed,
  onRouteError,
}: {
  routeTrigger: RouteRequestTrigger | null;
  onRouteLoading: (loading: boolean) => void;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
  onRouteError: (message: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    const clearPolylines = () => {
      for (const poly of polylinesRef.current) {
        poly.setMap(null);
      }
      polylinesRef.current = [];
    };

    if (!routeTrigger) {
      clearPolylines();
      onRouteComputed(null);
      onRouteError(null);
      return;
    }

    if (!map || !routesLib) return;

    let cancelled = false;
    clearPolylines();
    onRouteLoading(true);
    onRouteError(null);

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin: routeTrigger.origin.location,
      destination: routeTrigger.destination.location,
      travelMode: routeTrigger.travelMode,
      fields: ['durationMillis', 'distanceMeters', 'localizedValues', 'path', 'viewport', 'legs', 'warnings'],
      internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      ...(routeTrigger.travelMode === 'DRIVING'
        ? {
            routeModifiers: {
              avoidTolls: routeTrigger.avoidTolls,
              avoidHighways: routeTrigger.avoidHighways,
            },
          }
        : {}),
    };

    routesLib.Route.computeRoutes(request)
      .then((response) => {
        if (cancelled) return;
        const primaryRoute = response.routes?.[0];
        if (!primaryRoute) {
          onRouteComputed(null);
          onRouteError('No route found between the selected locations for this travel mode.');
          return;
        }

        let created = primaryRoute.createPolylines({
          polylineOptions: {
            strokeColor: '#FF2D55',
            strokeOpacity: 0.95,
            strokeWeight: 5,
          },
        });

        if (created.length === 0 && primaryRoute.path && primaryRoute.path.length > 0) {
          created = [
            new google.maps.Polyline({
              path: primaryRoute.path,
              geodesic: true,
              strokeColor: '#FF2D55',
              strokeOpacity: 0.95,
              strokeWeight: 5,
            }),
          ];
        }

        for (const poly of created) {
          poly.setMap(map);
        }
        polylinesRef.current = created;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 64);
        }

        const distanceText =
          primaryRoute.localizedValues?.distance ||
          (typeof primaryRoute.distanceMeters === 'number'
            ? `${(primaryRoute.distanceMeters / 1000).toFixed(1)} km`
            : '—');

        const durationText =
          primaryRoute.localizedValues?.duration ||
          (typeof primaryRoute.durationMillis === 'number'
            ? `${Math.max(1, Math.round(primaryRoute.durationMillis / 60000))} min`
            : '—');

        const steps: ComputedRouteStep[] = (primaryRoute.legs?.[0]?.steps ?? []).map(
          (step, idx) => ({
            id: `${idx}-${step.maneuver ?? 'step'}`,
            instructions: step.instructions || 'Continue along route',
            distance: step.localizedValues?.distance || '',
            duration: step.localizedValues?.staticDuration || '',
          })
        );

        onRouteComputed({
          distanceText,
          durationText,
          warnings: primaryRoute.warnings ?? [],
          steps,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        onRouteComputed(null);
        if (isMapsQuotaError(err)) {
          dispatchMapsQuotaExceeded();
          onRouteError('Google Maps Routes quota reached. Please try again later.');
        } else {
          onRouteError(
            err instanceof Error ? err.message : 'Unable to calculate route at this time.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          onRouteLoading(false);
        }
      });

    return () => {
      cancelled = true;
      clearPolylines();
    };
  }, [map, routesLib, routeTrigger, onRouteLoading, onRouteComputed, onRouteError]);

  return null;
}

export interface RoutePlannerMapProps {
  searchedPlace: SelectedMapPlace | null;
  originPlace: SelectedMapPlace | null;
  destinationPlace: SelectedMapPlace | null;
  focusPlace: SelectedMapPlace | null;
  routeTrigger: RouteRequestTrigger | null;
  colorScheme: 'DARK' | 'LIGHT';
  mapTypeId: 'roadmap' | 'hybrid';
  onRouteLoading: (loading: boolean) => void;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
  onRouteError: (message: string | null) => void;
}

export function RoutePlannerMap({
  searchedPlace,
  originPlace,
  destinationPlace,
  focusPlace,
  routeTrigger,
  colorScheme,
  mapTypeId,
  onRouteLoading,
  onRouteComputed,
  onRouteError,
}: RoutePlannerMapProps) {
  const [openMarkerKey, setOpenMarkerKey] = useState<'origin' | 'destination' | 'searched' | null>(
    null
  );

  useEffect(() => {
    if (originPlace && !destinationPlace) {
      setOpenMarkerKey('origin');
    } else if (destinationPlace) {
      setOpenMarkerKey('destination');
    } else if (searchedPlace) {
      setOpenMarkerKey('searched');
    }
  }, [originPlace, destinationPlace, searchedPlace]);

  return (
    <div className="relative h-[500px] lg:h-[640px] w-full overflow-hidden rounded-2xl border border-line bg-surface">
      <GoogleMap
        className="h-full w-full"
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: 40.7128, lng: -74.006 }}
        defaultZoom={11}
        colorScheme={colorScheme}
        mapTypeId={mapTypeId}
        gestureHandling="greedy"
        streetViewControl={false}
        fullscreenControl={true}
        mapTypeControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      >
        <MapViewportSync focusPlace={focusPlace} />

        <RoutePolylineController
          routeTrigger={routeTrigger}
          onRouteLoading={onRouteLoading}
          onRouteComputed={onRouteComputed}
          onRouteError={onRouteError}
        />

        {searchedPlace &&
        searchedPlace.placeId !== originPlace?.placeId &&
        searchedPlace.placeId !== destinationPlace?.placeId ? (
          <PlacePinMarker
            place={searchedPlace}
            role="searched"
            isOpen={openMarkerKey === 'searched'}
            onSelect={() => setOpenMarkerKey('searched')}
            onClose={() => setOpenMarkerKey(null)}
          />
        ) : null}

        {originPlace ? (
          <PlacePinMarker
            place={originPlace}
            role="origin"
            isOpen={openMarkerKey === 'origin'}
            onSelect={() => setOpenMarkerKey('origin')}
            onClose={() => setOpenMarkerKey(null)}
          />
        ) : null}

        {destinationPlace ? (
          <PlacePinMarker
            place={destinationPlace}
            role="destination"
            isOpen={openMarkerKey === 'destination'}
            onSelect={() => setOpenMarkerKey('destination')}
            onClose={() => setOpenMarkerKey(null)}
          />
        ) : null}
      </GoogleMap>
    </div>
  );
}

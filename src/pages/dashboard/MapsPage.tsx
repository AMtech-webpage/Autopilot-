import { useCallback, useEffect, useState } from 'react';
import { APIProvider, APILoadingStatus, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import {
  ArrowLeftRight,
  Bike,
  Calendar,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Footprints,
  LocateFixed,
  MapPin,
  Moon,
  Navigation,
  Route,
  Satellite,
  Sun,
  TrainFront,
} from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import {
  PlaceAutocompleteInput,
  type SelectedMapPlace,
} from '@/src/components/maps/PlaceAutocompleteInput';
import {
  type ComputedRouteSummary,
  RoutePlannerMap,
  type RouteRequestTrigger,
  type SupportedTravelMode,
} from '@/src/components/maps/RoutePlannerMap';
import { Badge, Button, Card } from '@/src/components/ui';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import { dispatchMapsQuotaExceeded } from '@/src/lib/googleMapsQuota';
import {
  GoogleWorkspaceAuthError,
  googleWorkspaceService,
  type GoogleCalendarEventItem,
} from '@/src/services/googleWorkspace.service';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
const MAPS_LIBRARIES: Array<'places' | 'routes' | 'marker'> = ['places', 'routes', 'marker'];

const TRAVEL_MODES: Array<{
  mode: SupportedTravelMode;
  label: string;
  icon: typeof Car;
}> = [
  { mode: 'DRIVING', label: 'Drive', icon: Car },
  { mode: 'TRANSIT', label: 'Transit', icon: TrainFront },
  { mode: 'WALKING', label: 'Walk', icon: Footprints },
  { mode: 'BICYCLING', label: 'Cycle', icon: Bike },
];

function MapsStatusBanner() {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      dispatchMapsQuotaExceeded();
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="rounded-xl border border-status-danger/40 bg-status-danger/10 p-3 text-xs text-red-200">
        Unable to load Google Maps JavaScript API right now. Please verify your network connection
        or Maps API key configuration.
      </div>
    );
  }

  return null;
}

function MapsWorkspaceContent() {
  const googleWs = useGoogleWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchedPlace, setSearchedPlace] = useState<SelectedMapPlace | null>(null);

  const [originQuery, setOriginQuery] = useState('');
  const [originPlace, setOriginPlace] = useState<SelectedMapPlace | null>(null);

  const [destinationQuery, setDestinationQuery] = useState('');
  const [destinationPlace, setDestinationPlace] = useState<SelectedMapPlace | null>(null);

  const [focusPlace, setFocusPlace] = useState<SelectedMapPlace | null>(null);

  const [travelMode, setTravelMode] = useState<SupportedTravelMode>('DRIVING');
  const [avoidTolls, setAvoidTolls] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);

  const [routeTrigger, setRouteTrigger] = useState<RouteRequestTrigger | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeSummary, setRouteSummary] = useState<ComputedRouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [stepsExpanded, setStepsExpanded] = useState(false);

  const [colorScheme, setColorScheme] = useState<'DARK' | 'LIGHT'>('DARK');
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const [calendarVenues, setCalendarVenues] = useState<GoogleCalendarEventItem[]>([]);
  const [loadingCalendarVenues, setLoadingCalendarVenues] = useState(false);

  useEffect(() => {
    if (!googleWs.isConnected) {
      setCalendarVenues([]);
      return;
    }

    let cancelled = false;
    setLoadingCalendarVenues(true);
    googleWs
      .getToken()
      .then(async (token) => {
        if (!token) return [];
        return googleWorkspaceService.listUpcomingCalendarEvents(token, 12);
      })
      .then((events) => {
        if (!cancelled) {
          setCalendarVenues(events.filter((ev) => Boolean(ev.location?.trim())));
        }
      })
      .catch((err) => {
        if (err instanceof GoogleWorkspaceAuthError) {
          googleWs.markTokenExpired();
        }
        if (!cancelled) setCalendarVenues([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCalendarVenues(false);
      });

    return () => {
      cancelled = true;
    };
  }, [googleWs.isConnected, googleWs.getToken, googleWs.markTokenExpired]);

  const handleUseCurrentLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: google.maps.LatLngLiteral = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const currentPlace: SelectedMapPlace = {
          placeId: 'device-current-location',
          displayName: 'Current Location',
          formattedAddress: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          location: coords,
          viewport: null,
        };
        setOriginPlace(currentPlace);
        setOriginQuery(currentPlace.formattedAddress);
        setFocusPlace(currentPlace);
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was declined. You can search an origin address manually.'
            : 'Unable to determine your current location.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, []);

  const handleCalculateRoute = useCallback(() => {
    if (!originPlace || !destinationPlace) {
      setRouteError('Select both an origin and a destination from the search suggestions.');
      return;
    }
    setRouteError(null);
    setRouteTrigger((prev) => ({
      origin: originPlace,
      destination: destinationPlace,
      travelMode,
      avoidTolls,
      avoidHighways,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [originPlace, destinationPlace, travelMode, avoidTolls, avoidHighways]);

  const handleSwapEndpoints = useCallback(() => {
    const prevOrigin = originPlace;
    const prevOriginQuery = originQuery;
    const prevDest = destinationPlace;
    const prevDestQuery = destinationQuery;

    setOriginPlace(prevDest);
    setOriginQuery(prevDestQuery);
    setDestinationPlace(prevOrigin);
    setDestinationQuery(prevOriginQuery);

    if (prevDest && prevOrigin) {
      setRouteTrigger((prev) => ({
        origin: prevDest,
        destination: prevOrigin,
        travelMode,
        avoidTolls,
        avoidHighways,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }, [originPlace, originQuery, destinationPlace, destinationQuery, travelMode, avoidTolls, avoidHighways]);

  const handleClearRoute = useCallback(() => {
    setRouteTrigger(null);
    setRouteSummary(null);
    setRouteError(null);
    setStepsExpanded(false);
  }, []);

  const handleRouteLoading = useCallback((loading: boolean) => {
    setRouteLoading(loading);
  }, []);

  const handleRouteComputed = useCallback((summary: ComputedRouteSummary | null) => {
    setRouteSummary(summary);
  }, []);

  const handleRouteError = useCallback((message: string | null) => {
    setRouteError(message);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Location & Route Planner"
        description="Look up client offices, preview meeting venues, and calculate live travel routes."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColorScheme((prev) => (prev === 'DARK' ? 'LIGHT' : 'DARK'))}
              leftIcon={
                colorScheme === 'DARK' ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
            >
              {colorScheme === 'DARK' ? 'Light Map' : 'Dark Map'}
            </Button>
            <Button
              variant={mapTypeId === 'hybrid' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
              leftIcon={<Satellite className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {mapTypeId === 'hybrid' ? 'Street View' : 'Satellite'}
            </Button>
          </div>
        }
      />

      <MapsStatusBanner />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Control Column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Place Search Card */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink">Place &amp; Venue Lookup</h2>
              </div>
              <Badge variant="neutral">Places API (New)</Badge>
            </div>

            <PlaceAutocompleteInput
              id="place-lookup-input"
              label="Search office, coworking space, or meeting venue"
              value={searchQuery}
              onValueChange={setSearchQuery}
              onPlaceSelect={(place) => {
                setSearchedPlace(place);
                setFocusPlace(place);
              }}
              onClear={() => setSearchedPlace(null)}
            />

            {searchedPlace ? (
              <div className="space-y-3 rounded-xl border border-line bg-canvas p-3.5">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-ink">{searchedPlace.displayName}</p>
                  <p className="text-xs text-ink-secondary">{searchedPlace.formattedAddress}</p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {searchedPlace.location.lat.toFixed(5)}, {searchedPlace.location.lng.toFixed(5)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setOriginPlace(searchedPlace);
                      setOriginQuery(searchedPlace.formattedAddress || searchedPlace.displayName);
                    }}
                  >
                    Set as Origin (A)
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setDestinationPlace(searchedPlace);
                      setDestinationQuery(
                        searchedPlace.formattedAddress || searchedPlace.displayName
                      );
                    }}
                  >
                    Set as Destination (B)
                  </Button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${searchedPlace.location.lat},${searchedPlace.location.lng}`
                    )}&query_place_id=${encodeURIComponent(searchedPlace.placeId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : null}
          </Card>

          {/* Route Estimator Card */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Route className="h-4 w-4 text-accent" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink">Client Route Estimator</h2>
              </div>
              <Badge variant="neutral">Routes API</Badge>
            </div>

            <div className="space-y-3">
              <PlaceAutocompleteInput
                id="route-origin-input"
                label="Origin (A)"
                placeholder="Choose starting address…"
                value={originQuery}
                onValueChange={setOriginQuery}
                onPlaceSelect={(place) => {
                  setOriginPlace(place);
                  setFocusPlace(place);
                }}
                onClear={() => {
                  setOriginPlace(null);
                  handleClearRoute();
                }}
                rightAction={
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:text-accent-soft disabled:opacity-60 cursor-pointer"
                  >
                    <LocateFixed className="h-3 w-3" aria-hidden="true" />
                    <span>{isLocating ? 'Locating…' : 'Use current location'}</span>
                  </button>
                }
              />

              {geoMessage ? <p className="text-xs text-status-warning">{geoMessage}</p> : null}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSwapEndpoints}
                  disabled={!originPlace && !destinationPlace}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                  <span>Swap A &amp; B</span>
                </button>
              </div>

              <PlaceAutocompleteInput
                id="route-destination-input"
                label="Destination (B)"
                placeholder="Choose meeting or client destination…"
                value={destinationQuery}
                onValueChange={setDestinationQuery}
                onPlaceSelect={(place) => {
                  setDestinationPlace(place);
                  setFocusPlace(place);
                }}
                onClear={() => {
                  setDestinationPlace(null);
                  handleClearRoute();
                }}
              />
            </div>

            {/* Travel Mode Selector */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-ink-secondary">Travel mode</p>
              <div className="grid grid-cols-4 gap-2">
                {TRAVEL_MODES.map(({ mode, label, icon: Icon }) => {
                  const active = travelMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTravelMode(mode)}
                      className={cn(
                        'flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition-all cursor-pointer',
                        active
                          ? 'border-accent bg-accent/15 text-ink shadow-accent-sm'
                          : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                      )}
                    >
                      <Icon className={cn('h-4 w-4', active ? 'text-accent' : 'text-ink-muted')} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {travelMode === 'DRIVING' ? (
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidTolls}
                    onChange={(e) => setAvoidTolls(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Avoid tolls</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidHighways}
                    onChange={(e) => setAvoidHighways(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Avoid highways</span>
                </label>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                isLoading={routeLoading}
                disabled={!originPlace || !destinationPlace}
                onClick={handleCalculateRoute}
                leftIcon={<Navigation className="h-4 w-4" aria-hidden="true" />}
              >
                Calculate Route
              </Button>
              {routeSummary ? (
                <Button variant="ghost" size="md" onClick={handleClearRoute}>
                  Clear
                </Button>
              ) : null}
            </div>

            {routeError ? (
              <p className="rounded-xl border border-status-danger/40 bg-status-danger/10 p-3 text-xs text-red-200">
                {routeError}
              </p>
            ) : null}

            {routeSummary ? (
              <div className="space-y-3 rounded-xl border border-accent/35 bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span className="text-base font-semibold text-ink">
                      {routeSummary.durationText}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                    <Compass className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                    <span>{routeSummary.distanceText}</span>
                  </div>
                </div>

                {routeSummary.warnings.length > 0 ? (
                  <p className="text-[11px] text-amber-300">{routeSummary.warnings[0]}</p>
                ) : null}

                {routeSummary.steps.length > 0 ? (
                  <div className="border-t border-line pt-2.5">
                    <button
                      type="button"
                      onClick={() => setStepsExpanded((prev) => !prev)}
                      className="flex w-full items-center justify-between text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
                    >
                      <span>Turn-by-turn steps ({routeSummary.steps.length})</span>
                      {stepsExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {stepsExpanded ? (
                      <ol className="mt-2.5 max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">
                        {routeSummary.steps.map((step, index) => (
                          <li
                            key={step.id}
                            className="flex items-start justify-between gap-3 rounded-lg border border-line/70 bg-surface px-2.5 py-2"
                          >
                            <span className="text-ink-secondary">
                              <span className="mr-1.5 font-mono text-[11px] text-accent">
                                {index + 1}.
                              </span>
                              {step.instructions}
                            </span>
                            {step.distance ? (
                              <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                                {step.distance}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </Card>

          {/* Optional Upcoming Google Calendar Venues */}
          {googleWs.isConnected ? (
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-ink">
                    Upcoming Meeting Locations
                  </h2>
                </div>
                <Badge variant="info">Google Calendar</Badge>
              </div>

              {loadingCalendarVenues ? (
                <p className="text-xs text-ink-muted">Checking upcoming calendar venues…</p>
              ) : calendarVenues.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No upcoming Google Calendar events include a physical location.
                </p>
              ) : (
                <div className="space-y-2">
                  {calendarVenues.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{ev.summary}</p>
                        <p className="truncate text-[11px] text-ink-muted">{ev.location}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!ev.location) return;
                          setDestinationQuery(ev.location);
                          window.setTimeout(() => {
                            document.getElementById('route-destination-input')?.focus();
                          }, 0);
                        }}
                      >
                        Load
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ) : null}
        </div>

        {/* Right Map Canvas Column */}
        <div className="space-y-3 lg:col-span-7">
          <RoutePlannerMap
            searchedPlace={searchedPlace}
            originPlace={originPlace}
            destinationPlace={destinationPlace}
            focusPlace={focusPlace}
            routeTrigger={routeTrigger}
            colorScheme={colorScheme}
            mapTypeId={mapTypeId}
            onRouteLoading={handleRouteLoading}
            onRouteComputed={handleRouteComputed}
            onRouteError={handleRouteError}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-ink-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Origin (A)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF2D55]" aria-hidden="true" />
                Destination (B)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" aria-hidden="true" />
                Searched Place (P)
              </span>
            </div>
            <span>
              Device location is only requested when you click Use current location.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MapsPage() {
  useDocumentTitle('Location & Route Planner');

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Location & Route Planner"
          description="Search client meeting venues, preview offices, and estimate travel routes."
        />
        <Card className="space-y-2 border-status-warning/40 bg-status-warning/10">
          <p className="text-sm font-semibold text-ink">Google Maps API key not detected</p>
          <p className="text-xs text-ink-secondary">
            Set <code className="font-mono text-ink">VITE_GOOGLE_MAPS_API_KEY</code> in your
            environment secrets and restart the server to enable interactive maps, Places search,
            and route estimation.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={MAPS_LIBRARIES}
      language="en"
      region="US"
    >
      <MapsWorkspaceContent />
    </APIProvider>
  );
}

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { useAutocompleteSuggestions } from '@/src/hooks/useAutocompleteSuggestions';
import { cn } from '@/src/lib/cn';
import { dispatchMapsQuotaExceeded, isMapsQuotaError } from '@/src/lib/googleMapsQuota';

export interface SelectedMapPlace {
  placeId: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  viewport?: google.maps.LatLngBounds | null;
}

interface PlaceAutocompleteInputProps {
  id?: string;
  label: string;
  placeholder?: string;
  value: string;
  onValueChange: (value: string) => void;
  onPlaceSelect: (place: SelectedMapPlace) => void;
  onClear?: () => void;
  disabled?: boolean;
  rightAction?: ReactNode;
}

export function PlaceAutocompleteInput({
  id,
  label,
  placeholder = 'Search an address, office, or landmark…',
  value,
  onValueChange,
  onPlaceSelect,
  onClear,
  disabled = false,
  rightAction,
}: PlaceAutocompleteInputProps) {
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const { suggestions, isLoading, error, resetSession } = useAutocompleteSuggestions(
    dropdownOpen ? value : ''
  );

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;

      setFetchingDetails(true);
      setDetailError(null);

      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport'],
        });

        const loc = place.location;
        if (!loc) {
          setDetailError('Selected place does not include coordinates.');
          return;
        }

        const displayName =
          place.displayName ||
          suggestion.placePrediction.mainText?.text ||
          suggestion.placePrediction.text.text;
        const formattedAddress =
          place.formattedAddress || suggestion.placePrediction.text.text;

        onValueChange(formattedAddress || displayName);
        setDropdownOpen(false);
        onPlaceSelect({
          placeId: place.id,
          displayName,
          formattedAddress,
          location: { lat: loc.lat(), lng: loc.lng() },
          viewport: place.viewport ?? null,
        });
        resetSession();
      } catch (err) {
        if (isMapsQuotaError(err)) {
          dispatchMapsQuotaExceeded();
          setDetailError('Google Maps Places quota reached.');
        } else {
          setDetailError(
            err instanceof Error ? err.message : 'Unable to load details for selected place.'
          );
        }
      } finally {
        setFetchingDetails(false);
      }
    },
    [placesLib, onPlaceSelect, onValueChange, resetSession]
  );

  const showSuggestions = dropdownOpen && (suggestions.length > 0 || isLoading || Boolean(error));

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-ink-secondary">
          {label}
        </label>
        {rightAction}
      </div>

      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={value}
          disabled={disabled}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            onValueChange(e.target.value);
            setDropdownOpen(true);
            setDetailError(null);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(
            'w-full rounded-xl border border-line bg-canvas py-2.5 pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted transition-colors',
            'focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60'
          )}
        />
        {isLoading || fetchingDetails ? (
          <Loader2
            className="absolute right-3 h-4 w-4 animate-spin text-accent"
            aria-label="Loading places"
          />
        ) : value ? (
          <button
            type="button"
            onClick={() => {
              onValueChange('');
              resetSession();
              setDropdownOpen(false);
              setDetailError(null);
              onClear?.();
            }}
            aria-label={`Clear ${label}`}
            className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-card hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {detailError ? (
        <p className="text-xs text-status-danger">{detailError}</p>
      ) : null}

      {showSuggestions ? (
        <div
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line-strong bg-elevated p-1.5 shadow-xl"
        >
          {isLoading && suggestions.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
              <span>Searching Google Places…</span>
            </div>
          ) : null}

          {error ? (
            <p className="px-3 py-2 text-xs text-status-danger">{error}</p>
          ) : null}

          {suggestions.map((suggestion, index) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            const mainText = pred.mainText?.text || pred.text.text;
            const secondaryText = pred.secondaryText?.text || '';
            return (
              <button
                key={`${pred.placeId}-${index}`}
                type="button"
                role="option"
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-card cursor-pointer"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{mainText}</p>
                  {secondaryText ? (
                    <p className="truncate text-[11px] text-ink-muted">{secondaryText}</p>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

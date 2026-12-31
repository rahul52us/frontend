"use client";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  Center,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { GoogleMap, MarkerF } from "@react-google-maps/api";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FiNavigation, FiSearch } from "react-icons/fi";
import {
  FALLBACK_CENTER,
  mapContainerStyle,
  mapOptions,
} from "../../dashboard/shop/component/utils/locationPicker";
import { useGoogleMaps } from "../../hooks/useGoogleMaps";
import {
  getPlaceProblem,
  lookupPoint,
  MapPlace,
  MapPoint,
  openSuggestion,
  PlaceSuggestion,
  searchPlaces,
  suggestPlaces,
} from "../../utils/mapAddress";

interface AddressMapPickerProps {
  point: MapPoint | null;
  /** place is null when the map has no usable address at that point */
  onPick: (point: MapPoint, place: MapPlace | null) => void;
  onBusyChange?: (busy: boolean) => void;
  /** Quietly tries GPS once when nothing is picked yet */
  autoLocate?: boolean;
}

/** Search, GPS or a pin on the map. Whichever is used, the full address comes from the map. */
const AddressMapPicker = ({ point, onPick, onBusyChange, autoLocate }: AddressMapPickerProps) => {
  const maps = useGoogleMaps();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [draftPoint, setDraftPoint] = useState<MapPoint | null>(null);
  const [problem, setProblem] = useState("");
  // Only the newest pick may fill the form, however slowly an older one answers
  const pickId = useRef(0);

  useEffect(() => () => void (pickId.current += 1), []);

  const setBusy = useCallback(
    (busy: boolean) => {
      setIsLocating(busy);
      onBusyChange?.(busy);
    },
    [onBusyChange]
  );

  const pick = useCallback(
    async (find: () => Promise<{ point: MapPoint; known?: MapPlace } | null>, notFound: string) => {
      const id = ++pickId.current;
      setProblem("");
      setSuggestions([]);
      setBusy(true);
      const found = await find();
      if (id !== pickId.current) return;
      if (!found) {
        setProblem(notFound);
        setBusy(false);
        return;
      }
      const spot = {
        lat: Number(found.point.lat.toFixed(6)),
        lng: Number(found.point.lng.toFixed(6)),
      };
      setDraftPoint(spot);
      const place = await lookupPoint(spot, found.known);
      if (id !== pickId.current) return;
      setBusy(false);
      const issue = getPlaceProblem(place);
      if (issue) {
        setProblem(issue);
        onPick(spot, null);
        return;
      }
      setDraftPoint(null);
      onPick(spot, place);
    },
    [onPick, setBusy]
  );

  const locateMe = (
    notFound = "We could not get your location. Please allow location access, or search for your area."
  ) =>
    pick(
      () =>
        new Promise((resolve) => {
          if (!navigator.geolocation) return resolve(null);
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ point: { lat: coords.latitude, lng: coords.longitude } }),
            () => resolve(null),
            { timeout: 10000, enableHighAccuracy: true }
          );
        }),
      notFound
    );

  const triedAutoLocate = useRef(false);
  useEffect(() => {
    // Wait for the map script, so Google is asked first and not the fallback
    if (!autoLocate || triedAutoLocate.current || maps === "loading") return;
    triedAutoLocate.current = true;
    if (!point) void locateMe("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLocate, maps]);

  const pickOnMap = (event: google.maps.MapMouseEvent) => {
    const lat = event.latLng?.lat();
    const lng = event.latLng?.lng();
    if (typeof lat !== "number" || typeof lng !== "number") return;
    void pick(async () => ({ point: { lat, lng } }), "");
  };

  const chooseSuggestion = (suggestion: PlaceSuggestion) => {
    setQuery("");
    void pick(() => openSuggestion(suggestion), "We could not open that place. Please try another one.");
  };

  // Suggestions while typing
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const found = await suggestPlaces(text);
      if (!cancelled && found) setSuggestions(found);
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const search = async () => {
    const text = query.trim();
    if (text.length < 3) {
      setProblem("Type at least 3 letters of your area, road or landmark to search.");
      return;
    }
    setProblem("");
    setIsSearching(true);
    let found = await suggestPlaces(text);
    if (!found?.length) found = await searchPlaces(text);
    setIsSearching(false);
    setSuggestions(found);
    if (!found.length) setProblem("No place found. Try a nearby road, area or landmark.");
  };

  const shownPoint = draftPoint || point;

  return (
    <VStack spacing={2.5} align="stretch">
      <Button
        type="button"
        leftIcon={<Icon as={FiNavigation} />}
        onClick={() => void locateMe()}
        isLoading={isLocating}
        loadingText="Finding the address..."
        variant="outline"
        color="var(--color-primary)"
        borderColor="var(--color-primary)"
        bg="var(--color-primary-soft)"
        rounded="xl"
        h="44px"
        fontSize="sm"
        w="full"
      >
        Use Current Location
      </Button>

      <Box position="relative">
        <InputGroup>
          <Input
            aria-label="Search your area on the map"
            placeholder="Or search area, road or landmark"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // must not submit the address form
              void search();
            }}
            autoComplete="off"
            rounded="lg"
            fontSize="sm"
            bg="var(--color-surface)"
            borderColor="var(--color-border)"
            color="var(--color-text)"
            _placeholder={{ color: "var(--color-text-muted)" }}
          />
          <InputRightElement>
            <IconButton
              type="button"
              aria-label="Search place"
              icon={<FiSearch />}
              size="sm"
              variant="ghost"
              isLoading={isSearching}
              onClick={() => void search()}
            />
          </InputRightElement>
        </InputGroup>
        {suggestions.length > 0 && (
          <VStack
            position="absolute"
            top="100%"
            left={0}
            right={0}
            mt={1}
            zIndex={5}
            align="stretch"
            spacing={0}
            maxH="230px"
            overflowY="auto"
            bg="var(--color-surface)"
            border="1px solid var(--color-border)"
            rounded="lg"
            boxShadow="lg"
          >
            {suggestions.map((item) => (
              <Box
                as="button"
                type="button"
                key={item.id}
                onClick={() => chooseSuggestion(item)}
                px={3}
                py={2}
                textAlign="left"
                _hover={{ bg: "var(--color-primary-soft)" }}
              >
                <Text fontSize="sm" fontWeight="600" color="var(--color-text)" noOfLines={1}>
                  {item.title}
                </Text>
                <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>
                  {item.subtitle}
                </Text>
              </Box>
            ))}
          </VStack>
        )}
      </Box>

      {maps === "failed" ? (
        <Text fontSize="xs" color="var(--color-text-muted)">
          The map could not be shown. You can still use your current location or the search box.
        </Text>
      ) : (
        <Box
          data-no-sheet-drag
          h={{ base: "190px", md: "220px" }}
          rounded="xl"
          overflow="hidden"
          border="1px solid var(--color-border)"
          bg="var(--color-surface-soft)"
        >
          {maps === "ready" ? (
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={shownPoint || FALLBACK_CENTER}
              zoom={shownPoint ? 17 : 11}
              options={mapOptions}
              onClick={pickOnMap}
            >
              {shownPoint && <MarkerF position={shownPoint} draggable onDragEnd={pickOnMap} />}
            </GoogleMap>
          ) : (
            <Center h="100%">
              <Spinner size="sm" color="var(--color-primary)" />
            </Center>
          )}
        </Box>
      )}
      {maps === "ready" && (
        <Text fontSize="xs" color="var(--color-text-muted)">
          Tap the map or drag the pin to your exact building.
        </Text>
      )}

      {problem && (
        <Alert status="warning" rounded="lg" fontSize="xs" py={2}>
          <AlertIcon boxSize={4} />
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      )}
    </VStack>
  );
};

export default AddressMapPicker;

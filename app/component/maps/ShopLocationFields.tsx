"use client";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Input,
  SimpleGrid,
  VStack,
} from "@chakra-ui/react";
import React from "react";
import { formatPlace, getAddressPoint, MapPlace, MapPoint } from "../../utils/mapAddress";
import AddressMapPicker from "./AddressMapPicker";

export type ShopLocation = {
  shopNo?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  coordinates?: any;
  [key: string]: any;
};

interface ShopLocationFieldsProps {
  location: ShopLocation;
  onChange: (next: ShopLocation) => void;
  error?: string;
  /** Prefix of the field names, so form errors can scroll to them */
  namePrefix?: string;
  autoLocate?: boolean;
  onBusyChange?: (busy: boolean) => void;
}

const inputStyle = {
  rounded: "lg",
  fontSize: "sm",
  bg: "var(--color-surface)",
  borderColor: "var(--color-border)",
  color: "var(--color-text)",
  _placeholder: { color: "var(--color-text-muted)" },
};
const labelStyle = { fontWeight: "600", fontSize: "xs", color: "var(--color-text)" };

const joinShopNo = (shopNo: string, mapAddress: string) =>
  [shopNo.trim(), mapAddress].filter(Boolean).join(", ");

/** The saved address starts with the shop number; this is the part that came from the map. */
const getMapAddress = ({ shopNo = "", address = "" }: ShopLocation) => {
  const prefix = shopNo.trim();
  if (!prefix || !address.startsWith(prefix)) return address;
  return address.slice(prefix.length).replace(/^,\s*/, "");
};

/** Shop or branch location. The place comes only from the map; the seller types just the shop number. */
const ShopLocationFields = ({
  location,
  onChange,
  error,
  namePrefix = "location",
  autoLocate,
  onBusyChange,
}: ShopLocationFieldsProps) => {
  const point = getAddressPoint({ coordinates: location.coordinates });
  const mapAddress = getMapAddress(location);

  const handlePick = (nextPoint: MapPoint, place: MapPlace | null) =>
    onChange({
      ...location,
      coordinates: place ? [nextPoint.lng, nextPoint.lat] : [0, 0],
      address: place ? joinShopNo(location.shopNo || "", formatPlace(place)) : "",
      city: place?.city || "",
      state: place?.state || "",
      postalCode: place?.postalCode || "",
      country: place?.country || "",
    });

  const handleShopNo = (shopNo: string) =>
    onChange({ ...location, shopNo, address: mapAddress ? joinShopNo(shopNo, mapAddress) : "" });

  const mapField = (label: string, key: string, value?: string) => (
    <FormControl>
      <FormLabel {...labelStyle}>{label}</FormLabel>
      <Input
        {...inputStyle}
        name={`${namePrefix}.${key}`}
        value={value || ""}
        title={value || ""}
        isReadOnly
        placeholder="Filled from the map"
        bg="var(--color-surface-soft)"
        cursor="default"
      />
    </FormControl>
  );

  return (
    <VStack spacing={4} align="stretch">
      {mapAddress && !point && (
        <Alert status="info" rounded="lg" fontSize="xs" py={2}>
          <AlertIcon boxSize={4} />
          <AlertDescription>
            This address has no map location yet. Pick it on the map so buyers can find you.
          </AlertDescription>
        </Alert>
      )}

      <AddressMapPicker
        point={point}
        onPick={handlePick}
        onBusyChange={onBusyChange}
        autoLocate={autoLocate}
      />

      <FormControl isInvalid={Boolean(error)}>
        {mapField("Address (from map)", "address", mapAddress)}
        <FormErrorMessage fontSize="xs">{error}</FormErrorMessage>
      </FormControl>

      <SimpleGrid columns={2} spacing={3}>
        {mapField("City", "city", location.city)}
        {mapField("State", "state", location.state)}
        {mapField("PIN Code", "postalCode", location.postalCode)}
        {mapField("Country", "country", location.country)}
      </SimpleGrid>

      <FormControl>
        <FormLabel {...labelStyle}>Shop No., Floor, Building (Optional)</FormLabel>
        <Input
          {...inputStyle}
          name={`${namePrefix}.shopNo`}
          maxLength={120}
          placeholder="e.g. Shop No. 5, Ground Floor"
          value={location.shopNo || ""}
          onChange={(e) => handleShopNo(e.target.value)}
        />
        <FormHelperText fontSize="xs" color="var(--color-text-muted)">
          The map cannot know this. It is added in front of your address.
        </FormHelperText>
      </FormControl>
    </VStack>
  );
};

export default ShopLocationFields;

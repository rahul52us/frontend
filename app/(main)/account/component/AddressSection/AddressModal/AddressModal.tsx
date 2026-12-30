"use client";

import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Checkbox,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  useBreakpointValue,
  VStack,
} from "@chakra-ui/react";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import BottomSheetDrawer from "../../../../../component/common/Drawer/BottomSheetDrawer";
import AddressMapPicker from "../../../../../component/maps/AddressMapPicker";
import { getAddressPoint, getPlaceProblem, MapPlace, MapPoint } from "../../../../../utils/mapAddress";

const fieldStyle = {
  rounded: "lg",
  fontSize: "sm",
  bg: "var(--color-surface)",
  borderColor: "var(--color-border)",
  color: "var(--color-text)",
  _placeholder: { color: "var(--color-text-muted)" },
};
const labelStyle = { fontWeight: "600", fontSize: "xs", color: "var(--color-text)" };

const toFormData = (address?: any) => ({
  name: address?.name || "",
  phone: address?.phone || "",
  line1: address?.line1 || address?.addressLine1 || "",
  line2: address?.line2 || address?.addressLine2 || "",
  city: address?.city || "",
  state: address?.state || "",
  postalCode: address?.postalCode || "",
  country: address?.country || "India",
  isDefault: Boolean(address?.isDefault),
});

const MapField = ({ label, name, value }: { label: string; name: string; value: string }) => (
  <FormControl>
    <FormLabel {...labelStyle}>{label}</FormLabel>
    <Input
      {...fieldStyle}
      name={name}
      value={value}
      title={value}
      isReadOnly
      placeholder="Filled from the map"
      bg="var(--color-surface-soft)"
      cursor="default"
    />
  </FormControl>
);

export const AddressForm = memo(
  ({
    currentAddress,
    onSubmit,
  }: {
    currentAddress?: any;
    onSubmit: any;
  }) => {
    const [formData, setFormData] = useState(() => toFormData(currentAddress));
    const [point, setPoint] = useState<MapPoint | null>(() => getAddressPoint(currentAddress));
    const [isPicking, setIsPicking] = useState(false);
    const [error, setError] = useState("");
    const errorRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (error) errorRef.current?.scrollIntoView({ block: "nearest" });
    }, [error]);

    useEffect(() => {
      if (!currentAddress) return;
      setFormData(toFormData(currentAddress));
      setPoint(getAddressPoint(currentAddress));
      setError("");
    }, [currentAddress]);

    const handlePick = useCallback((nextPoint: MapPoint, place: MapPlace | null) => {
      // No usable address at the new pin: drop the old one, so the form never shows a different place
      setPoint(place ? nextPoint : null);
      setFormData((prev) => ({
        ...prev,
        ...(place || { line1: "", city: "", state: "", postalCode: "" }),
        country: place?.country || "India",
      }));
      setError("");
    }, []);

    // Browsers skip "required" on read-only fields, so the map part is checked here
    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      const problem = isPicking
        ? "Please wait, the address is still being filled from the map."
        : !point
        ? "Please pick your location on the map first."
        : getPlaceProblem(formData);
      setError(problem);
      if (problem) {
        event.preventDefault();
        return;
      }
      return onSubmit(event);
    };

    return (
      <form onSubmit={handleSubmit} id="address-form">
        <input type="hidden" name="coordinates" value={point ? `${point.lng},${point.lat}` : ""} />
        <VStack spacing={3.5} align="stretch">
          {currentAddress && !point && (
            <Alert status="info" rounded="lg" fontSize="xs" py={2}>
              <AlertIcon boxSize={4} />
              <AlertDescription>
                This address has no map location yet. Pick it on the map to keep using it.
              </AlertDescription>
            </Alert>
          )}

          <AddressMapPicker point={point} onPick={handlePick} onBusyChange={setIsPicking} />

          <MapField label="Address (from map)" name="line1" value={formData.line1} />

          <Grid templateColumns="repeat(2, 1fr)" gap={3}>
            <MapField label="City" name="city" value={formData.city} />
            <MapField label="State" name="state" value={formData.state} />
            <MapField label="PIN Code" name="postalCode" value={formData.postalCode} />
            <MapField label="Country" name="country" value={formData.country} />
          </Grid>

          <FormControl>
            <FormLabel {...labelStyle}>House / Flat No., Floor, Landmark (Optional)</FormLabel>
            <Input
              {...fieldStyle}
              name="line2"
              maxLength={300}
              placeholder="e.g. Flat 302, 3rd floor, near temple"
              value={formData.line2}
              onChange={(e) => setFormData({ ...formData, line2: e.target.value })}
            />
            <FormHelperText fontSize="xs" color="var(--color-text-muted)">
              The map cannot know this, so it helps the delivery person find you.
            </FormHelperText>
          </FormControl>

          <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)" }} gap={3}>
            <FormControl isRequired>
              <FormLabel {...labelStyle}>Address Label</FormLabel>
              <Input
                {...fieldStyle}
                name="name"
                maxLength={120}
                placeholder="e.g. Home, Work, Parents"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel {...labelStyle}>Phone Number</FormLabel>
              <Input
                {...fieldStyle}
                name="phone"
                type="tel"
                inputMode="tel"
                pattern="(\+?91[\s\-]?|0)?[6-9][0-9]{4}[\s\-]?[0-9]{5}"
                title="Enter a valid 10-digit mobile number"
                placeholder="10-digit mobile number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </FormControl>
          </Grid>

          <Checkbox
            name="isDefault"
            isChecked={formData.isDefault}
            onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
            colorScheme="brand"
            color="var(--color-text)"
            fontSize="sm"
          >
            Set as default delivery address
          </Checkbox>

          {error && (
            <Alert status="error" rounded="lg" fontSize="sm" py={2} ref={errorRef}>
              <AlertIcon boxSize={4} />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </VStack>
      </form>
    );
  }
);
AddressForm.displayName = "AddressForm";

interface AddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAddress?: any;
  isEditing?: boolean;
  handleSubmit: (e: any) => Promise<any> | void;
}

const AddressModal: React.FC<AddressModalProps> = ({
  isOpen,
  onClose,
  currentAddress,
  isEditing,
  handleSubmit,
}) => {
  const isMobile = useBreakpointValue({ base: true, md: false });

  if (isMobile) {
    return (
      <BottomSheetDrawer
        isOpen={isOpen}
        onClose={onClose}
        title={isEditing ? "Edit Address" : "Add New Address"}
        footer={
          <Button
            type="submit"
            form="address-form"
            colorScheme="brand"
            bg="var(--color-primary)"
            color="white"
            w="full"
            size="md"
            rounded="xl"
          >
            Save Address
          </Button>
        }
      >
        <AddressForm currentAddress={currentAddress} onSubmit={handleSubmit} />
      </BottomSheetDrawer>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="lg">
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent
        bg="var(--color-surface)"
        borderColor="var(--color-border)"
        borderWidth="1px"
        rounded="2xl"
        p={2}
      >
        <ModalHeader fontSize="lg" fontWeight="bold" color="var(--color-text)">
          {isEditing ? "Edit Address" : "Add New Address"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody py={2} maxH="65vh" overflowY="auto">
          <AddressForm currentAddress={currentAddress} onSubmit={handleSubmit} />
        </ModalBody>
        <ModalFooter gap={3}>
          <Button variant="ghost" onClick={onClose} rounded="xl" size="md">
            Cancel
          </Button>
          <Button
            type="submit"
            form="address-form"
            colorScheme="brand"
            bg="var(--color-primary)"
            color="white"
            rounded="xl"
            size="md"
          >
            Save Address
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddressModal;

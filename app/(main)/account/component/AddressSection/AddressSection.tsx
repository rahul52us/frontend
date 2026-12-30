"use client";

import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Icon,
  Skeleton,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { FaMapMarkedAlt, FaPlus } from "react-icons/fa";
import ConfirmationModal from "../../../../component/common/ConfirmationModal/ConfirmationModal";
import stores from "../../../../store/stores";
import { parseFormCoordinates } from "../../../../utils/addressCoordinates";
import AddressCard from "./AddressCard/AddressCard";
import AddressModal from "./AddressModal/AddressModal";

export const AddressesSection = memo(observer(() => {
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { auth } = stores;

  // Local state for modal management
  const [currentAddress, setCurrentAddress] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [deletingAddress, setDeletingAddress] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Theme tokens
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const headingColor = useColorModeValue("gray.800", "white");
  const emptyBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const emptyBorder = useColorModeValue("gray.200", "whiteAlpha.300");
  const emptyTileBg = useColorModeValue("purple.50", "whiteAlpha.100");
  const emptyTileColor = useColorModeValue("purple.500", "purple.200");

  useEffect(() => {
    if (auth.token && auth.addresses.length === 0) {
      void auth.fetchAddresses().catch(() => {});
    }
  }, [auth.token, auth.addresses.length, auth]);

  const handleAddNew = useCallback(() => {
    setCurrentAddress(null);
    setIsEditing(false);
    onOpen();
  }, [onOpen]);

  useEffect(() => {
    const onExternalAdd = () => handleAddNew();
    window.addEventListener("bs:add-address", onExternalAdd);
    return () => window.removeEventListener("bs:add-address", onExternalAdd);
  }, [handleAddNew]);

  const handleEdit = useCallback((address: any) => {
    setCurrentAddress(address);
    setIsEditing(true);
    onOpen();
  }, [onOpen]);

  const handleDeleteClick = useCallback((address: any) => {
    setDeletingAddress(address);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deletingAddress) return;
    setIsDeleting(true);
    try {
      await auth.deleteAddress(deletingAddress._id || deletingAddress.id);
      toast({
        title: "Address removed",
        description: "The address has been removed from your account.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch {
      toast({ title: "Failed to delete address", status: "error" });
    } finally {
      setIsDeleting(false);
      setDeletingAddress(null);
    }
  }, [auth, deletingAddress, toast]);

  const handleSetDefault = useCallback(async (id: string) => {
    try {
      await auth.setDefaultAddress(id);
      toast({
        title: "Default address updated",
        description: "Your default address has been updated.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch {
      toast({ title: "Failed to set default", status: "error" });
    }
  }, [auth, toast]);

  const handleSubmit = useCallback(async (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data: any = Object.fromEntries(formData.entries());

    const addressData = {
      name: data.name,
      phone: data.phone,
      addressLine1: data.line1,
      line1: data.line1,
      addressLine2: data.line2,
      line2: data.line2,
      city: data.city,
      state: data.state,
      postalCode: data.postalCode,
      country: data.country,
      isDefault: data.isDefault === "on",
      coordinates: parseFormCoordinates(data.coordinates),
    };

    try {
      if (isEditing && currentAddress) {
        await auth.updateAddress(currentAddress._id || currentAddress.id, addressData);
        toast({
          title: "Address updated",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else {
        await auth.addAddress(addressData);
        toast({
          title: "Address added",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }
      onClose();
    } catch (err: any) {
      toast({ title: "Could not save address", description: err?.message, status: "error" });
    }
  }, [auth, currentAddress, isEditing, onClose, toast]);

  const isInitialLoading = auth.isLoading && auth.addresses.length === 0;

  // Default address first, then the rest in their existing order
  const sortedAddresses = useMemo(() => {
    return [...auth.addresses].sort(
      (a: any, b: any) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault))
    );
  }, [auth.addresses]);

  const gridColumns = { base: "1fr", lg: "repeat(2, 1fr)" };

  return (
    <Box>
      {/* Header (hidden on mobile where sticky bar handles title & + Add new) */}
      <Flex
        display={{ base: "none", md: "flex" }}
        justify="space-between"
        align="center"
        gap={3}
        mb={3.5}
        pb={3}
        borderBottom="1px solid"
        borderColor="var(--color-border)"
      >
        <Box minW={0}>
          <Heading
            as="h2"
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="700"
            lineHeight="1.25"
            letterSpacing="-0.01em"
            color={headingColor}
          >
            My addresses
          </Heading>
          <Text fontSize="xs" color={mutedColor} mt={0.5}>
            Where we deliver your orders
          </Text>
        </Box>

        {sortedAddresses.length > 0 && (
          <Button
            leftIcon={<FaPlus size="12px" />}
            colorScheme="brand"
            size="sm"
            h={10}
            px={4}
            rounded="full"
            flexShrink={0}
            onClick={handleAddNew}
          >
            Add new
          </Button>
        )}
      </Flex>

      {/* Loading skeletons */}
      {isInitialLoading && (
        <Grid templateColumns={gridColumns} gap={{ base: 3, md: 5 }}>
          <Skeleton h="190px" rounded="2xl" />
          <Skeleton h="190px" rounded="2xl" />
        </Grid>
      )}

      {/* Empty state */}
      {!isInitialLoading && sortedAddresses.length === 0 && (
        <VStack
          spacing={3}
          py={10}
          px={6}
          bg={emptyBg}
          borderWidth="1px"
          borderStyle="dashed"
          borderColor={emptyBorder}
          rounded="2xl"
          textAlign="center"
        >
          <Flex
            boxSize={14}
            align="center"
            justify="center"
            rounded="2xl"
            bg={emptyTileBg}
            color={emptyTileColor}
          >
            <Icon as={FaMapMarkedAlt} boxSize={6} />
          </Flex>
          <Box>
            <Text fontWeight="bold" color={headingColor}>
              No saved addresses
            </Text>
            <Text fontSize="sm" color={mutedColor} mt={1}>
              Add an address to check out faster.
            </Text>
          </Box>
          <Button
            leftIcon={<FaPlus size="12px" />}
            colorScheme="brand"
            h={12}
            px={6}
            rounded="xl"
            w={{ base: "full", sm: "auto" }}
            onClick={handleAddNew}
          >
            Add address
          </Button>
        </VStack>
      )}

      {/* Address list */}
      {!isInitialLoading && sortedAddresses.length > 0 && (
        <Grid templateColumns={gridColumns} gap={{ base: 3, md: 5 }}>
          {sortedAddresses.map((address: any) => (
            <AddressCard
              key={address._id || address.id}
              address={address}
              handleEdit={handleEdit}
              handleSetDefault={handleSetDefault}
              handleDelete={handleDeleteClick}
            />
          ))}
        </Grid>
      )}

      <AddressModal
        isOpen={isOpen}
        onClose={onClose}
        currentAddress={currentAddress}
        isEditing={isEditing}
        handleSubmit={handleSubmit}
      />

      {deletingAddress && (
        <ConfirmationModal
          isOpen={Boolean(deletingAddress)}
          onClose={() => setDeletingAddress(null)}
          onConfirm={confirmDelete}
          title="Delete address"
          message={`Are you sure you want to delete ${deletingAddress.name}?`}
          confirmText="Delete"
          confirmButtonProps={{ colorScheme: "red", isLoading: isDeleting }}
          cancelText="Cancel"
        />
      )}
    </Box>
  );
}));

AddressesSection.displayName = "AddressesSection";

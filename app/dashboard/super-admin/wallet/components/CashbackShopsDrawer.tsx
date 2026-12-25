"use client";

import {
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Skeleton,
  Spinner,
  Switch,
  Text,
  VStack,
} from "@chakra-ui/react";
import React from "react";
import { FiSearch, FiShoppingBag, FiX } from "react-icons/fi";
import { dashboardPalette } from "../../../../layouts/dashboardLayout/dashboardPalette";
import { CashbackShopItem } from "../types";

interface CashbackShopsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cashbackRatePercent: number;
  shops: CashbackShopItem[];
  shopsLoading: boolean;
  shopSearch: string;
  onShopSearchChange: (val: string) => void;
  shopFilter: "all" | "selected";
  onShopFilterChange: (filter: "all" | "selected") => void;
  shopSummary: { totalShops: number; selectedCount: number };
  shopPagination: { page: number; totalPages: number; total: number };
  onPageChange: (nextPage: number) => void;
  togglingShopId: string | null;
  onToggleShop: (shopId: string, enabled: boolean) => void;
  bulkUpdating: boolean;
  onBulkUpdate: (action: "enable_all" | "disable_all") => void;
}

export default function CashbackShopsDrawer({
  isOpen,
  onClose,
  cashbackRatePercent,
  shops,
  shopsLoading,
  shopSearch,
  onShopSearchChange,
  shopFilter,
  onShopFilterChange,
  shopSummary,
  shopPagination,
  onPageChange,
  togglingShopId,
  onToggleShop,
  bulkUpdating,
  onBulkUpdate,
}: CashbackShopsDrawerProps) {
  const cardBg = dashboardPalette.surface;
  const subBg = dashboardPalette.surfaceSoft;
  const titleCol = dashboardPalette.text;
  const mutedCol = dashboardPalette.textMuted;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="right" size="md">
      <DrawerOverlay backdropFilter="blur(4px)" />
      <DrawerContent bg={cardBg}>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px" borderColor={dashboardPalette.border}>
          <HStack spacing={2.5}>
            <Flex
              w="34px"
              h="34px"
              borderRadius="10px"
              bg={dashboardPalette.successSoft}
              color={dashboardPalette.success}
              align="center"
              justify="center"
            >
              <Icon as={FiShoppingBag} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="md" fontWeight="800" color={titleCol}>
                Eligible Cashback Shops
              </Text>
              <Text fontSize="xs" fontWeight="500" color={mutedCol}>
                {shopSummary.selectedCount} of {shopSummary.totalShops} shops enabled ({cashbackRatePercent}% cashback)
              </Text>
            </Box>
          </HStack>
        </DrawerHeader>

        <DrawerBody py={4}>
          <VStack align="stretch" spacing={3}>
            <InputGroup size="sm">
              <InputLeftElement pointerEvents="none">
                <Icon as={FiSearch} color={mutedCol} />
              </InputLeftElement>
              <Input
                value={shopSearch}
                onChange={(e) => onShopSearchChange(e.target.value)}
                placeholder="Search shop by name, code, or city..."
                borderRadius="12px"
                bg={subBg}
                borderColor={dashboardPalette.border}
                focusBorderColor="var(--color-primary)"
              />
              {(shopsLoading || shopSearch) && (
                <InputRightElement>
                  {shopsLoading ? (
                    <Spinner size="xs" color="var(--color-primary)" />
                  ) : (
                    <Button
                      size="xs"
                      variant="ghost"
                      p={0}
                      minW="24px"
                      h="24px"
                      onClick={() => onShopSearchChange("")}
                    >
                      <Icon as={FiX} />
                    </Button>
                  )}
                </InputRightElement>
              )}
            </InputGroup>

            <Flex justify="space-between" align="center" gap={2} flexWrap="wrap">
              <HStack spacing={1.5}>
                <Button
                  size="xs"
                  borderRadius="full"
                  variant={shopFilter === "all" ? "solid" : "outline"}
                  colorScheme={shopFilter === "all" ? "brand" : "gray"}
                  onClick={() => onShopFilterChange("all")}
                >
                  All ({shopSummary.totalShops})
                </Button>
                <Button
                  size="xs"
                  borderRadius="full"
                  variant={shopFilter === "selected" ? "solid" : "outline"}
                  colorScheme={shopFilter === "selected" ? "brand" : "gray"}
                  onClick={() => onShopFilterChange("selected")}
                >
                  Selected ({shopSummary.selectedCount})
                </Button>
              </HStack>

              <HStack spacing={1.5}>
                <Button
                  size="xs"
                  variant="outline"
                  borderRadius="10px"
                  isLoading={bulkUpdating}
                  onClick={() => onBulkUpdate("enable_all")}
                >
                  Enable {shopSearch.trim() ? "Matching" : "All"}
                </Button>
                {shopSummary.selectedCount > 0 && (
                  <Button
                    size="xs"
                    variant="ghost"
                    colorScheme="red"
                    borderRadius="10px"
                    isLoading={bulkUpdating}
                    onClick={() => onBulkUpdate("disable_all")}
                  >
                    Disable {shopSearch.trim() ? "Matching" : "All"}
                  </Button>
                )}
              </HStack>
            </Flex>

            {shopsLoading && shops.length === 0 ? (
              <VStack spacing={2.5}>
                <Skeleton h="52px" w="full" borderRadius="12px" />
                <Skeleton h="52px" w="full" borderRadius="12px" />
                <Skeleton h="52px" w="full" borderRadius="12px" />
              </VStack>
            ) : shops.length === 0 ? (
              <Box p={6} textAlign="center" borderRadius="14px" bg={subBg} border="1px dashed" borderColor={dashboardPalette.border}>
                <Text fontSize="xs" fontWeight="600" color={mutedCol}>
                  {shopSearch.trim()
                    ? `No shops found matching "${shopSearch.trim()}".`
                    : shopFilter === "selected"
                    ? "No shops enabled yet. Switch to All to enable shops."
                    : "No shops available yet."}
                </Text>
              </Box>
            ) : (
              <VStack align="stretch" spacing={2}>
                {shops.map((shop) => (
                  <Flex
                    key={shop._id}
                    align="center"
                    justify="space-between"
                    gap={3}
                    p={3}
                    borderRadius="12px"
                    border="1.5px solid"
                    borderColor={shop.enabled ? "var(--color-primary)" : dashboardPalette.border}
                    bg={shop.enabled ? dashboardPalette.accentSoft : subBg}
                    transition="all 0.15s ease"
                  >
                    <Box minW={0} flex={1}>
                      <Text fontSize="xs" fontWeight="700" color={titleCol} noOfLines={1}>
                        {shop.name}
                      </Text>
                      <Text fontSize="11px" color={mutedCol} noOfLines={1}>
                        {[shop.city, shop.companyCode].filter(Boolean).join(" · ") || "Seller Shop"}
                      </Text>
                    </Box>
                    <Switch
                      size="md"
                      colorScheme="brand"
                      isChecked={shop.enabled}
                      isDisabled={togglingShopId === shop._id}
                      onChange={(e) => onToggleShop(shop._id, e.target.checked)}
                    />
                  </Flex>
                ))}
              </VStack>
            )}
          </VStack>
        </DrawerBody>

        <DrawerFooter
          borderTopWidth="1px"
          borderColor={dashboardPalette.border}
          flexDirection={{ base: "column", sm: "row" }}
          gap={2.5}
          justifyContent="space-between"
          alignItems="stretch"
        >
          {shopPagination.totalPages > 1 && (
            <HStack spacing={2} justify={{ base: "space-between", sm: "flex-start" }}>
              <Button
                size="xs"
                variant="outline"
                borderRadius="10px"
                isDisabled={shopPagination.page <= 1}
                onClick={() => onPageChange(Math.max(1, shopPagination.page - 1))}
              >
                Prev
              </Button>
              <Text fontSize="xs" color={mutedCol}>
                Page {shopPagination.page} / {shopPagination.totalPages}
              </Text>
              <Button
                size="xs"
                variant="outline"
                borderRadius="10px"
                isDisabled={shopPagination.page >= shopPagination.totalPages}
                onClick={() => onPageChange(Math.min(shopPagination.totalPages, shopPagination.page + 1))}
              >
                Next
              </Button>
            </HStack>
          )}
          <Button
            size="md"
            w={{ base: "full", sm: shopPagination.totalPages > 1 ? "auto" : "full" }}
            px={6}
            borderRadius="12px"
            bg="var(--color-primary)"
            _hover={{ bg: "var(--color-primary-hover)" }}
            color="white"
            fontWeight="700"
            onClick={onClose}
          >
            Done
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

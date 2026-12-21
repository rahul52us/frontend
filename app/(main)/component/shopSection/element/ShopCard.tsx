"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Text,
  Tooltip,
  VStack,
  useColorMode,
  useToast,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import React, { memo, useCallback, useEffect, useState } from "react";
import { FaStar } from "react-icons/fa";
import {
  FiArrowUpRight,
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiEdit3,
  FiEye,
  FiMapPin,
  FiNavigation,
  FiPhoneCall,
  FiUserCheck,
  FiUserPlus,
} from "react-icons/fi";
import { useCartToast } from "../../../../hooks/useCartToast";
import stores from "../../../../store/stores";

const INR_FORMATTER = new Intl.NumberFormat("en-IN");
const TODAY_WEEKDAY_KEY = new Date()
  .toLocaleDateString("en-US", { weekday: "long" })
  .toLowerCase();

interface ShopCardProps {
  shop: {
    _id?: string;
    name: string;
    description?: string;
    rating?: number;
    location?: {
      address?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    contactInfo?: {
      phone?: string;
      email?: string;
      website?: string;
      socialMedia?: {
        facebook?: string;
        instagram?: string;
        twitter?: string;
        linkedin?: string;
        youtube?: string;
      };
    };
    logo?: {
      url?: string;
      name?: string;
    };
    coverImage?: {
      url?: string;
      name?: string;
    };
    operatingHours?: {
      monday?: string;
      tuesday?: string;
      wednesday?: string;
      thursday?: string;
      friday?: string;
      saturday?: string;
      sunday?: string;
    };
    isActive?: boolean;
    shopStatus?: string;
    reviewStatus?: string;
    reviewRemarks?: string;
    categories?: string[];
    distanceMeters?: number;
    distanceKm?: number;
    [key: string]: any;
  };
  onClick?: (_shop?: any) => void;
  onView?: (_shop?: any) => void;
  onEdit?: (_shop?: any) => void;
  showAdminActions?: boolean;
  bestsellers?: any[];
}

const ShopCard: React.FC<ShopCardProps> = ({
  shop,
  onClick,
  onView,
  onEdit,
  showAdminActions = false,
  bestsellers = [],
}) => {
  const router = useRouter();
  const toast = useToast();
  const { cartStore, shopStore } = stores;
  const { showAddToCartToast } = useCartToast();
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(Boolean(shop?.isFollowing));
  const [followerCount, setFollowerCount] = useState(
    Math.max(0, Number(shop?.followerCount || 0))
  );
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    setIsFollowing(Boolean(shop?.isFollowing));
    setFollowerCount(Math.max(0, Number(shop?.followerCount || 0)));
  }, [shop?._id, shop?.isFollowing, shop?.followerCount]);

  const handleToggleFollow = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!shop?._id || followLoading) return;
      setFollowLoading(true);
      try {
        const res = await shopStore.toggleFollowShop(String(shop._id));
        setIsFollowing(res.following);
        setFollowerCount(res.followerCount);
        toast({
          title: res.following
            ? `Following ${shop?.name || "shop"}`
            : `Unfollowed ${shop?.name || "shop"}`,
          status: res.following ? "success" : "info",
          duration: 2000,
          isClosable: true,
          position: "top",
        });
      } catch (err: any) {
        toast({
          title:
            err?.response?.status === 401
              ? "Please login to follow shops"
              : "Could not update follow status",
          status: "warning",
          duration: 2500,
          isClosable: true,
          position: "top",
        });
      } finally {
        setFollowLoading(false);
      }
    },
    [shop?._id, shop?.name, followLoading, shopStore, toast]
  );

  // Single ColorMode subscription + CSS vars (replaces 17 useColorModeValue hooks per card)
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const cardBg = isDark ? "var(--color-surface)" : "white";
  const borderColor = "var(--color-border)";
  const titleColor = "var(--color-text)";
  const mutedText = "var(--color-text-muted)";
  const dockBg = "var(--color-surface-hover)";
  const chipBg = "var(--color-surface-hover)";
  const chipColor = "var(--color-text)";
  const hoverTitleColor = isDark ? "brand.300" : "brand.600";
  const thumbBg = isDark ? "gray.800" : "gray.100";
  const callBtnBg = isDark ? "rgba(34, 197, 94, 0.16)" : "green.50";
  const callBtnColor = isDark ? "green.300" : "green.600";
  const desktopActionBg = isDark ? "rgba(255, 255, 255, 0.08)" : "white";
  const desktopActionBorder = isDark ? "whiteAlpha.200" : "gray.200";
  const addPillBg = isDark ? "rgba(255, 50, 105, 0.14)" : "white";
  const addPillColor = isDark ? "#FB7185" : "#FF3269";
  const addPillBorder = isDark ? "#FB7185" : "#FF3269";
  const miniCardBg = isDark ? "rgba(255, 255, 255, 0.04)" : "#F8FAFC";

  const shopSlug = shop?.name?.replace(/\s+/g, "-").toLowerCase() || "shop";

  const distanceKm =
    typeof shop?.distanceKm === "number"
      ? Number(shop.distanceKm.toFixed(1))
      : typeof shop?.distanceMeters === "number"
      ? Number((shop.distanceMeters / 1000).toFixed(1))
      : null;

  const coverUrl =
    shop?.coverImage?.url ||
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80";

  const logoUrl =
    shop?.logo?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      shop?.name || "Shop"
    )}&background=2563EB&color=fff&bold=true`;

  const isOpen =
    !shop?.shopStatus ||
    shop.shopStatus.toLowerCase() === "open" ||
    shop.shopStatus.toLowerCase() === "active" ||
    shop?.isActive;

  const rawShopRating = Number(shop?.ratings?.averageRating ?? shop?.rating ?? 0);
  const rating = rawShopRating > 0 ? rawShopRating.toFixed(1) : "New";
  const locationLabel =
    [shop?.location?.address, shop?.location?.city]
      .filter(Boolean)
      .join(", ") || "Nearby Local Store";

  const todayHours =
    shop?.operatingHours?.[TODAY_WEEKDAY_KEY as keyof NonNullable<ShopCardProps["shop"]["operatingHours"]>] ||
    "9:00 AM – 9:00 PM";

  const handleNavigate = useCallback(() => {
    if (shop?._id) {
      router.push(`/shop?id=${shop._id}&slug=${shopSlug}`);
      return;
    }
    router.push(`/shop-details?title=${shopSlug}`);
  }, [router, shop?._id, shopSlug]);

  const handleCallShop = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (shop?.contactInfo?.phone) {
      window.location.href = `tel:${shop.contactInfo.phone}`;
    }
  }, [shop?.contactInfo?.phone]);

  const handleOpenDirections = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const query = encodeURIComponent(
      `${shop?.name || ""} ${shop?.location?.address || ""} ${
        shop?.location?.city || ""
      }`.trim()
    );
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${query}`,
      "_blank"
    );
  }, [shop?.name, shop?.location?.address, shop?.location?.city]);

  const handleCardClick = useCallback(() => {
    if (onClick) {
      onClick(shop);
      return;
    }
    if (showAdminActions && onView) {
      onView(shop);
      return;
    }
    handleNavigate();
  }, [handleNavigate, onClick, onView, shop, showAdminActions]);

  const getAdminReviewBadge = () => {
    switch (shop?.reviewStatus) {
      case "approved":
        return { label: "Approved", color: "green" };
      case "changes_requested":
        return { label: "Changes Requested", color: "orange" };
      case "rejected":
        return { label: "Rejected", color: "red" };
      case "pending":
      default:
        return { label: "Pending", color: "purple" };
    }
  };

  const adminReviewBadge = getAdminReviewBadge();

  return (
    <>
      {/* ===================================================================
          1. NATIVE MOBILE APP CARD (Horizontal, Compact, Fast-Scanning)
          Visible on Mobile (`base`), Hidden on Tablet/Desktop (`md`)
         =================================================================== */}
      <Box
        display={{ base: "block", md: "none" }}
        w="full"
        bg={cardBg}
        borderRadius="2xl"
        border="1px solid"
        borderColor={borderColor}
        p={2.5}
        boxShadow="0 2px 10px rgba(0, 0, 0, 0.03)"
        cursor="pointer"
        onClick={handleCardClick}
        _active={{ transform: "scale(0.98)" }}
        transition="transform 0.15s ease"
        position="relative"
        overflow="hidden"
      >
        <Flex gap={3} align="center">
          {/* Left: Square Thumbnail with Corner Logo & Status Badge */}
          <Box
            position="relative"
            w="88px"
            h="88px"
            borderRadius="xl"
            overflow="hidden"
            bg={thumbBg}
            flexShrink={0}
          >
            <Image
              src={coverUrl}
              alt={shop?.name}
              w="full"
              h="full"
              objectFit="cover"
              loading="lazy"
              decoding="async"
            />
            <Box
              position="absolute"
              inset={0}
              bgGradient="linear(to-t, blackAlpha.700 0%, transparent 60%)"
            />

            {/* Top-Left Live Status Pill */}
            <HStack
              position="absolute"
              top={1.5}
              left={1.5}
              spacing={1}
              bg="whiteAlpha.950"
              px={1.5}
              py={0.5}
              rounded="md"
              boxShadow="2xs"
            >
              <Box
                w="5px"
                h="5px"
                rounded="full"
                bg={isOpen ? "green.500" : "red.500"}
              />
              <Text
                fontSize="8px"
                fontWeight="800"
                color="gray.800"
                textTransform="uppercase"
              >
                {isOpen ? "Open" : "Closed"}
              </Text>
            </HStack>

            {/* Bottom-Left Mini Store Avatar + Distance */}
            <HStack
              position="absolute"
              bottom={1.5}
              left={1.5}
              right={1.5}
              justify="space-between"
              align="flex-end"
            >
              <Image
                src={logoUrl}
                alt={shop?.name}
                boxSize="26px"
                rounded="lg"
                objectFit="cover"
                loading="lazy"
                decoding="async"
                border="1.5px solid white"
                bg="white"
                boxShadow="sm"
              />
              {distanceKm !== null && (
                <Badge
                  bg="blackAlpha.700"
                  color="white"
                  fontSize="8px"
                  fontWeight="700"
                  px={1.5}
                  py={0.5}
                  rounded="md"
                  backdropFilter="blur(4px)"
                >
                  {distanceKm} km
                </Badge>
              )}
            </HStack>
          </Box>

          {/* Center: Store Info (App-Style Hierarchy) */}
          <VStack align="flex-start" spacing={1} flex="1" minW={0}>
            {/* Title + Verified */}
            <HStack spacing={1} w="full" align="center" justify="space-between">
              <HStack spacing={1} minW={0} flex="1">
                <Text
                  fontSize="sm"
                  textTransform={'capitalize'}
                  fontWeight="700"
                  color={titleColor}
                  noOfLines={1}
                  lineHeight="1.2"
                  _active={{ color: hoverTitleColor }}
                  transition="color 0.15s ease"
                >
                  {shop?.name}
                </Text>
                <Icon
                  as={FiCheckCircle}
                  color="var(--color-primary)"
                  boxSize={3.5}
                  flexShrink={0}
                />
              </HStack>
              {showAdminActions && (
                <Badge
                  colorScheme={adminReviewBadge.color}
                  fontSize="9px"
                  fontWeight="700"
                  px={1.5}
                  py={0.5}
                  borderRadius="full"
                  flexShrink={0}
                  textTransform="capitalize"
                >
                  {adminReviewBadge.label}
                </Badge>
              )}
            </HStack>

            {/* Rating Pill + City/Location */}
            <HStack spacing={2} w="full">
              <HStack
                spacing={0.5}
                bg="green.600"
                color="white"
                px={1.5}
                py={0.2}
                rounded="md"
                fontSize="10px"
                fontWeight="800"
                flexShrink={0}
              >
                <Text>{rating}</Text>
                <Icon as={FaStar} boxSize={2} />
              </HStack>

              <HStack
                spacing={1}
                color={mutedText}
                fontSize="11px"
                fontWeight="500"
                minW={0}
              >
                <Icon as={FiMapPin} boxSize={2.5} color="gray.400" flexShrink={0} />
                <Text noOfLines={1}>
                  {shop?.location?.city || locationLabel}
                </Text>
              </HStack>
            </HStack>

            {/* Categories + Quick Action Buttons Row */}
            <Flex
              w="full"
              align="center"
              justify="space-between"
              pt={1}
              gap={2}
            >
              {/* Category Tags */}
              <HStack spacing={1} overflow="hidden" flex="1">
                {(shop?.categories?.length ? shop.categories : ["Local Shop"])
                  .slice(0, 2)
                  .map((cat, idx) => (
                    <Badge
                      key={idx}
                      bg={chipBg}
                      color={chipColor}
                      fontSize="9px"
                      fontWeight="600"
                      px={2}
                      py={0.5}
                      borderRadius="md"
                      textTransform="none"
                      noOfLines={1}
                    >
                      {cat}
                    </Badge>
                  ))}
              </HStack>

              {/* Action Buttons: Admin Mode vs Buyer Mode */}
              {showAdminActions ? (
                <HStack spacing={1.5} flexShrink={0}>
                  {onView && (
                    <Button
                      size="xs"
                      variant="outline"
                      leftIcon={<FiEye size={11} />}
                      px={2}
                      h="26px"
                      borderRadius="lg"
                      fontSize="10px"
                      fontWeight="700"
                      borderColor={borderColor}
                      _hover={{ bg: chipBg }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(shop);
                      }}
                    >
                      View
                    </Button>
                  )}
                  {onEdit && (
                    <Button
                      size="xs"
                      bgGradient="linear(135deg, var(--color-primary, #5B6CFF) 0%, var(--color-secondary, #C44AE8) 100%)"
                      color="white"
                      leftIcon={<FiEdit3 size={11} />}
                      px={2}
                      h="26px"
                      borderRadius="lg"
                      fontSize="10px"
                      fontWeight="700"
                      boxShadow="0 4px 10px rgba(91, 108, 255, 0.22)"
                      _hover={{ opacity: 0.9 }}
                      _active={{ transform: "scale(0.96)" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(shop);
                      }}
                    >
                      Review
                    </Button>
                  )}
                </HStack>
              ) : (
                /* Native App Quick-Tap Icons (Follow, Call, Map, Enter) */
                <HStack spacing={1.5} flexShrink={0}>
                  {shop?._id && (
                    <Button
                      size="xs"
                      h="26px"
                      px={2}
                      borderRadius="lg"
                      fontSize="10px"
                      fontWeight="700"
                      variant={isFollowing ? "solid" : "outline"}
                      colorScheme={isFollowing ? "purple" : "gray"}
                      leftIcon={isFollowing ? <FiUserCheck size={11} /> : <FiUserPlus size={11} />}
                      isLoading={followLoading}
                      onClick={handleToggleFollow}
                      aria-label={isFollowing ? "Following shop" : "Follow shop"}
                    >
                      {isFollowing ? "Following" : "Follow"}
                      {followerCount > 0 ? ` · ${followerCount}` : ""}
                    </Button>
                  )}
                  <IconButton
                    aria-label="Directions"
                    icon={<FiNavigation size={12} />}
                    size="xs"
                    w="26px"
                    h="26px"
                    minW="26px"
                    rounded="full"
                    bg="var(--color-primary-soft)"
                    color="var(--color-primary)"
                    onClick={handleOpenDirections}
                  />
                  <Flex
                    w="26px"
                    h="26px"
                    rounded="full"
                    bg="var(--color-primary)"
                    color="white"
                    align="center"
                    justify="center"
                    transition="all 0.15s ease"
                    _groupHover={{ transform: "scale(1.05)" }}
                  >
                    <Icon as={FiChevronRight} boxSize={3.5} />
                  </Flex>
                </HStack>
              )}
            </Flex>
          </VStack>
        </Flex>

        {/* LoveLocal-Style Inline Bestsellers Product Strip (Mobile) */}
        {!showAdminActions && bestsellers.length > 0 && (
          <Box
            mt={3}
            pt={2.5}
            borderTop="1px solid"
            borderColor={borderColor}
            onClick={(e) => e.stopPropagation()}
          >
            <Flex align="center" justify="space-between" mb={2} px={0.5}>
              <Text fontSize="xs" fontWeight="800" color={titleColor}>
                Bestsellers
              </Text>
              <HStack
                spacing={0.5}
                fontSize="11px"
                fontWeight="700"
                color="var(--color-primary-text)"
                cursor="pointer"
                onClick={handleNavigate}
              >
                <Text>Explore</Text>
                <Icon as={FiChevronRight} boxSize={3.5} />
              </HStack>
            </Flex>

            <Flex
              gap={2}
              overflowX="auto"
              pb={0.5}
              sx={{
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
              }}
            >
              {bestsellers.map((prod: any, idx: number) => {
                const pid = String(prod?.productId || prod?._id || idx);
                const imgUrl =
                  typeof prod?.image === "string"
                    ? prod.image
                    : prod?.image?.url ||
                      (typeof prod?.images?.[0] === "string"
                        ? prod.images[0]
                        : prod?.images?.[0]?.url) ||
                      "";
                const price = Number(prod?.price ?? prod?.sellingPrice ?? 0);
                const mrp = Number(prod?.originalPrice ?? prod?.mrp ?? 0);
                const discount =
                  mrp > price && price > 0
                    ? Math.round(((mrp - price) / mrp) * 100)
                    : 0;

                return (
                  <Box
                    key={pid}
                    w="114px"
                    flexShrink={0}
                    bg={miniCardBg}
                    borderRadius="xl"
                    border="1px solid"
                    borderColor={borderColor}
                    p={1.5}
                    display="flex"
                    flexDirection="column"
                    justifyContent="space-between"
                    onClick={() => router.push(`/product?productId=${pid}`)}
                  >
                    <Box>
                      <Box
                        position="relative"
                        w="full"
                        h="84px"
                        bg="white"
                        borderRadius="lg"
                        overflow="hidden"
                        p={1.5}
                        mb={1.5}
                      >
                        {imgUrl ? (
                          <Image
                            src={imgUrl}
                            alt={prod?.name || "Product"}
                            w="full"
                            h="full"
                            objectFit="contain"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <Flex w="full" h="full" align="center" justify="center" color="gray.400">
                            <Icon as={FiEye} boxSize={4} />
                          </Flex>
                        )}
                        {discount > 0 && (
                          <Badge
                            position="absolute"
                            top={1}
                            left={1}
                            bg="#7C3AED"
                            color="white"
                            fontSize="8px"
                            fontWeight="800"
                            px={1}
                            py={0.2}
                            rounded="sm"
                          >
                            {discount}% OFF
                          </Badge>
                        )}
                      </Box>

                      <Text
                        fontSize="11px"
                        fontWeight="700"
                        color={titleColor}
                        noOfLines={2}
                        lineHeight="1.25"
                        mb={1}
                      >
                        {prod?.name || prod?.title || "Product"}
                      </Text>
                    </Box>

                    <Box mt="auto">
                      <HStack spacing={1} align="baseline" mb={1.5}>
                        <Text fontSize="11px" fontWeight="800" color={titleColor}>
                          ₹{INR_FORMATTER.format(Math.round(price))}
                        </Text>
                        {mrp > price && (
                          <Text
                            fontSize="9px"
                            color={mutedText}
                            textDecoration="line-through"
                          >
                            ₹{INR_FORMATTER.format(Math.round(mrp))}
                          </Text>
                        )}
                      </HStack>

                      <Button
                        w="full"
                        size="xs"
                        h="26px"
                        borderRadius="lg"
                        bg={addPillBg}
                        color={addPillColor}
                        border="1.5px solid"
                        borderColor={addPillBorder}
                        fontSize="11px"
                        fontWeight="800"
                        isLoading={addingProductId === pid}
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            setAddingProductId(pid);
                            await cartStore.addToCart(prod);
                            showAddToCartToast(prod);
                          } finally {
                            setAddingProductId(null);
                          }
                        }}
                        _hover={{
                          bg: "#FF3269",
                          color: "white",
                          borderColor: "#FF3269",
                        }}
                      >
                        ADD
                      </Button>
                    </Box>
                  </Box>
                );
              })}
            </Flex>
          </Box>
        )}
      </Box>

      {/* ===================================================================
          2. DESKTOP VERTICAL STOREFRONT CARD
          Hidden on Mobile (`base`), Visible on Tablet/Desktop (`md`)
         =================================================================== */}
      <Box
        display={{ base: "none", md: "flex" }}
        w="full"
        h="full"
        flexDirection="column"
        justifyContent="space-between"
        bg={cardBg}
        borderRadius="2xl"
        border="1px solid"
        borderColor={borderColor}
        p={2}
        cursor="pointer"
        role="group"
        onClick={handleNavigate}
        _active={{ transform: "scale(0.985)" }}
        transition="transform 0.2s ease, box-shadow 0.2s ease"
        boxShadow="0 4px 16px rgba(0, 0, 0, 0.04)"
        _hover={{
          transform: "translateY(-5px)",
          boxShadow: "0 16px 32px -10px rgba(37, 99, 235, 0.16)",
        }}
      >
        <Box>
          {/* Framed Inset Cover Image */}
          <Box
            position="relative"
            h="145px"
            w="full"
            borderRadius="xl"
            overflow="hidden"
            bg={thumbBg}
          >
            <Image
              src={coverUrl}
              alt={shop?.coverImage?.name || shop?.name || "Shop cover"}
              w="full"
              h="full"
              objectFit="cover"
              loading="lazy"
              decoding="async"
              transition="transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)"
              _groupHover={{ transform: "scale(1.07)" }}
            />

            <Box
              position="absolute"
              inset={0}
              bgGradient="linear(to-b, blackAlpha.400 0%, transparent 45%, blackAlpha.700 100%)"
            />

            {/* Top-Left: Live Status Pill */}
            <HStack
              position="absolute"
              top={2.5}
              left={2.5}
              spacing={1.5}
              px={2.5}
              py={1}
              borderRadius="full"
              bg="whiteAlpha.950"
              backdropFilter="blur(8px)"
              boxShadow="sm"
            >
              <Box
                w="7px"
                h="7px"
                borderRadius="full"
                bg={isOpen ? "green.500" : "red.500"}
              />
              <Text
                fontSize="10px"
                fontWeight="800"
                color="gray.800"
                textTransform="uppercase"
                letterSpacing="0.04em"
              >
                {shop?.shopStatus || (isOpen ? "Open Now" : "Closed")}
              </Text>
            </HStack>

            {/* Top-Right: Distance Pill */}
            {distanceKm !== null && (
              <HStack
                position="absolute"
                top={2.5}
                right={2.5}
                spacing={1}
                px={2.5}
                py={1}
                borderRadius="full"
                bg="blackAlpha.700"
                color="white"
                backdropFilter="blur(8px)"
              >
                <Icon as={FiNavigation} boxSize={2.5} color="var(--color-secondary)" />
                <Text fontSize="10px" fontWeight="700">
                  {distanceKm} km
                </Text>
              </HStack>
            )}

            {/* Bottom-Right of Cover: Operating Hours */}
            <HStack
              position="absolute"
              bottom={2}
              right={2.5}
              spacing={1}
              color="whiteAlpha.900"
              fontSize="10px"
              fontWeight="600"
            >
              <Icon as={FiClock} boxSize={2.5} />
              <Text noOfLines={1}>{todayHours}</Text>
            </HStack>
          </Box>

          {/* Overlapping Avatar + Rating Row */}
          <Flex
            px={2.5}
            mt="-26px"
            mb={2}
            justify="space-between"
            align="flex-end"
            position="relative"
            zIndex={2}
          >
            <Box
              boxSize="52px"
              borderRadius="2xl"
              bg="white"
              p="3px"
              boxShadow="0 6px 16px rgba(0, 0, 0, 0.12)"
              border="1px solid"
              borderColor="gray.100"
              transition="transform 0.25s ease"
              _groupHover={{ transform: "scale(1.05)" }}
            >
              <Image
                src={logoUrl}
                alt={shop?.logo?.name || shop?.name}
                w="full"
                h="full"
                objectFit="cover"
                loading="lazy"
                decoding="async"
                borderRadius="xl"
              />
            </Box>

            <HStack
              spacing={1}
              bg="amber.50"
              border="1px solid"
              borderColor="amber.200"
              px={2}
              py={0.5}
              borderRadius="lg"
            >
              <Icon as={FaStar} color="amber.400" boxSize={3} />
              <Text fontSize="xs" fontWeight="800" color="gray.700">
                {rating}
              </Text>
              <Text fontSize="10px" color="gray.500" fontWeight="600">
                • Verified
              </Text>
            </HStack>
          </Flex>

          {/* Store Details Body */}
          <Box px={2.5} pb={3}>
            <HStack spacing={1.5} align="center">
              <Text
                fontSize="md"
                textTransform={'capitalize'}
                fontWeight="700"
                color={titleColor}
                noOfLines={1}
                letterSpacing="-0.01em"
                _groupHover={{ color: hoverTitleColor }}
                transition="color 0.15s ease"
              >
                {shop?.name}
              </Text>
              <Icon
                as={FiCheckCircle}
                color="var(--color-primary)"
                boxSize={3.5}
                flexShrink={0}
              />
            </HStack>

            <HStack spacing={1} mt={0.5} color={mutedText}>
              <Icon as={FiMapPin} boxSize={3} color="var(--color-primary)" flexShrink={0} />
              <Text fontSize="xs" fontWeight="400" noOfLines={1}>
                {locationLabel}
              </Text>
            </HStack>

            <Text
              fontSize="xs"
              color={mutedText}
              noOfLines={1}
              mt={1.5}
              lineHeight="1.4"
            >
              {shop?.description ||
                "Quality products & fast local delivery from your neighborhood store."}
            </Text>

            <HStack spacing={1.5} mt={2.5} overflow="hidden">
              {(shop?.categories?.length ? shop.categories : ["Local Store"])
                .slice(0, 2)
                .map((cat, idx) => (
                  <Badge
                    key={idx}
                    bg={chipBg}
                    color={chipColor}
                    fontSize="10px"
                    fontWeight="600"
                    px={2.5}
                    py={0.5}
                    borderRadius="full"
                    textTransform="none"
                    noOfLines={1}
                  >
                    {cat}
                  </Badge>
                ))}
              {shop?.categories?.length > 2 && (
                <Badge
                  bg="var(--color-surface-hover)"
                  color="var(--color-primary)"
                  fontSize="10px"
                  fontWeight="700"
                  px={2}
                  py={0.5}
                  borderRadius="full"
                >
                  +{shop.categories.length - 2}
                </Badge>
              )}
            </HStack>
          </Box>
        </Box>

        {/* Bottom Action Dock */}
        <Flex
          bg={dockBg}
          p={1.5}
          borderRadius="xl"
          align="center"
          justify="space-between"
          gap={1.5}
          w="full"
          minW={0}
          mt="auto"
        >
          <Tooltip label="Get Directions" hasArrow>
            <IconButton
              aria-label="Directions"
              icon={<FiMapPin size={14} />}
              size="sm"
              w="32px"
              h="32px"
              minW="32px"
              flexShrink={0}
              borderRadius="lg"
              bg={desktopActionBg}
              color="var(--color-primary-text)"
              border="1px solid"
              borderColor={desktopActionBorder}
              boxShadow="2xs"
              _hover={{
                bg: "var(--color-primary)",
                color: "white",
                borderColor: "var(--color-primary)",
              }}
              onClick={handleOpenDirections}
            />
          </Tooltip>

          {shop?._id && (
            <Button
              size="sm"
              h="32px"
              px={2.5}
              flexShrink={0}
              borderRadius="lg"
              fontSize="11px"
              fontWeight="700"
              iconSpacing={1}
              variant="outline"
              bg={isFollowing ? (isDark ? "whiteAlpha.200" : "purple.50") : desktopActionBg}
              color={isFollowing ? (isDark ? "purple.200" : "purple.600") : titleColor}
              borderColor={isFollowing ? "purple.300" : desktopActionBorder}
              leftIcon={isFollowing ? <FiUserCheck size={12} /> : <FiUserPlus size={12} />}
              isLoading={followLoading}
              onClick={handleToggleFollow}
              _hover={{
                borderColor: "var(--color-primary)",
                color: "var(--color-primary)",
              }}
              aria-label={isFollowing ? "Following shop" : "Follow shop"}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}

          <Button
            size="sm"
            h="32px"
            px={2.5}
            flex="1"
            minW={0}
            borderRadius="lg"
            bgGradient="linear(to-r, var(--color-primary), var(--color-secondary))"
            color="white"
            fontSize="11px"
            fontWeight="700"
            iconSpacing={1}
            rightIcon={<FiArrowUpRight size={13} />}
            _hover={{
              opacity: 0.9,
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleNavigate();
            }}
          >
            <Text as="span" noOfLines={1}>
              Visit Store
            </Text>
          </Button>
        </Flex>
      </Box>
    </>
  );
};

export default memo(ShopCard);
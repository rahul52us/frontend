"use client";

import {
  AspectRatio,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Text,
  VStack,
  useColorMode,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState, memo } from "react";
import { FiCheck, FiMapPin, FiShare2, FiShoppingBag } from "react-icons/fi";
import { useCartToast } from "../../../../hooks/useCartToast";
import stores from "../../../../store/stores";
import { getProductPath, needsVariantChoice } from "../../../../utils/productSkus";
import { shareContent } from "../../../../utils/shareUtils";
import ProductLikeButton from "./ProductLikeButton";

const INR_FORMATTER = new Intl.NumberFormat("en-IN");

const extractImageUrl = (img: any): string => {
  if (!img) return "";
  if (typeof img === "string") return img;
  return img.url || img.src || "";
};

const ProductCard = ({ product, i }: { product: any; i?: number }) => {
  const router = useRouter();
  const {
    image,
    images,
    name,
    title,
    price,
    sellingPrice,
    originalPrice,
    mrp,
    _id,
    productId,
    stock,
    quantity,
    availability,
    isOutOfStock: directOutOfStock,
  } = product || {};

  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  // Single ColorMode subscription instead of 8 useColorModeValue hooks per card
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const cardBg = isDark ? "#131C31" : "white";
  const borderColor = isDark ? "rgba(148, 163, 184, 0.16)" : "#ECEFF5";
  const imageBg = "white";
  const textPrimary = isDark ? "#F8FAFC" : "#111827";
  const textMuted = isDark ? "#94A3B8" : "#6B7280";
  const priceColor = isDark ? "#FFFFFF" : "#111827";
  const hoverColor = "var(--color-primary-text)";
  const addBtnBg = isDark ? "#1E293B" : "white";
  const addBtnColor = isDark ? "#FB7185" : "#FF3269";
  const addBtnBorder = isDark ? "#FB7185" : "#FF3269";

  const { showAddToCartToast } = useCartToast();
  const { cartStore } = stores;

  // Safe image resolution
  const normalizedImages: string[] = Array.isArray(images)
    ? images.map(extractImageUrl).filter(Boolean)
    : [];
  const primaryImage =
    extractImageUrl(image) ||
    normalizedImages[0] ||
    "";
  const hasValidImage = Boolean(primaryImage) && !imgError;

  // Price & Discount Calculation matching Lovable reference
  const basePrice = Number(price ?? sellingPrice ?? 0);
  const rawDiscountPrice = Number((product as any)?.discountPrice ?? 0);
  const hasValidDiscountPrice = rawDiscountPrice > 0 && rawDiscountPrice < basePrice;
  const finalPrice = hasValidDiscountPrice ? rawDiscountPrice : basePrice;
  const rawOriginalPrice = hasValidDiscountPrice
    ? Math.max(basePrice, Number(originalPrice ?? mrp ?? 0))
    : Number(originalPrice ?? mrp ?? 0);
  const hasDiscount = rawOriginalPrice > finalPrice && finalPrice > 0;
  const discountPercent = hasDiscount
    ? Math.round(((rawOriginalPrice - finalPrice) / rawOriginalPrice) * 100)
    : 0;

  // Out of stock logic
  const isOutOfStock =
    stock === 0 ||
    quantity === 0 ||
    availability === "out_of_stock" ||
    directOutOfStock === true;

  const productTitle = name || title || "Product";
  const rawBrand = String(product?.brand || "").trim();
  const displayBrand = rawBrand && rawBrand.toLowerCase() !== "brand" ? rawBrand : "";
  const shopObj = typeof product?.company === "object" ? product.company : null;
  const shopId = shopObj?._id || (typeof product?.company === "string" ? product.company : "");
  const shopName = String(shopObj?.name || product?.shopName || "").trim();

  const handleAddToCart = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAdding || isOutOfStock) return;
    if (needsVariantChoice(product)) {
      router.push(getProductPath(product));
      return;
    }
    try {
      setIsAdding(true);
      await cartStore.addToCart(product);
      showAddToCartToast(product);
      setJustAdded(true);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      addedTimerRef.current = setTimeout(() => setJustAdded(false), 1200);
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error("Add to cart failed:", err?.response?.data?.message || err?.message);
    } finally {
      setIsAdding(false);
    }
  }, [cartStore, isAdding, isOutOfStock, product, router, showAddToCartToast]);

  const navigateToProduct = useCallback(() => {
    router.push(`/product?productId=${productId || _id}`);
  }, [router, productId, _id]);

  const handleShopClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (shopId) router.push(`/shop?id=${shopId}`);
  }, [router, shopId]);

  return (
    <Box
      as="article"
      role="group"
      cursor="pointer"
      onClick={navigateToProduct}
      borderRadius="2xl"
      overflow="hidden"
      bg={cardBg}
      border="1px solid"
      borderColor={borderColor}
      boxShadow="0 2px 10px rgba(15, 23, 42, 0.03)"
      transition="all 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
      _hover={{
        transform: "translateY(-3px)",
        borderColor: "var(--color-primary-border)",
        boxShadow: "0 12px 24px -8px rgba(91, 33, 182, 0.14)",
      }}
      _active={{ transform: "scale(0.985)" }}
      h="full"
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
      style={{
        animationDelay: typeof i === "number" ? `${i * 50}ms` : undefined,
      }}
    >
      {/* Product Image Container (Clean 1:1 Zepto Frame) */}
      <Box
        position="relative"
        overflow="hidden"
        bg={imageBg}
        p={0}
      >
        <AspectRatio ratio={1} w="full">
          {hasValidImage ? (
            <Image
              src={primaryImage}
              alt={productTitle}
              objectFit="contain"
              p={1.5}
              loading="lazy"
              decoding="async"
              transition="transform 0.5s ease, opacity 0.3s ease, filter 0.3s ease"
              _groupHover={{ transform: "scale(1.04)" }}
              opacity={isOutOfStock ? 0.5 : 1}
              filter={isOutOfStock ? "grayscale(100%)" : "none"}
              onError={() => setImgError(true)}
            />
          ) : (
            <Flex
              w="100%"
              h="100%"
              align="center"
              justify="center"
              direction="column"
              gap={2.5}
              px={4}
              bgGradient="linear(to-br, rgba(255, 63, 108, 0.14), rgba(59, 130, 246, 0.12))"
            >
              <Flex
                w="48px"
                h="48px"
                rounded="2xl"
                bg="whiteAlpha.150"
                border="1px solid"
                borderColor="whiteAlpha.200"
                align="center"
                justify="center"
                color="#FF6B8E"
              >
                <Icon as={FiShoppingBag} boxSize={5} />
              </Flex>
              <Text
                fontSize="11px"
                fontWeight="600"
                color={textMuted}
                textAlign="center"
                noOfLines={1}
              >
                {displayBrand || productTitle}
              </Text>
            </Flex>
          )}
        </AspectRatio>

        {/* Top-Left: Discount Badge */}
        {discountPercent > 0 && (
          <Badge
            position="absolute"
            top={2.5}
            left={2.5}
            zIndex={2}
            borderRadius="md"
            bg="#FF3F6C"
            color="white"
            px={2}
            py={0.5}
            fontSize="10px"
            fontWeight="800"
            letterSpacing="0.04em"
            textTransform="uppercase"
          >
            {discountPercent}% OFF
          </Badge>
        )}

        {/* Top-Right: Wishlist & Share Buttons */}
        <VStack
          position="absolute"
          top={2.5}
          right={2.5}
          zIndex={3}
          spacing={1.5}
          onClick={(e) => e.stopPropagation()}
        >
          <ProductLikeButton product={product} />
          <IconButton
            aria-label="Share product"
            icon={<FiShare2 size={13} />}
            size="xs"
            w="28px"
            h="28px"
            minW="28px"
            isRound
            bg={isDark ? "rgba(15, 23, 42, 0.72)" : "rgba(255, 255, 255, 0.92)"}
            color={isDark ? "gray.200" : "gray.700"}
            border="1px solid"
            borderColor={isDark ? "whiteAlpha.200" : "gray.200"}
            boxShadow="0 2px 6px rgba(0,0,0,0.08)"
            _hover={{ color: "brand.500", borderColor: "brand.300" }}
            onClick={(e) => {
              e.stopPropagation();
              const shareProductId = product?.productId || product?._id || product?.id;
              const priceVal = Number(finalPrice || 0);
              const priceTxt = priceVal > 0 ? ` for ₹${INR_FORMATTER.format(priceVal)}` : "";
              void shareContent({
                title: name || "Product on Business Sahayata",
                text: `Check out ${name || "this product"}${priceTxt} on Business Sahayata!`,
                path: shareProductId ? `/product?productId=${shareProductId}` : undefined,
                imageUrl: hasValidImage ? primaryImage : undefined,
              });
            }}
          />
        </VStack>

        {/* Bottom-Right: Signature Zepto ADD Pill */}
        {!isOutOfStock && (
          <Button
            position="absolute"
            bottom={2}
            right={2}
            zIndex={3}
            size="xs"
            h="30px"
            px={3.5}
            borderRadius="lg"
            bg={justAdded ? "#16A34A" : addBtnBg}
            color={justAdded ? "white" : addBtnColor}
            border="1.5px solid"
            borderColor={justAdded ? "#16A34A" : addBtnBorder}
            fontWeight="800"
            fontSize="11px"
            letterSpacing="0.03em"
            boxShadow="0 4px 12px rgba(255, 50, 105, 0.16)"
            isLoading={isAdding}
            leftIcon={justAdded ? <Icon as={FiCheck} boxSize={3} /> : undefined}
            _hover={{
              bg: justAdded ? "#15803D" : "#FF3269",
              color: "white",
              borderColor: justAdded ? "#15803D" : "#FF3269",
            }}
            onClick={handleAddToCart}
          >
            {justAdded ? "Added" : "ADD"}
          </Button>
        )}

        {/* Bottom-Left: Rating Pill (subtle) */}
        {!isOutOfStock && Number(product?.ratings?.average ?? product?.rating ?? product?.averageRating ?? 0) > 0 && (
          <HStack
            position="absolute"
            bottom={2}
            left={2}
            zIndex={2}
            spacing={1}
            px={1.5}
            py={0.5}
            borderRadius="md"
            bg="rgba(15, 23, 42, 0.72)"
            backdropFilter="blur(6px)"
          >
            <Text fontSize="10px" fontWeight="800" color="white">
              {Number(product?.ratings?.average ?? product?.rating ?? product?.averageRating).toFixed(1)}
            </Text>
            <Text fontSize="10px" color="#2DD4BF" lineHeight="1">
              ★
            </Text>
            {Number(product?.ratings?.count ?? product?.reviewCount ?? product?.numReviews ?? 0) > 0 && (
              <Text fontSize="10px" color="gray.300" fontWeight="600">
                | {Number(product?.ratings?.count ?? product?.reviewCount ?? product?.numReviews)}
              </Text>
            )}
          </HStack>
        )}

        {/* Bottom-Center: Out of Stock Banner */}
        {isOutOfStock && (
          <Box
            position="absolute"
            insetX={2.5}
            bottom={2.5}
            zIndex={2}
            borderRadius="lg"
            bg="rgba(0, 0, 0, 0.75)"
            backdropFilter="blur(4px)"
            py={1}
            textAlign="center"
            color="white"
            fontSize="xs"
            fontWeight="700"
          >
            Out of stock
          </Box>
        )}
      </Box>

      {/* Product Information Body (Zepto Hierarchy: Price -> Title -> Brand/Shop) */}
      <Box px={{ base: 2.5, md: 3 }} pt={1} pb={{ base: 2.5, md: 3 }} flex={1} display="flex" flexDirection="column" justifyContent="space-between">
        <Box minW={0}>
          <HStack spacing={1.5} align="baseline" mb={1} minH="20px" wrap="nowrap" overflow="hidden">
            <Text
              fontSize={{ base: "sm", md: "md" }}
              fontWeight="800"
              color={priceColor}
              lineHeight="1.1"
              whiteSpace="nowrap"
            >
              ₹{INR_FORMATTER.format(Math.round(finalPrice))}
            </Text>

            {hasDiscount && (
              <Text
                fontSize="11px"
                color={textMuted}
                textDecoration="line-through"
                lineHeight="1"
                whiteSpace="nowrap"
              >
                ₹{INR_FORMATTER.format(Math.round(rawOriginalPrice))}
              </Text>
            )}

            {hasDiscount && (
              <Text fontSize="10px" fontWeight="800" color="#16A34A" lineHeight="1" whiteSpace="nowrap">
                {discountPercent}% off
              </Text>
            )}
          </HStack>

          <Text
            fontSize={{ base: "12.5px", md: "13.5px" }}
            fontWeight="600"
            color={textPrimary}
            noOfLines={2}
            minH={{ base: "33px", md: "35px" }}
            lineHeight="1.3"
            title={productTitle}
            _groupHover={{ color: hoverColor }}
            transition="color 0.2s ease"
          >
            {productTitle}
          </Text>
        </Box>

        <HStack justify="space-between" align="center" mt={1.5} minH="16px" spacing={2}>
          {displayBrand ? (
            <Text
              fontSize="10px"
              fontWeight="700"
              color={textMuted}
              textTransform="uppercase"
              letterSpacing="0.06em"
              noOfLines={1}
            >
              {displayBrand}
            </Text>
          ) : (
            <Box />
          )}

          {shopName && shopId && (
            <HStack
              display={{ base: "none", sm: "flex" }}
              spacing={1}
              color={textMuted}
              _hover={{ color: hoverColor }}
              onClick={handleShopClick}
              w="fit-content"
              maxW="65%"
            >
              <Icon as={FiMapPin} boxSize={2.5} flexShrink={0} color="#10B981" />
              <Text fontSize="10px" fontWeight="600" noOfLines={1}>
                {shopName}
              </Text>
            </HStack>
          )}
        </HStack>
      </Box>
    </Box>
  );
};

export default memo(ProductCard);

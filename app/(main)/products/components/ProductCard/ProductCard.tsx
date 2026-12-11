"use client";

import {
  AspectRatio,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Image,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import React, { useState, memo } from "react";
import { FiCheck, FiMapPin, FiShoppingBag } from "react-icons/fi";
import { useCartToast } from "../../../../hooks/useCartToast";
import stores from "../../../../store/stores";
import ProductLikeButton from "./ProductLikeButton";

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

  // Theme color tokens
  const cardBg = useColorModeValue("white", "#0F172A");
  const borderColor = useColorModeValue("gray.200", "rgba(148, 163, 184, 0.16)");
  const imageBg = useColorModeValue("gray.50", "#162033");
  const textPrimary = useColorModeValue("#282C3F", "#F8FAFC");
  const textMuted = useColorModeValue("#535766", "#94A3B8");
  const priceColor = useColorModeValue("#1E293B", "#FFFFFF");
  const hoverColor = "var(--color-primary)";
  const addBtnBg = useColorModeValue("white", "rgba(56, 189, 248, 0.14)");
  const addBtnColor = useColorModeValue("var(--color-primary)", "#7DD3FC");
  const addBtnBorder = useColorModeValue("var(--color-primary)", "rgba(56, 189, 248, 0.5)");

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
  const finalPrice = Number(price ?? sellingPrice ?? 0);
  const rawOriginalPrice = Number(originalPrice ?? mrp ?? 0);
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

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAdding || isOutOfStock) return;
    try {
      setIsAdding(true);
      await cartStore.addToCart(product);
      showAddToCartToast(product);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error("Add to cart failed:", err?.response?.data?.message || err?.message);
    } finally {
      setIsAdding(false);
    }
  };

  const navigateToProduct = () => {
    router.push(`/product?productId=${productId || _id}`);
  };

  return (
    <Box
      as="article"
      role="group"
      cursor="pointer"
      onClick={navigateToProduct}
      borderRadius="xl"
      overflow="hidden"
      bg={cardBg}
      border="1px solid"
      borderColor={borderColor}
      transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
      _hover={{
        transform: "translateY(-4px)",
        borderColor: "rgba(255, 63, 108, 0.45)",
        boxShadow: "0 14px 28px -10px rgba(0, 0, 0, 0.22)",
      }}
      _active={{ transform: "scale(0.98)" }}
      h="full"
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
      style={{
        animationDelay: typeof i === "number" ? `${i * 50}ms` : undefined,
      }}
    >
      {/* Product Image Container (Compact 1:1) */}
      <Box
        position="relative"
        overflow="hidden"
        bg={imageBg}
        borderBottom="1px solid"
        borderColor={borderColor}
      >
        <AspectRatio ratio={1} w="full">
          {hasValidImage ? (
            <Image
              src={primaryImage}
              alt={productTitle}
              objectFit="cover"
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

        {/* Top-Right: Wishlist / Like Button */}
        <Box
          position="absolute"
          top={2.5}
          right={2.5}
          zIndex={3}
          onClick={(e) => e.stopPropagation()}
        >
          <ProductLikeButton product={product} />
        </Box>

        {/* Bottom-Left: Rating Pill */}
        {!isOutOfStock && Number(product?.rating || product?.averageRating || 0) > 0 && (
          <HStack
            position="absolute"
            bottom={2.5}
            left={2.5}
            zIndex={2}
            spacing={1}
            px={2}
            py={0.5}
            borderRadius="md"
            bg="rgba(15, 23, 42, 0.78)"
            backdropFilter="blur(6px)"
          >
            <Text fontSize="10px" fontWeight="800" color="white">
              {Number(product?.rating || product?.averageRating).toFixed(1)}
            </Text>
            <Text fontSize="10px" color="#2DD4BF" lineHeight="1">
              ★
            </Text>
            {Number(product?.reviewCount || product?.numReviews || 0) > 0 && (
              <Text fontSize="10px" color="gray.300" fontWeight="600">
                | {Number(product?.reviewCount || product?.numReviews)}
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

      {/* Product Information Body */}
      <Box p={{ base: 2, md: 2.5 }} flex={1} display="flex" flexDirection="column" justifyContent="space-between">
        <Box minW={0}>
          {displayBrand && (
            <Text
              fontSize="10px"
              fontWeight="800"
              color={textMuted}
              textTransform="uppercase"
              letterSpacing="0.08em"
              noOfLines={1}
              lineHeight="1.2"
              mb={0.5}
            >
              {displayBrand}
            </Text>
          )}
          <Text
            fontSize={{ base: "xs", md: "sm" }}
            fontWeight="700"
            color={textPrimary}
            noOfLines={1}
            lineHeight="1.3"
            title={productTitle}
            _groupHover={{ color: hoverColor }}
            transition="color 0.2s ease"
          >
            {productTitle}
          </Text>
          {shopName && shopId && (
            <HStack
              spacing={1}
              mt={0.5}
              color={textMuted}
              _hover={{ color: "var(--color-primary)" }}
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/shop?id=${shopId}`);
              }}
              w="fit-content"
              maxW="full"
            >
              <Icon as={FiMapPin} boxSize={2.5} flexShrink={0} color="#10B981" />
              <Text fontSize="10px" fontWeight="600" noOfLines={1}>
                {shopName}
              </Text>
            </HStack>
          )}
        </Box>

        {/* Price + MRP + % OFF + Clean Add to Bag */}
        <Flex mt={2} pt={1.5} borderTop="1px solid" borderColor={borderColor} align="center" justify="space-between" gap={1.5}>
          <Box minW={0} flex={1}>
            <HStack spacing={1.5} align="baseline" wrap="wrap">
              <Text
                fontSize={{ base: "sm", md: "md" }}
                fontWeight="800"
                color={priceColor}
                lineHeight="1.1"
                noOfLines={1}
              >
                ₹{finalPrice.toLocaleString("en-IN")}
              </Text>

              {hasDiscount && (
                <Text
                  fontSize="11px"
                  color={textMuted}
                  textDecoration="line-through"
                  lineHeight="1"
                  noOfLines={1}
                >
                  ₹{rawOriginalPrice.toLocaleString("en-IN")}
                </Text>
              )}
            </HStack>
            {hasDiscount && (
              <Text fontSize="10px" fontWeight="700" color="#FF905A" mt={0.5}>
                {discountPercent}% OFF
              </Text>
            )}
          </Box>

          {!isOutOfStock && (
            <Button
              size="xs"
              h="28px"
              px={2.5}
              borderRadius="lg"
              bg={justAdded ? "green.500" : addBtnBg}
              color={justAdded ? "white" : addBtnColor}
              border="1px solid"
              borderColor={justAdded ? "green.500" : addBtnBorder}
              fontWeight="700"
              fontSize="11px"
              flexShrink={0}
              isLoading={isAdding}
              leftIcon={<Icon as={justAdded ? FiCheck : FiShoppingBag} boxSize={3} />}
              _hover={{
                bg: justAdded ? "green.600" : "var(--color-primary)",
                color: "white",
                borderColor: justAdded ? "green.600" : "var(--color-primary)",
              }}
              onClick={handleAddToCart}
            >
              {justAdded ? "Added" : "Add"}
            </Button>
          )}
        </Flex>
      </Box>
    </Box>
  );
};

export default memo(ProductCard);

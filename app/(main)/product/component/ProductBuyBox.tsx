"use client";

import {
  Box,
  Button,
  Flex,
  HStack,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import React, { memo, useCallback, useMemo, useState } from "react";
import { FiBell, FiBellOff, FiCreditCard, FiShoppingCart } from "react-icons/fi";
import CouponOffers from "../../individual-product/component/CouponOffers.tsx/CouponOffers";
import ProductLikeButton from "../../products/components/ProductCard/ProductLikeButton";
import stores from "../../../store/stores";
import { useCartToast } from "../../../hooks/useCartToast";
import { useStockAlert } from "../../../hooks/useStockAlert";

const DEFAULT_OFFERS: string[] = [];

const ProductBuyBox = memo(
  observer(({ product, selectedVariant }: { product: any; selectedVariant?: Record<string, string> }) => {
    const { cartStore } = stores;
    const { showAddToCartToast } = useCartToast();
    const router = useRouter();
    const toast = useToast();

    const [isAdding, setIsAdding] = useState(false);
    const {
      isOutOfStock,
      isAlertSubscribed,
      isAlertLoading,
      handleToggleStockAlert,
    } = useStockAlert(product);

    const { brand, _id, id } = product || {};

    // Hoisted Theme Tokens
    const mutedText = useColorModeValue("gray.500", "gray.400");
    const sellerColor = useColorModeValue("blue.600", "blue.400");
    const dividerColor = useColorModeValue("gray.100", "gray.700");

    const handleAddToCart = useCallback(async () => {
      if (isOutOfStock || isAdding || !product) return;
      try {
        setIsAdding(true);
        const productWithVariant = selectedVariant
          ? { ...product, variant: { ...(product.variant || {}), ...selectedVariant } }
          : product;
        await cartStore.addToCart(productWithVariant);
        showAddToCartToast(productWithVariant);
      } catch (err: any) {
        toast({
          title: "Unable to add to cart",
          description: err?.response?.data?.message || err?.message || "Please try again.",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setIsAdding(false);
      }
    }, [cartStore, isAdding, isOutOfStock, product, selectedVariant, showAddToCartToast, toast]);

    const handleBuyNow = useCallback(async () => {
      if (isOutOfStock || !product) return;
      const params = new URLSearchParams({
        buyNow: "true",
        productId: String(_id || id),
      });
      if (selectedVariant?.color) params.set("color", selectedVariant.color);
      if (selectedVariant?.size) params.set("size", selectedVariant.size);
      router.push(`/checkout?${params.toString()}`);
    }, [id, isOutOfStock, product, router, selectedVariant, _id]);

    const sellerCompany = typeof product?.company === "object" ? product.company : null;
    const sellerCompanyId =
      sellerCompany?._id ||
      (typeof product?.company === "string" ? product.company : undefined);
    const sellerName = sellerCompany?.name || product?.seller?.name || brand || "Local Seller";
    const canVisitShop = Boolean(sellerCompanyId || sellerCompany?.name);

    const handleVisitSellerShop = useCallback(() => {
      if (!canVisitShop) return;
      const slug = encodeURIComponent(
        String(sellerCompany?.slug || sellerName)
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "-")
      );
      if (sellerCompanyId) {
        router.push(`/shop?id=${sellerCompanyId}&slug=${slug}`);
        return;
      }
      router.push(`/shop-details?title=${slug}`);
    }, [canVisitShop, router, sellerCompany?.slug, sellerCompanyId, sellerName]);
    const rawOffers = product?.offers;
    const offers = useMemo(() => {
      return Array.isArray(rawOffers) && rawOffers.length > 0
        ? rawOffers
        : DEFAULT_OFFERS;
    }, [rawOffers]);

    return (
      <Box w="full">
        {/* Stock & Seller Info Row */}
        <Flex
          justify="space-between"
          align="center"
          mb={4}
          pb={2.5}
          borderBottom="1px solid"
          borderColor={dividerColor}
        >
          <HStack spacing={2} fontSize="xs">
            <Text
              fontWeight="700"
              color={!isOutOfStock ? "green.600" : "red.500"}
            >
              {!isOutOfStock ? "● In Stock" : "● Out of Stock"}
            </Text>
            <Text color={mutedText}>|</Text>
            <Text color={mutedText}>
              Sold by{" "}
              {canVisitShop ? (
                <Text
                  as="button"
                  type="button"
                  onClick={handleVisitSellerShop}
                  color={sellerColor}
                  fontWeight="600"
                  cursor="pointer"
                  _hover={{ textDecoration: "underline" }}
                >
                  {sellerName}
                </Text>
              ) : (
                <Text as="span" color={sellerColor} fontWeight="600">
                  {sellerName}
                </Text>
              )}
            </Text>
          </HStack>
        </Flex>

        {/* Action Buttons: Add to Cart & Buy Now (or Notify Me when Out of Stock) */}
        <VStack spacing={3} align="stretch">
          {isOutOfStock ? (
            <Button
              leftIcon={isAlertSubscribed ? <FiBellOff size={15} /> : <FiBell size={15} />}
              onClick={handleToggleStockAlert}
              isLoading={isAlertLoading}
              loadingText={isAlertSubscribed ? "Removing..." : "Setting alert..."}
              size="md"
              h="46px"
              w="full"
              rounded="xl"
              fontWeight="800"
              fontSize="xs"
              variant={isAlertSubscribed ? "outline" : "solid"}
              colorScheme={isAlertSubscribed ? "green" : undefined}
              bg={isAlertSubscribed ? "rgba(34, 197, 94, 0.08)" : undefined}
              bgGradient={isAlertSubscribed ? undefined : "linear(to-r, #5B21B6, #7C3AED)"}
              color={isAlertSubscribed ? "green.600" : "white"}
              boxShadow={isAlertSubscribed ? undefined : "0 6px 16px rgba(91, 33, 182, 0.25)"}
              _hover={{ opacity: 0.92 }}
            >
              {isAlertSubscribed
                ? "Alert Set — Tap to Cancel"
                : "Notify Me When Available"}
            </Button>
          ) : (
            <Flex gap={2.5} direction={{ base: "row", sm: "row" }}>
              <Button
                leftIcon={<FiShoppingCart size={15} />}
                variant="outline"
                borderColor="#FF3269"
                color="#FF3269"
                bg="rgba(255, 50, 105, 0.06)"
                _hover={{
                  bg: "#FF3269",
                  color: "white",
                  borderColor: "#FF3269",
                }}
                size="md"
                flex={1}
                h="46px"
                onClick={handleAddToCart}
                isLoading={isAdding || cartStore.loading}
                loadingText="Adding..."
                rounded="xl"
                fontWeight="800"
                fontSize="xs"
                borderWidth="1.5px"
              >
                Add to Cart
              </Button>

              <Button
                leftIcon={<FiCreditCard size={15} />}
                bgGradient="linear(to-r, #5B21B6, #7C3AED)"
                color="white"
                _hover={{
                  opacity: 0.92,
                }}
                size="md"
                flex={1}
                h="46px"
                onClick={handleBuyNow}
                rounded="xl"
                fontWeight="800"
                fontSize="xs"
                boxShadow="0 6px 16px rgba(91, 33, 182, 0.25)"
              >
                Buy Now
              </Button>
            </Flex>
          )}

          {/* Wishlist Action Button */}
          <Flex justify="center" align="center" pt={1}>
            <HStack
              spacing={2}
              cursor="pointer"
              color="gray.600"
              _dark={{ color: "gray.300" }}
              _hover={{ color: "blue.600" }}
              transition="color 0.15s ease"
            >
              <ProductLikeButton product={product} />
              <Text fontSize="xs" fontWeight="600">
                Save to Wishlist
              </Text>
            </HStack>
          </Flex>
        </VStack>

        {/* Dynamic Coupons & Bank Offers */}
        {offers.length > 0 && (
          <Box mt={4}>
            <CouponOffers offers={offers} />
          </Box>
        )}
      </Box>
    );
  })
);

ProductBuyBox.displayName = "ProductBuyBox";

export default ProductBuyBox;

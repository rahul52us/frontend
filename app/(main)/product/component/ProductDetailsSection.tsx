"use client";

import {
  Box,
  Divider,
  Flex,
  Heading,
  HStack,
  Icon,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { observer } from "mobx-react-lite";
import React, { memo, useMemo } from "react";
import { FiCheckCircle } from "react-icons/fi";
import ProductColorSelector from "../../individual-product/component/ProductColorSelector/ProductColorSelector";
import ProductPrice from "../../individual-product/component/ProductPrice/ProductPrice";
import ProductRating from "../../individual-product/component/ProductRating/ProductRating";
import ProductSizeSelector from "../../individual-product/component/ProductSizeSelector/ProductSizeSelector";
import ReturnExchange from "../../individual-product/component/ReturnExchange/ReturnExchange";
import { getOptionGroups, hasPriceRange } from "../../../utils/productSkus";
import ProductOptionSelector from "./ProductOptionSelector";

interface Product {
  name?: string;
  title?: string;
  category?: any;
  price?: number | string;
  sellingPrice?: number | string;
  originalPrice?: number | string;
  mrp?: number | string;
  compareAtPrice?: number | string;
  rating?: number;
  reviews?: number;
  numReviews?: number;
  description?: string;
  brand?: string;
  productDetails?: Record<string, any>;
  information?: Record<string, any>;
  stock?: number;
  sku?: string;
  weight?: string;
  image?: string;
  images?: string[];
  _id?: string;
}

const DEFAULT_SERVICES = [
  { label: "7 Days Replacement", icon: "return" },
  { label: "Cash on Delivery Available", icon: "cod" },
];

const ProductDetailsSection = memo(
  observer(
    ({
      product,
      selectedOptions,
      onSelectOption,
      missingOptions,
    }: {
      product: Product;
      selectedOptions: Record<string, string>;
      onSelectOption: (name: string, value: string) => void;
      missingOptions?: string[];
    }) => {
      const {
      name,
      title,
      category,
      price,
      sellingPrice,
      originalPrice,
      mrp: rawMrp,
      compareAtPrice,
      rating = 0,
      reviews,
      numReviews,
      brand,
      productDetails,
      stock,
      sku,
      weight,
    } = product || {};

    // Hoisted Theme Tokens
    const dividerColor = useColorModeValue("gray.100", "gray.700");
    const brandColor = useColorModeValue("blue.600", "blue.400");
    const titleColor = useColorModeValue("gray.900", "white");
    const mutedText = useColorModeValue("gray.500", "gray.400");

    const productName = name || title || "Product Title";
    const basePrice = Number(price ?? sellingPrice ?? 0);
    const rawDiscountPrice = Number((product as any)?.discountPrice ?? 0);
    const hasValidDiscountPrice = rawDiscountPrice > 0 && rawDiscountPrice < basePrice;
    const currentPrice = hasValidDiscountPrice ? rawDiscountPrice : basePrice;
    const explicitMrp = Number(originalPrice ?? rawMrp ?? compareAtPrice ?? 0);
    const mrp = hasValidDiscountPrice
      ? Math.max(basePrice, explicitMrp)
      : explicitMrp > currentPrice
        ? explicitMrp
        : currentPrice;
    const discount =
      mrp > currentPrice
        ? Math.round(((mrp - currentPrice) / mrp) * 100)
        : 0;

    const totalReviewsCount = Number(reviews ?? numReviews ?? 0);

    // Category resolution
    const categoryName = useMemo(() => {
      return typeof category === "object"
        ? category?.name
        : category || "General";
    }, [category]);

    const hasOptions = getOptionGroups(product).length > 0;
    const isPriceFrom = hasPriceRange(product) && !(product as any)?.variant;

    // Older products only describe their own colour and size
    const colors = useMemo(() => {
      return productDetails?.color ? [productDetails.color] : [];
    }, [productDetails?.color]);

    const sizes = useMemo(() => {
      if (productDetails?.size) return [productDetails.size];
      if (productDetails?.ssd) return [productDetails.ssd];
      return [];
    }, [productDetails?.size, productDetails?.ssd]);

    const inStock = stock === undefined || stock > 0;
    const isLowStock = typeof stock === "number" && stock > 0 && stock <= 5;

    return (
      <VStack
        spacing={3.5}
        align="stretch"
      >
        {/* Brand & Title Header */}
        <Box>
          <HStack spacing={2} mb={1}>
            <Text
              fontSize="10px"
              fontWeight="800"
              color={brandColor}
              textTransform="uppercase"
              letterSpacing="wider"
            >
              {brand || categoryName}
            </Text>
            {sku && (
              <Text fontSize="10px" color={mutedText}>
                • SKU: {sku}
              </Text>
            )}
          </HStack>

          <Heading
            as="h1"
            fontSize={{ base: "lg", sm: "xl", md: "2xl" }}
            fontWeight="800"
            color={titleColor}
            lineHeight="1.25"
            mb={2}
            letterSpacing="-0.01em"
          >
            {productName}
          </Heading>

          {/* Rating & Stock Status Row */}
          <Flex align="center" justify="space-between" wrap="wrap" gap={2} mb={3}>
            <ProductRating
              rating={Number((product as any)?.ratings?.average ?? rating ?? 0)}
              reviews={Number((product as any)?.ratings?.count ?? totalReviewsCount ?? 0)}
            />

            <HStack spacing={1.5}>
              {inStock ? (
                <>
                  <Icon
                    as={FiCheckCircle}
                    color={isLowStock ? "orange.500" : "green.500"}
                    boxSize={3.5}
                  />
                  <Text
                    fontSize="xs"
                    color={isLowStock ? "orange.600" : "green.600"}
                    fontWeight="700"
                  >
                    {isLowStock ? `Only ${stock} left in stock!` : "In Stock"}
                  </Text>
                </>
              ) : (
                <Text fontSize="xs" color="red.500" fontWeight="700">
                  Out of Stock
                </Text>
              )}
            </HStack>
          </Flex>

          <Divider borderColor={dividerColor} />
        </Box>

        {/* Price Display */}
        <Box>
          {isPriceFrom && (
            <Text fontSize="xs" color={mutedText} fontWeight="600">
              Price depends on the option you choose
            </Text>
          )}
          <ProductPrice
            price={currentPrice}
            discount={discount}
            mrp={mrp}
          />
        </Box>

        {/* Variant Selectors (Color & Size) */}
        {hasOptions && (
          <ProductOptionSelector
            product={product}
            selected={selectedOptions}
            onSelect={onSelectOption}
            missing={missingOptions}
          />
        )}
        {!hasOptions && (colors.length > 0 || sizes.length > 0) && (
          <Box pt={1}>
            {colors.length > 0 && (
              <Box mb={3}>
                <ProductColorSelector
                  colors={colors}
                  selectedColor={selectedOptions.color}
                  onSelect={(value: string) => onSelectOption("color", value)}
                />
              </Box>
            )}
            {sizes.length > 0 && (
              <ProductSizeSelector
                sizes={sizes}
                selectedSize={selectedOptions.size}
                onSelect={(value: string) => onSelectOption("size", value)}
              />
            )}
          </Box>
        )}

        {/* Quick Specs / Weight Highlight if available */}
        {weight && (
          <HStack spacing={1.5} fontSize="xs" color={mutedText}>
            <Text fontWeight="500">Weight: {weight}</Text>
          </HStack>
        )}

        <Divider borderColor={dividerColor} />

        {/* Return & Exchange Guarantee */}
        <ReturnExchange services={DEFAULT_SERVICES} />
      </VStack>
    );
  })
);

ProductDetailsSection.displayName = "ProductDetailsSection";

export default ProductDetailsSection;

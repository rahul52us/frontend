"use client";

import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBell,
  FiBellOff,
  FiCheck,
  FiChevronRight,
  FiPackage,
  FiShare2,
  FiShoppingBag,
  FiShoppingCart,
  FiZap,
} from "react-icons/fi";
import LoadError from "../../../component/common/LoadError/LoadError";
import ProductImageViewer from "../../../component/common/ProductImagesViewer/ProductImagesViewer";
import { useCartToast } from "../../../hooks/useCartToast";
import { useStockAlert } from "../../../hooks/useStockAlert";
import stores from "../../../store/stores";
import { shareContent } from "../../../utils/shareUtils";
import { findSku, getOptionGroups, hasSkus, withVariant } from "../../../utils/productSkus";
import ProductCard from "../../products/components/ProductCard/ProductCard";
import ProductAboutSection from "./ProductAboutSection";
import ProductReviewsSection from "./ProductReviewsSection";
import ProductBuyBox from "./ProductBuyBox";
import ProductDetailsSection from "./ProductDetailsSection";

const MotionBox = motion(Box);

// ─── Native-Feel Skeleton Loader ─────────────────────────────────────────
const ProductPageSkeleton = memo(() => {
  const pageBg = useColorModeValue("#F8FAFC", "gray.950");
  const cardBg = useColorModeValue("white", "gray.900");
  const borderColor = useColorModeValue("gray.100", "gray.800");

  return (
    <Box bg={pageBg} minH="100vh" py={{ base: 3, md: 6 }}>
      <Container maxW="8xl" px={{ base: 3, md: 8 }}>
        <Skeleton h="20px" w="180px" mb={4} rounded="md" />
        <Grid
          templateColumns={{ base: "1fr", lg: "1.1fr 1fr" }}
          gap={{ base: 4, lg: 8 }}
        >
          <Box
            bg={cardBg}
            p={{ base: 3, md: 5 }}
            rounded="2xl"
            border="1px solid"
            borderColor={borderColor}
          >
            <Skeleton h={{ base: "300px", sm: "380px", md: "440px" }} rounded="xl" mb={3} />
            <HStack spacing={2.5}>
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} boxSize={{ base: "56px", md: "70px" }} rounded="lg" />
              ))}
            </HStack>
          </Box>

          <VStack
            align="stretch"
            spacing={4}
            bg={cardBg}
            p={{ base: 4, md: 6 }}
            rounded="2xl"
            border="1px solid"
            borderColor={borderColor}
          >
            <Skeleton h="18px" w="110px" rounded="full" />
            <Skeleton h="28px" w="90%" rounded="md" />
            <Skeleton h="20px" w="60%" rounded="md" />
            <Skeleton h="40px" w="160px" rounded="lg" mt={2} />
            <Skeleton h="90px" w="full" rounded="xl" />
            <Skeleton h="120px" w="full" rounded="xl" />
          </VStack>
        </Grid>
      </Container>
    </Box>
  );
});
ProductPageSkeleton.displayName = "ProductPageSkeleton";

const formatINR = (val: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);

const DetailedProductPage = memo(
  observer(({ productId }: { productId: string }) => {
    const router = useRouter();
    const toast = useToast();
    const { showAddToCartToast } = useCartToast();
    const { shopStore, cartStore } = stores;

    const [loading, setLoading] = useState(true);
    const [product, setProduct] = useState<any>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [retryCount, setRetryCount] = useState(0);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [showMissing, setShowMissing] = useState(false);
    const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
    const [isAddingCart, setIsAddingCart] = useState(false);
    const [addedSuccess, setAddedSuccess] = useState(false);
    const [isBuyingNow, setIsBuyingNow] = useState(false);

    // Hoisted Theme Tokens
    const pageBg = useColorModeValue("#F8FAFC", "gray.950");
    const cardBg = useColorModeValue("white", "gray.900");
    const stickyBarBg = useColorModeValue(
      "rgba(255, 255, 255, 0.96)",
      "rgba(17, 24, 39, 0.96)"
    );
    const textColor = useColorModeValue("gray.900", "white");
    const mutedText = useColorModeValue("gray.500", "gray.400");
    const borderColor = useColorModeValue("gray.100", "gray.800");

    useEffect(() => {
      let isMounted = true;

      const fetchProduct = async () => {
        try {
          setLoading(true);
          setLoadFailed(false);
          setRelatedProducts([]);
          const res = await shopStore.getProductById(productId);
          if (!isMounted) return;

          const loadedProduct = res?.data ? res.data : res;

          if (loadedProduct && (loadedProduct._id || loadedProduct.name || loadedProduct.title)) {
            setProduct(loadedProduct);
            setShowMissing(false);
            // Nothing to choose when only one value exists
            setSelectedOptions(
              hasSkus(loadedProduct)
                ? Object.fromEntries(
                    getOptionGroups(loadedProduct)
                      .filter((group) => group.values.length === 1)
                      .map((group) => [group.name, group.values[0]])
                  )
                : {}
            );

            // Fetch related products
            if (loadedProduct.category) {
              const subCategories = loadedProduct.subCategories;
              const subCategory =
                Array.isArray(subCategories) && subCategories.length > 0
                  ? subCategories[0]._id || subCategories[0]
                  : undefined;

              try {
                const relatedRes = await shopStore.searchGlobalProducts({
                  category: loadedProduct.category?._id || loadedProduct.category,
                  subCategory,
                  excludeId: loadedProduct._id,
                  limit: 6,
                });
                if (isMounted && relatedRes?.data?.products) {
                  setRelatedProducts(relatedRes.data.products);
                }
              } catch (relErr) {
                console.warn("Could not load related products:", relErr);
              }
            }
          } else {
            setProduct(null);
          }
        } catch (error: any) {
          if (isMounted) {
            toast({
              title: "Unable to load product",
              description: error?.message || "Please try again in a moment.",
              status: "error",
              duration: 3000,
              isClosable: true,
            });
            setProduct(null);
            // No reply, server busy or down: the product may well exist
            setLoadFailed(typeof error === "string" || /too many|server error/i.test(String(error?.message || "")));
          }
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      };

      if (productId) {
        fetchProduct();
      }

      return () => {
        isMounted = false;
      };
    }, [productId, retryCount, shopStore, toast]);

    // Price, stock and photo of the chosen size/colour
    const activeProduct = useMemo(() => withVariant(product, selectedOptions), [product, selectedOptions]);
    const missingOptions = useMemo(
      () => (hasSkus(product) ? getOptionGroups(product).map((group) => group.name).filter((name) => !selectedOptions[name]) : []),
      [product, selectedOptions]
    );
    const selectedSku = findSku(product, selectedOptions);
    // Every option is picked, but the shop does not sell this combination
    const isUnavailableCombination = hasSkus(product) && missingOptions.length === 0 && !selectedSku;

    const handleSelectOption = useCallback((name: string, value: string) => {
      setSelectedOptions((current) => {
        const { [name]: previous, ...rest } = current;
        return previous === value ? rest : { ...rest, [name]: value };
      });
    }, []);

    /** Asks for the size/colour when it is still open. Returns true when the buyer can go on. */
    const ensureOptionsChosen = useCallback(() => {
      if (missingOptions.length === 0 && !isUnavailableCombination) return true;
      setShowMissing(true);
      toast({
        title: isUnavailableCombination
          ? "This combination is not available. Please choose another."
          : `Please choose a ${missingOptions.join(" and ").toLowerCase()}`,
        position: "top",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
      document.getElementById("product-options")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }, [isUnavailableCombination, missingOptions, toast]);

    // Safely resolve product images
    const images = useMemo(() => {
      if (!activeProduct) return [];
      if (Array.isArray(activeProduct.images) && activeProduct.images.length > 0) {
        return activeProduct.images;
      }
      return activeProduct.image ? [activeProduct.image] : [];
    }, [activeProduct]);

    const categoryName = useMemo(() => {
      if (!product) return "Products";
      return typeof product.category === "object"
        ? product.category?.name
        : product.category || "Products";
    }, [product]);

    const productTitle = product?.name || product?.title || "Product";
    const {
      isOutOfStock,
      isAlertSubscribed,
      isAlertLoading,
      handleToggleStockAlert,
    } = useStockAlert(activeProduct, selectedSku?.key);
    const basePrice = Number(activeProduct?.price ?? activeProduct?.sellingPrice ?? 0);
    const rawDiscountPrice = Number(activeProduct?.discountPrice ?? 0);
    const hasValidDiscountPrice = rawDiscountPrice > 0 && rawDiscountPrice < basePrice;
    const finalPrice = hasValidDiscountPrice ? rawDiscountPrice : basePrice;
    const originalPrice = hasValidDiscountPrice
      ? Math.max(basePrice, Number(product?.originalPrice ?? product?.mrp ?? 0))
      : Number(product?.originalPrice ?? product?.mrp ?? 0);
    const hasDiscount = originalPrice > finalPrice && finalPrice > 0;
    const discountPercent = hasDiscount
      ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100)
      : 0;

    const handleMobileAddToCart = useCallback(async () => {
      if (isAddingCart || !product || !ensureOptionsChosen()) return;
      try {
        setIsAddingCart(true);
        await cartStore.addToCart(activeProduct);
        showAddToCartToast(activeProduct);
        setAddedSuccess(true);
        setTimeout(() => setAddedSuccess(false), 1400);
      } catch (err: any) {
        toast({
          title: err?.response?.data?.message || err?.message || "Could not add to cart",
          status: "error",
          duration: 2500,
        });
      } finally {
        setIsAddingCart(false);
      }
    }, [activeProduct, cartStore, ensureOptionsChosen, isAddingCart, product, showAddToCartToast, toast]);

    const handleMobileBuyNow = useCallback(async () => {
      if (isBuyingNow || !product || !ensureOptionsChosen()) return;
      try {
        setIsBuyingNow(true);
        const params = new URLSearchParams({
          buyNow: "true",
          productId: String(product._id || product.id || ""),
        });
        if (activeProduct?.variant) params.set("variant", JSON.stringify(activeProduct.variant));
        router.push(`/checkout?${params.toString()}`);
      } finally {
        setIsBuyingNow(false);
      }
    }, [activeProduct, ensureOptionsChosen, isBuyingNow, product, router]);

    const handleShare = useCallback(async () => {
      const pid = product?.productId || product?._id || product?.id;
      const firstImg = Array.isArray(product?.images) ? product.images[0] : product?.image;
      const imageUrl = typeof firstImg === "string" ? firstImg : firstImg?.url;
      await shareContent({
        title: productTitle,
        text: `Check out ${productTitle} on Business Sahayata!`,
        path: pid ? `/product?productId=${pid}` : undefined,
        imageUrl,
        onCopied: () =>
          toast({
            title: "Link copied!",
            description: "Product link copied to your clipboard.",
            status: "success",
            duration: 2000,
          }),
      });
    }, [product?.productId, product?._id, product?.id, product?.images, product?.image, productTitle, toast]);

    useEffect(() => {
      const pid = product?._id || product?.id;
      if (!pid) return;
      const catId =
        typeof product?.category === "string"
          ? product.category
          : product?.category?._id;
      shopStore.trackActivity({
        action: "view",
        productId: String(pid),
        ...(catId ? { categoryId: String(catId) } : {}),
      });
    }, [product?._id, product?.id]);

    const handleBack = useCallback(() => {
      router.back();
    }, [router]);

    const handleGoToCategories = useCallback(() => {
      router.push("/categories");
    }, [router]);

    const handleGoToProducts = useCallback(() => {
      router.push("/products");
    }, [router]);

    if (loading) {
      return <ProductPageSkeleton />;
    }

    if (!product && loadFailed) {
      return (
        <Box bg={pageBg} minH="75vh" py={16} px={4} maxW="lg" mx="auto">
          <LoadError onRetry={() => setRetryCount((count) => count + 1)} />
        </Box>
      );
    }

    if (!product) {
      return (
        <Box bg={pageBg} minH="75vh" py={16} px={4}>
          <VStack
            bg={cardBg}
            p={8}
            rounded="2xl"
            border="1px solid"
            borderColor={borderColor}
            spacing={4}
            textAlign="center"
            boxShadow="xs"
            maxW="md"
            mx="auto"
          >
            <Flex
              w="52px"
              h="52px"
              rounded="full"
              bg="var(--color-primary-soft)"
              color="var(--color-primary)"
              align="center"
              justify="center"
            >
              <Icon as={FiPackage} boxSize={6} />
            </Flex>
            <Heading size="md" color={textColor}>
              Product Not Found
            </Heading>
            <Text fontSize="xs" color={mutedText}>
              This item may be out of stock or no longer available from the seller.
            </Text>
            <Button
              size="sm"
              h="38px"
              px={6}
              rounded="full"
              colorScheme="brand"
              onClick={handleGoToProducts}
            >
              Browse Available Products
            </Button>
          </VStack>
        </Box>
      );
    }

    return (
      <Box
        bg={pageBg}
        minH="100vh"
        pt={{ base: 3, md: 5 }}
        pb={{
          base: "70px",
          lg: 12,
        }}
        px={{ base: 3, sm: 5, md: 8 }}
      >
        {/* 1. Top Navigation Bar */}
        <Flex
          justify="space-between"
          align="center"
          mb={{ base: 2.5, md: 4 }}
          gap={2}
        >
          {/* Mobile Back Button + Category Crumb */}
          <HStack spacing={1.5} minW={0} flex="1">
            <Button
              size="xs"
              h="30px"
              px={2.5}
              rounded="full"
              bg={cardBg}
              color={textColor}
              border="1px solid"
              borderColor={borderColor}
              leftIcon={<FiArrowLeft size={13} />}
              onClick={handleBack}
              fontWeight="600"
              flexShrink={0}
            >
              Back
            </Button>

            <HStack
              spacing={1}
              fontSize="xs"
              color={mutedText}
              minW={0}
              overflow="hidden"
            >
              <Icon as={FiChevronRight} boxSize={3} flexShrink={0} />
              <Text
                as="button"
                onClick={handleGoToCategories}
                _hover={{ color: "blue.600", textDecoration: "underline" }}
                fontWeight="500"
                noOfLines={1}
                flexShrink={0}
              >
                {categoryName}
              </Text>
              <Icon
                as={FiChevronRight}
                boxSize={3}
                flexShrink={0}
                display={{ base: "none", sm: "inline" }}
              />
              <Text
                display={{ base: "none", sm: "block" }}
                maxW={{ sm: "240px", md: "380px", lg: "480px" }}
                color={textColor}
                fontWeight="600"
                noOfLines={1}
              >
                {productTitle && productTitle.length > 42
                  ? `${productTitle.slice(0, 42)}...`
                  : productTitle}
              </Text>
            </HStack>
          </HStack>

          {/* Share Button */}
          <Button
            aria-label="Share product"
            leftIcon={<FiShare2 size={13} />}
            size="xs"
            h="30px"
            px={3}
            rounded="full"
            bg={cardBg}
            color={textColor}
            border="1px solid"
            borderColor={borderColor}
            fontWeight="600"
            flexShrink={0}
            _hover={{ color: "blue.600", borderColor: "blue.200" }}
            onClick={handleShare}
          >
            Share
          </Button>
        </Flex>

        {/* 2. Main Product Grid */}
        <Grid
          templateColumns={{ base: "1fr", lg: "1.12fr 1fr" }}
          gap={{ base: 3.5, lg: 7 }}
          alignItems="start"
        >
          {/* LEFT COLUMN: Image Gallery */}
          <Box
            position={{ lg: "sticky" }}
            top={{ lg: "96px" }}
            bg={cardBg}
            borderRadius="2xl"
            border="1px solid"
            borderColor={borderColor}
            p={{ base: 2.5, sm: 3.5, md: 4 }}
            boxShadow="2xs"
          >
            <ProductImageViewer key={selectedSku?.image || "default"} images={images} />
          </Box>

          {/* RIGHT COLUMN: Product Details & Buy Box */}
          <VStack align="stretch" spacing={{ base: 3.5, md: 4 }}>
            <Box
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              p={{ base: 3.5, sm: 4, md: 6 }}
              boxShadow="2xs"
            >
              <ProductDetailsSection
                product={isUnavailableCombination ? { ...activeProduct, stock: 0 } : activeProduct}
                selectedOptions={selectedOptions}
                onSelectOption={handleSelectOption}
                missingOptions={showMissing ? missingOptions : undefined}
              />
            </Box>

            <Box
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              p={{ base: 3.5, sm: 4, md: 5 }}
              boxShadow="2xs"
            >
              <ProductBuyBox
                product={activeProduct}
                skuKey={selectedSku?.key}
                onBeforeBuy={ensureOptionsChosen}
              />
            </Box>
          </VStack>
        </Grid>

        {/* 3. Full-Width About / Specifications Section */}
        <Box
          mt={{ base: 4, md: 7 }}
          bg={cardBg}
          borderRadius="2xl"
          border="1px solid"
          borderColor={borderColor}
          p={{ base: 3.5, sm: 5, md: 6 }}
          boxShadow="2xs"
        >
          <ProductAboutSection product={product} />
        </Box>

        {/* 3.5 Verified Customer Reviews Section */}
        <Box
          mt={{ base: 4, md: 6 }}
          bg={cardBg}
          borderRadius="2xl"
          border="1px solid"
          borderColor={borderColor}
          p={{ base: 3.5, sm: 5, md: 6 }}
          boxShadow="2xs"
        >
          <ProductReviewsSection product={product} />
        </Box>

        {/* 4. Related Products Section */}
        {relatedProducts.length > 0 && (
          <Box mt={{ base: 6, md: 10 }}>
            <Flex justify="space-between" align="flex-end" mb={{ base: 3.5, md: 5 }}>
              <Box>
                <HStack spacing={1.5} mb={0.5}>
                  <Icon as={FiShoppingBag} color="var(--color-primary)" boxSize={3.5} />
                  <Text
                    fontSize="11px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="var(--color-primary)"
                  >
                    Similar Items
                  </Text>
                </HStack>
                <Heading
                  as="h2"
                  fontSize={{ base: "lg", sm: "xl", md: "2xl" }}
                  fontWeight="800"
                  color={textColor}
                  letterSpacing="tight"
                >
                  You Might Also Like
                </Heading>
              </Box>

              <Button
                size="xs"
                h="30px"
                px={3}
                rounded="full"
                variant="ghost"
                colorScheme="brand"
                rightIcon={<FiArrowRight />}
                onClick={handleGoToProducts}
              >
                View More
              </Button>
            </Flex>

            <SimpleGrid
              columns={{ base: 2, sm: 2, md: 3, lg: 4, xl: 5 }}
              spacing={{ base: 2.5, sm: 3.5, md: 5 }}
            >
              {relatedProducts.map((related, index) => (
                <MotionBox
                  key={related._id || index}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.04 * index }}
                >
                  <ProductCard product={related} />
                </MotionBox>
              ))}
            </SimpleGrid>
          </Box>
        )}

        {/* 5. Native App-Style Mobile Sticky Action Dock */}
        <Box
          display={{ base: "block", lg: "none" }}
          position="fixed"
          bottom={0}
          left={0}
          right={0}
          zIndex={1010}
          bg={stickyBarBg}
          backdropFilter="blur(16px)"
          borderTop="1px solid"
          borderColor={borderColor}
          px={3.5}
          pt={2.5}
          pb="calc(10px + env(safe-area-inset-bottom, 0px))"
          boxShadow="0 -8px 25px rgba(15, 23, 42, 0.08)"
        >
          <Flex align="center" justify="space-between" gap={3} maxW="500px" mx="auto">
            {/* Live Price Summary on Left */}
            <Box minW="76px" flexShrink={0}>
              <HStack spacing={1.5} align="baseline">
                <Text
                  fontSize="lg"
                  fontWeight="800"
                  color={textColor}
                  lineHeight="1.1"
                >
                  {formatINR(finalPrice)}
                </Text>
                {discountPercent > 0 && (
                  <Badge
                    colorScheme="green"
                    variant="subtle"
                    fontSize="9px"
                    px={1.5}
                    rounded="sm"
                  >
                    {discountPercent}% off
                  </Badge>
                )}
              </HStack>
              {hasDiscount ? (
                <Text
                  fontSize="10px"
                  color={mutedText}
                  textDecoration="line-through"
                  fontWeight="500"
                >
                  MRP {formatINR(originalPrice)}
                </Text>
              ) : (
                <Text fontSize="10px" color="green.600" fontWeight="600">
                  Inclusive of all taxes
                </Text>
              )}
            </Box>

            {/* Action Buttons on Right */}
            <HStack spacing={1.5} flex="1" minW={0} justify="flex-end">
              {isOutOfStock ? (
                <Button
                  flex="1"
                  minW={0}
                  h="40px"
                  px={3}
                  rounded="xl"
                  fontWeight="800"
                  fontSize="11px"
                  iconSpacing={1.5}
                  leftIcon={isAlertSubscribed ? <FiBellOff size={13} /> : <FiBell size={13} />}
                  isLoading={isAlertLoading}
                  onClick={handleToggleStockAlert}
                  variant={isAlertSubscribed ? "outline" : "solid"}
                  colorScheme={isAlertSubscribed ? "green" : undefined}
                  bg={isAlertSubscribed ? "rgba(34, 197, 94, 0.08)" : undefined}
                  bgGradient={isAlertSubscribed ? undefined : "linear(to-r, #5B21B6, #7C3AED)"}
                  color={isAlertSubscribed ? "green.600" : "white"}
                  boxShadow={isAlertSubscribed ? undefined : "0 6px 16px -4px rgba(91, 33, 182, 0.35)"}
                  _hover={{ opacity: 0.92 }}
                  _active={{ transform: "scale(0.97)" }}
                >
                  <Text as="span" noOfLines={1}>
                    {isAlertSubscribed ? "Alert Set (Cancel)" : "Notify Me"}
                  </Text>
                </Button>
              ) : (
                <>
                  <Button
                    flex="1"
                    minW={0}
                    h="40px"
                    px={2.5}
                    rounded="xl"
                    variant="outline"
                    bg={addedSuccess ? "rgba(22, 163, 74, 0.12)" : "rgba(255, 50, 105, 0.08)"}
                    border="1.5px solid"
                    borderColor={addedSuccess ? "#16A34A" : "#FF3269"}
                    color={addedSuccess ? "#15803D" : "#FF3269"}
                    fontWeight="800"
                    fontSize="11px"
                    iconSpacing={1}
                    leftIcon={
                      addedSuccess ? <FiCheck size={13} /> : <FiShoppingCart size={13} />
                    }
                    isLoading={isAddingCart}
                    onClick={handleMobileAddToCart}
                    _hover={{
                      bg: addedSuccess ? "#16A34A" : "#FF3269",
                      color: "white",
                    }}
                    _active={{ transform: "scale(0.97)" }}
                  >
                    <Text as="span" noOfLines={1}>
                      {addedSuccess ? "Added" : "Add to Cart"}
                    </Text>
                  </Button>

                  <Button
                    flex="1"
                    minW={0}
                    h="40px"
                    px={2.5}
                    rounded="xl"
                    bgGradient="linear(to-r, #5B21B6, #7C3AED)"
                    color="white"
                    fontWeight="800"
                    fontSize="11px"
                    iconSpacing={1}
                    leftIcon={<FiZap size={13} />}
                    isLoading={isBuyingNow}
                    onClick={handleMobileBuyNow}
                    boxShadow="0 6px 16px -4px rgba(91, 33, 182, 0.35)"
                    _hover={{ opacity: 0.92 }}
                    _active={{ transform: "scale(0.97)" }}
                  >
                    <Text as="span" noOfLines={1}>
                      Buy Now
                    </Text>
                  </Button>
                </>
              )}
            </HStack>
          </Flex>
        </Box>
      </Box>
    );
  })
);

DetailedProductPage.displayName = "DetailedProductPage";

export default DetailedProductPage;

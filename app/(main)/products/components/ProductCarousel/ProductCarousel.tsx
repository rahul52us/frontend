'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { FaHeart, FaRegHeart, FaStar } from 'react-icons/fa';
import { FiAward, FiShoppingBag } from 'react-icons/fi';
import SectionHeader from '../../../../component/common/SectionHeader/SectionHeader';
import { useCartToast } from '../../../../hooks/useCartToast';
import { useHorizontalScroll } from '../../../../hooks/useHorizontalScroll';
import { shopStore } from '../../../../store/shopStore/shopStore';
import stores from '../../../../store/stores';
import { getProductPath, needsVariantChoice } from "../../../../utils/productSkus";

const INR_FORMATTER = new Intl.NumberFormat('en-IN');

// ─── Types ──────────────────────────────────────────────────────────────
interface Product {
  id: number | string;
  productId?: string;
  _id?: string;
  name: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  image: string;
  category: string;
  badge?: string;
  isNew?: boolean;
  raw?: any;
}

// ─── Helper: Map API product to UI Product interface ────────────────────
const mapApiProductToProduct = (apiProduct: any, index: number): Product => {
  const basePrice = parseFloat(apiProduct.price ?? apiProduct.sellingPrice) || 0;
  const discPrice = parseFloat(apiProduct.discountPrice) || 0;
  const hasValidDiscountPrice =
    discPrice > 0 && basePrice > 0 && discPrice < basePrice;
  const effectivePrice = hasValidDiscountPrice ? discPrice : basePrice;
  const explicitOriginal = parseFloat(apiProduct.originalPrice ?? apiProduct.mrp) || 0;
  const effectiveOriginal = hasValidDiscountPrice
    ? basePrice
    : explicitOriginal > effectivePrice
      ? explicitOriginal
      : effectivePrice;

  const imageUrl =
    typeof apiProduct.image === 'string'
      ? apiProduct.image
      : apiProduct.image?.url ||
        (typeof apiProduct.images?.[0] === 'string'
          ? apiProduct.images[0]
          : apiProduct.images?.[0]?.url) ||
        '';

  const rawCategory =
    typeof apiProduct.category === 'string'
      ? apiProduct.category
      : apiProduct.category?.name || apiProduct.categoryName || '';
  const isObjectId = /^[a-f\d]{24}$/i.test(String(rawCategory || '').trim());
  const categoryName =
    rawCategory && !isObjectId
      ? String(rawCategory).trim()
      : apiProduct.categoryName || 'Local Pick';

  const isRecent =
    Boolean(apiProduct.isNew) ||
    (Boolean(apiProduct.createdAt) &&
      Date.now() - new Date(apiProduct.createdAt).getTime() <
        7 * 24 * 60 * 60 * 1000);

  const resolvedId = apiProduct.productId || apiProduct._id || apiProduct.id || index;

  return {
    id: resolvedId,
    productId: apiProduct.productId,
    _id: apiProduct._id,
    raw: apiProduct,
    name: apiProduct.name || apiProduct.title || 'Featured Product',
    price: effectivePrice,
    originalPrice: effectiveOriginal,
    rating: Number(apiProduct.ratings?.average ?? apiProduct.rating ?? 0),
    reviews: Number(apiProduct.ratings?.count ?? apiProduct.reviews ?? apiProduct.numReviews ?? 0),
    image: imageUrl,
    category: categoryName,
    badge:
      apiProduct.badge || (apiProduct.isBestSeller ? 'Bestseller' : undefined),
    isNew: isRecent,
  };
};

// ─── Compact Skeleton Loader ────────────────────────────────────────────
const ProductCarouselSkeleton = memo(() => {
  const cardBg = useColorModeValue('white', '#0F172A');
  const borderColor = useColorModeValue('gray.200', 'rgba(148, 163, 184, 0.16)');

  return (
    <Box w="full" py={{ base: 4, md: 6 }}>
      <Flex justify="space-between" align="flex-end" mb={{ base: 3, md: 3.5 }}>
        <Box>
          <Skeleton h="12px" w="110px" mb={1.5} rounded="md" />
          <Skeleton h="22px" w="190px" mb={1} rounded="md" />
          <Skeleton h="12px" w="260px" display={{ base: 'none', sm: 'block' }} rounded="md" />
        </Box>
        <HStack spacing={2}>
          <Skeleton h="30px" w="80px" rounded="full" />
          <Skeleton h="34px" w="34px" rounded="full" display={{ base: 'none', md: 'block' }} />
          <Skeleton h="34px" w="34px" rounded="full" display={{ base: 'none', md: 'block' }} />
        </HStack>
      </Flex>

      <Flex gap={{ base: 2.5, sm: 3.5, md: 4 }} overflow="hidden">
        {[...Array(7)].map((_, i) => (
          <Box
            key={i}
            w={{ base: '150px', sm: '170px', md: '195px' }}
            bg={cardBg}
            rounded="xl"
            p={2.5}
            border="1px solid"
            borderColor={borderColor}
            flexShrink={0}
          >
            <Skeleton
              h={{ base: '130px', sm: '148px', md: '172px' }}
              w="full"
              rounded="lg"
              mb={3}
            />
            <Skeleton h="10px" w="45%" mb={2} rounded="sm" />
            <Skeleton h="14px" w="88%" mb={2.5} rounded="sm" />
            <Flex justify="space-between" align="center" pt={1}>
              <Skeleton h="16px" w="55%" rounded="md" />
              <Skeleton h="24px" w="24px" rounded="lg" />
            </Flex>
          </Box>
        ))}
      </Flex>
    </Box>
  );
});
ProductCarouselSkeleton.displayName = 'ProductCarouselSkeleton';

// ─── Mobile-First Product Card Component ────────────────────────────────
interface ProductCardProps {
  product: Product;
  onSelect: (_product: Product) => void;
  onAddToCart: (_product: Product) => void;
  cardBg: string;
  borderColor: string;
  titleColor: string;
  hoverColor: string;
  addBtnBg: string;
  addBtnColor: string;
}

const ProductCardItem = memo(
  ({
    product,
    onSelect,
    onAddToCart,
    cardBg,
    borderColor,
    titleColor,
    hoverColor,
    addBtnBg,
    addBtnColor,
  }: ProductCardProps) => {
    const targetProdId = String(product._id || product.id || '');
    const isInWishlist = Boolean(
      stores.auth.wishlist?.some((w: any) => String(w?._id || w) === targetProdId)
    );
    const [localLiked, setLocalLiked] = useState(isInWishlist);
    useEffect(() => {
      setLocalLiked(isInWishlist);
    }, [isInWishlist]);
    const isLiked = localLiked;
    const [imgError, setImgError] = useState(false);
    const isOutOfStock = Number(product.raw?.stock ?? 1) <= 0;

    const hasValidImage = Boolean(product.image) && !imgError;

    const discount =
      product.originalPrice > product.price
        ? Math.round(
            ((product.originalPrice - product.price) / product.originalPrice) *
              100
          )
        : 0;

    const rawBrand = String(product.raw?.brand || '').trim();
    const cleanBrand = rawBrand && rawBrand.toLowerCase() !== 'brand' ? rawBrand : '';
    const isCatObjectId = /^[a-f\d]{24}$/i.test(String(product.category || '').trim());
    const eyebrow = cleanBrand || (!isCatObjectId ? product.category : '') || 'Featured';

    const handleCardClick = useCallback(() => {
      onSelect(product);
    }, [onSelect, product]);

    const handleLikeClick = useCallback(
      async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!stores.auth.token) {
          setLocalLiked((prev) => !prev);
          return;
        }
        const nextLiked = !localLiked;
        setLocalLiked(nextLiked);
        try {
          await stores.auth.toggleLikeProduct(targetProdId);
        } catch {
          setLocalLiked(!nextLiked);
        }
      },
      [localLiked, targetProdId]
    );

    const handleCartClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onAddToCart(product);
      },
      [onAddToCart, product]
    );

    return (
      <Box
        w={{ base: '164px', sm: '196px', md: '228px' }}
        flexShrink={0}
        bg={cardBg}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
        overflow="hidden"
        display="flex"
        flexDirection="column"
        cursor="pointer"
        role="group"
        position="relative"
        onClick={handleCardClick}
        transition="transform 0.18s ease, box-shadow 0.18s ease"
        _hover={{
          transform: 'translateY(-3px)',
          boxShadow: '0 10px 24px -8px rgba(15, 23, 42, 0.14)',
        }}
      >
        {/* Compact Image Box */}
        <Box
          position="relative"
          w="full"
          h={{ base: '175px', sm: '195px', md: '215px' }}
          bg="white"
          p={2}
          overflow="hidden"
        >
          {hasValidImage ? (
            <Image
              src={product.image}
              alt={product.name}
              w="full"
              h="full"
              objectFit="contain"
              loading="lazy"
              decoding="async"
              transition="transform 0.35s ease"
              _groupHover={{ transform: 'scale(1.05)' }}
              onError={() => setImgError(true)}
            />
          ) : (
            <Flex
              w="full"
              h="full"
              align="center"
              justify="center"
              borderRadius="md"
              bgGradient="linear(to-br, purple.50, pink.50)"
              color="#7C3AED"
            >
              <Icon as={FiShoppingBag} boxSize={7} />
            </Flex>
          )}

          {/* Top-Left Badges (Discount / New / Bestseller) */}
          <HStack position="absolute" top={2} left={2} spacing={1} zIndex={2}>
            {discount > 0 && (
              <Badge
                bg="red.500"
                color="white"
                borderRadius="md"
                px={1.5}
                py={0.5}
                fontSize="10px"
                fontWeight="700"
              >
                {discount}% OFF
              </Badge>
            )}
            {product.badge ? (
              <Badge
                bg="amber.400"
                color="gray.900"
                borderRadius="md"
                px={1.5}
                py={0.5}
                fontSize="9px"
                fontWeight="700"
                display={{ base: 'none', sm: 'inline-block' }}
              >
                {product.badge}
              </Badge>
            ) : product.isNew ? (
              <Badge
                bg="green.500"
                color="white"
                borderRadius="md"
                px={1.5}
                py={0.5}
                fontSize="9px"
                fontWeight="700"
              >
                NEW
              </Badge>
            ) : null}
          </HStack>

          {/* Top-Right Wishlist Button */}
          <IconButton
            aria-label="Add to wishlist"
            icon={
              isLiked ? (
                <FaHeart size={13} color="#EF4444" />
              ) : (
                <FaRegHeart size={13} color="#4B5563" />
              )
            }
            size="xs"
            w="28px"
            h="28px"
            minW="28px"
            borderRadius="full"
            bg="whiteAlpha.900"
            backdropFilter="blur(4px)"
            boxShadow="xs"
            position="absolute"
            top={2}
            right={2}
            zIndex={2}
            _hover={{ bg: 'white', transform: 'scale(1.08)' }}
            onClick={handleLikeClick}
          />

          {/* Bottom-Left Compact Rating Pill */}
          <HStack
            position="absolute"
            bottom={2}
            left={2}
            bg="whiteAlpha.900"
            backdropFilter="blur(6px)"
            px={2}
            py={0.5}
            rounded="full"
            spacing={1}
            boxShadow="2xs"
            zIndex={2}
          >
            <Icon as={FaStar} color="amber.400" boxSize={2.5} />
            <Text fontSize="10px" fontWeight="700" color="gray.800">
              {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
            </Text>
            {product.reviews > 0 && (
              <Text fontSize="9px" color="gray.500" fontWeight="500">
                ({product.reviews})
              </Text>
            )}
          </HStack>
        </Box>

        {/* Card Details (Myntra 3-line compact typography) */}
        <Flex
          direction="column"
          px={{ base: 2.5, md: 3 }}
          py={{ base: 2.5, md: 3 }}
          flex="1"
          justify="space-between"
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontWeight="800"
              color="gray.500"
              _dark={{ color: 'gray.400' }}
              textTransform="uppercase"
              letterSpacing="0.06em"
              noOfLines={1}
              lineHeight="1.2"
            >
              {eyebrow}
            </Text>
            <Text
              fontSize={{ base: 'xs', md: 'sm' }}
              fontWeight="700"
              color={titleColor}
              noOfLines={1}
              lineHeight="1.3"
              mt={0.5}
              _groupHover={{ color: hoverColor }}
              transition="color 0.15s ease"
            >
              {product.name}
            </Text>
          </Box>

          {/* Bottom Price + MRP + % OFF + Quick Add */}
          <Flex
            align="center"
            justify="space-between"
            mt={2}
            gap={1.5}
          >
            <HStack spacing={1.5} align="baseline" minW={0} flex={1} wrap="nowrap" overflow="hidden">
              <Text
                fontSize={{ base: 'xs', md: 'sm' }}
                fontWeight="800"
                color={titleColor}
                lineHeight="1.1"
                whiteSpace="nowrap"
              >
                ₹{INR_FORMATTER.format(Math.round(product.price))}
              </Text>
              {product.originalPrice > product.price && (
                <Text
                  fontSize="10.5px"
                  color="gray.400"
                  textDecoration="line-through"
                  fontWeight="400"
                  whiteSpace="nowrap"
                >
                  ₹{INR_FORMATTER.format(Math.round(product.originalPrice))}
                </Text>
              )}
            </HStack>

            <Button
              size="xs"
              aria-label="add to cart"
              isDisabled={isOutOfStock}
              h={{ base: '28px', md: '30px' }}
              px={{ base: 3, md: 3.5 }}
              rounded="lg"
              border="1.5px solid"
              borderColor={isOutOfStock ? 'gray.300' : '#FF3269'}
              bg={isOutOfStock ? 'gray.100' : addBtnBg}
              color={isOutOfStock ? 'gray.500' : addBtnColor}
              fontWeight="800"
              fontSize="11px"
              letterSpacing="0.03em"
              _hover={isOutOfStock ? undefined : { bg: '#FF3269', color: 'white', borderColor: '#FF3269' }}
              _active={{ transform: 'scale(0.95)' }}
              flexShrink={0}
              onClick={handleCartClick}
            >
              {isOutOfStock ? 'OUT' : 'ADD'}
            </Button>
          </Flex>
        </Flex>
      </Box>
    );
  }
);
ProductCardItem.displayName = 'ProductCardItem';

// ─── Main Carousel Component ────────────────────────────────────────────
const ProductCarousel = observer(() => {
  const router = useRouter();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll(440, products.length);

  // Hoisted theme tokens
  const sectionBg = 'transparent';
  const cardBg = useColorModeValue('white', '#0F172A');
  const cardBorderColor = useColorModeValue('gray.200', 'rgba(148, 163, 184, 0.16)');
  const cardTitleColor = useColorModeValue('gray.800', 'gray.100');
  const hoverColor = useColorModeValue('brand.600', 'brand.300');
  const addBtnBg = useColorModeValue('white', 'rgba(255, 50, 105, 0.14)');
  const addBtnColor = useColorModeValue('#FF3269', '#FB7185');

  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const recommended = await shopStore.getRecommendedProducts(12, "top_rated");
        const response =
          Array.isArray(recommended) && recommended.length > 0
            ? recommended
            : await shopStore.getAllShopProducts();
        if (!isMounted) return;
        const productsArray = Array.isArray(response)
          ? response
          : response?.products || response?.data || [];
        const mapped = productsArray.slice(0, 12).map(mapApiProductToProduct);
        setProducts(mapped);
      } catch {
        if (!isMounted) return;
        setProducts([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const { cartStore } = stores;
  const { showAddToCartToast } = useCartToast();

  const handleSelectProduct = useCallback(
    (product: Product) => {
      const targetId = product.productId || product._id || product.id;
      router.push(`/product?productId=${targetId}`);
    },
    [router]
  );

  const handleAddToCart = useCallback(
    async (product: Product) => {
      try {
        const productToAdd = product.raw || product;
        if (needsVariantChoice(productToAdd)) {
          router.push(getProductPath(productToAdd));
          return;
        }
        await cartStore.addToCart(productToAdd);
        showAddToCartToast(productToAdd);
      } catch (err: any) {
        toast({
          title: 'Could not add to cart',
          description: err?.response?.data?.message || err?.message || 'Please try again.',
          status: 'error',
          duration: 2500,
          isClosable: true,
          position: 'bottom-right',
        });
      }
    },
    [cartStore, router, showAddToCartToast, toast]
  );

  const handleViewAllProducts = useCallback(() => {
    router.push('/products');
  }, [router]);

  const handleScrollLeft = useCallback(() => scroll('left'), [scroll]);
  const handleScrollRight = useCallback(() => scroll('right'), [scroll]);

  const scrollControls = useMemo(
    () => ({
      canScrollLeft,
      canScrollRight,
      onScrollLeft: handleScrollLeft,
      onScrollRight: handleScrollRight,
      leftAriaLabel: 'Previous products',
      rightAriaLabel: 'Next products',
    }),
    [canScrollLeft, canScrollRight, handleScrollLeft, handleScrollRight]
  );

  if (isLoading) {
    return <ProductCarouselSkeleton />;
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <Box
      as="section"
      bg={sectionBg}
      py={{ base: 4, md: 6 }}
    >
      {/* Compact Section Header */}
      <SectionHeader
        eyebrow="Customer Favorites"
        eyebrowIcon={FiAward}
        title="Top Rated Products"
        subtitle="Most loved items from verified neighborhood stores near you"
        onViewAll={handleViewAllProducts}
        scrollControls={scrollControls}
      />

      {/* Horizontal Touch-Friendly Product Rail */}
      <Flex
        ref={scrollRef}
        gap={{ base: 2.5, sm: 3, md: 4 }}
        overflowX="auto"
        py={1}
        px={0}
        sx={{
          scrollSnapType: 'x mandatory',
          '& > *': { scrollSnapAlign: 'start' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {products.map((product) => (
          <ProductCardItem
            key={product.id}
            product={product}
            onSelect={handleSelectProduct}
            onAddToCart={handleAddToCart}
            cardBg={cardBg}
            borderColor={cardBorderColor}
            titleColor={cardTitleColor}
            hoverColor={hoverColor}
            addBtnBg={addBtnBg}
            addBtnColor={addBtnColor}
          />
        ))}

        {/* Product Cards */}
      </Flex>
    </Box>
  );
});

export default ProductCarousel;

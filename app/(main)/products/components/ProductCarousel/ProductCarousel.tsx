'use client';

import {
  Badge,
  Box,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState, memo } from 'react';
import { FaCartPlus, FaHeart, FaRegHeart, FaStar } from 'react-icons/fa';
import { FiAward } from 'react-icons/fi';
import SectionHeader from '../../../../component/common/SectionHeader/SectionHeader';
import { useCartToast } from '../../../../hooks/useCartToast';
import { useHorizontalScroll } from '../../../../hooks/useHorizontalScroll';
import { shopStore } from '../../../../store/shopStore/shopStore';
import stores from '../../../../store/stores';

const MotionBox = motion(Box);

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
  const rawPrice = parseFloat(apiProduct.price ?? apiProduct.sellingPrice) || 0;
  const rawOriginal =
    parseFloat(apiProduct.originalPrice ?? apiProduct.mrp) ||
    Math.round(rawPrice * 1.25);

  const imageUrl =
    typeof apiProduct.image === 'string'
      ? apiProduct.image
      : apiProduct.image?.url ||
        (typeof apiProduct.images?.[0] === 'string'
          ? apiProduct.images[0]
          : apiProduct.images?.[0]?.url) ||
        `https://picsum.photos/seed/prod-${apiProduct._id || index}/400/400`;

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
    price: rawPrice,
    originalPrice: rawOriginal > rawPrice ? rawOriginal : Math.round(rawPrice * 1.2),
    rating: Number(apiProduct.rating) || 4.6,
    reviews: Number(apiProduct.reviews ?? apiProduct.numReviews) || 48 + (index * 17) % 150,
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
    <Box w="full" py={{ base: 5, md: 6 }}>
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
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  cardBg: string;
  borderColor: string;
  titleColor: string;
  hoverColor: string;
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
  }: ProductCardProps) => {
    const [isLiked, setIsLiked] = useState(false);

    const discount =
      product.originalPrice > product.price
        ? Math.round(
            ((product.originalPrice - product.price) / product.originalPrice) *
              100
          )
        : 0;

    const handleCardClick = useCallback(() => {
      onSelect(product);
    }, [onSelect, product]);

    const handleLikeClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setIsLiked((prev) => !prev);
    }, []);

    const handleCartClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onAddToCart(product);
      },
      [onAddToCart, product]
    );

    return (
      <MotionBox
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
        whileHover={{ y: -3 }}
        transition={{ duration: 0.18 }}
        _hover={{
          boxShadow: '0 10px 24px -8px rgba(15, 23, 42, 0.14)',
        }}
      >
        {/* Compact Image Box */}
        <Box
          position="relative"
          w="full"
          h={{ base: '175px', sm: '195px', md: '215px' }}
          bg="gray.50"
          overflow="hidden"
        >
          <Image
            src={product.image}
            alt={product.name}
            w="full"
            h="full"
            objectFit="cover"
            loading="lazy"
            decoding="async"
            transition="transform 0.35s ease"
            _groupHover={{ transform: 'scale(1.06)' }}
          />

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
              {product.rating.toFixed(1)}
            </Text>
            <Text fontSize="9px" color="gray.500" fontWeight="500">
              ({product.reviews})
            </Text>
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
            {(() => {
              const rawBrand = String(product.raw?.brand || '').trim();
              const cleanBrand = rawBrand && rawBrand.toLowerCase() !== 'brand' ? rawBrand : '';
              const isCatObjectId = /^[a-f\d]{24}$/i.test(String(product.category || '').trim());
              const eyebrow = cleanBrand || (!isCatObjectId ? product.category : '') || 'Featured';
              return (
                <>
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
                </>
              );
            })()}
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
                ₹{Math.round(product.price).toLocaleString('en-IN')}
              </Text>
              {product.originalPrice > product.price && (
                <>
                  <Text
                    fontSize="10.5px"
                    color="gray.400"
                    textDecoration="line-through"
                    fontWeight="400"
                    whiteSpace="nowrap"
                  >
                    ₹{Math.round(product.originalPrice).toLocaleString('en-IN')}
                  </Text>
                  <Text
                    fontSize="11px"
                    color="#FF905A"
                    fontWeight="700"
                  >
                    ({discount}% OFF)
                  </Text>
                </>
              )}
            </HStack>

            <IconButton
              size="xs"
              aria-label="add to cart"
              h={{ base: '28px', md: '32px' }}
              px={{ base: 2.5, md: 3 }}
              rounded="lg"
              colorScheme="brand"
              variant="subtle"
              bg="var(--color-surface-hover)"
              color="var(--color-primary)"
              fontWeight="700"
              fontSize="xs"
              icon={<FaCartPlus size={12} />}
              _hover={{ bg: 'brand.600', color: 'white' }}
              _active={{ transform: 'scale(0.95)' }}
              flexShrink={0}
              onClick={handleCartClick}
            />
          </Flex>
        </Flex>
      </MotionBox>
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
  const borderColor = useColorModeValue('gray.200', 'rgba(148, 163, 184, 0.14)');
  const cardBorderColor = useColorModeValue('gray.200', 'rgba(148, 163, 184, 0.16)');
  const titleColor = useColorModeValue('gray.900', 'white');
  const cardTitleColor = useColorModeValue('gray.800', 'gray.100');
  const hoverColor = useColorModeValue('brand.600', 'brand.300');
  const subTextColor = useColorModeValue('gray.500', 'gray.400');

  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const response = await shopStore.getAllShopProducts();
        if (!isMounted) return;
        const productsArray = Array.isArray(response)
          ? response
          : response?.products || response?.data || [];
        const mapped = productsArray.slice(0, 12).map(mapApiProductToProduct);
        setProducts(mapped);
      } catch (error) {
        if (!isMounted) return;
        console.error('Failed to load products', error);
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
    [cartStore, showAddToCartToast, toast]
  );

  const handleViewAllProducts = useCallback(() => {
    router.push('/products');
  }, [router]);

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
      py={{ base: 5, md: 6 }}
    >
      {/* Compact Section Header */}
      <SectionHeader
        eyebrow="Customer Favorites"
        eyebrowIcon={FiAward}
        title="Top Rated Products"
        subtitle="Most loved items from verified neighborhood stores near you"
        onViewAll={handleViewAllProducts}
        scrollControls={{
          canScrollLeft,
          canScrollRight,
          onScrollLeft: () => scroll('left'),
          onScrollRight: () => scroll('right'),
          leftAriaLabel: 'Previous products',
          rightAriaLabel: 'Next products',
        }}
      />

      {/* Horizontal Touch-Friendly Product Rail */}
      <Flex
        ref={scrollRef}
        gap={{ base: 3, sm: 3.5, md: 4 }}
        overflowX="auto"
        py={1}
        px={0.5}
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
          />
        ))}

        {/* Product Cards */}
      </Flex>
    </Box>
  );
});

export default memo(ProductCarousel);

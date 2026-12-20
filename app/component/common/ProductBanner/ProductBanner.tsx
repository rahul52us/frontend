'use client';

import {
  Badge,
  Box,
  Button,
  Collapse,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  RangeSlider,
  RangeSliderFilledTrack,
  RangeSliderThumb,
  RangeSliderTrack,
  Select,
  SimpleGrid,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
  VStack,
  Wrap,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import React, { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';
import {
  FiShoppingBag,
  FiSliders,
  FiZap,
} from 'react-icons/fi';
import ProductCard from '../../../(main)/products/components/ProductCard/ProductCard';
import { shopStore } from '../../../store/shopStore/shopStore';
import stores from '../../../store/stores';
import { AiFillCloseCircle } from 'react-icons/ai';

const INR_FORMATTER = new Intl.NumberFormat('en-IN');

const getEffectiveItemPrice = (item: any) => {
  const basePrice = Number(item?.price ?? item?.sellingPrice ?? 0);
  const discountPrice = Number(item?.discountPrice ?? 0);
  if (Number.isFinite(discountPrice) && discountPrice > 0 && discountPrice < basePrice) {
    return discountPrice;
  }
  return Number.isFinite(basePrice) ? basePrice : 0;
};

const ProductBanner = observer(() => {
  const toast = useToast();

  // Hoisted Theme Tokens
  const sectionBg = 'transparent';
  const titleColor = "var(--color-text)";
  const mutedText = "var(--color-text-muted)";
  const cardBg = "var(--color-surface)";
  const borderColor = "var(--color-border)";
  const selectedChipBg = useColorModeValue('#5B21B6', '#A78BFA');
  const selectedChipColor = useColorModeValue('white', '#0B1120');

  // Dynamic Data State
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States (separate live slider state from committed backend filter to prevent fetch loops)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [appliedPriceFilter, setAppliedPriceFilter] = useState<[number, number] | null>(null);
  const [minProductPrice, setMinProductPrice] = useState(0);
  const [maxProductPrice, setMaxProductPrice] = useState(10000);
  const [sortBy, setSortBy] = useState('popularity');
  const [showFilters, setShowFilters] = useState(false);
  const priceBoundsInitializedRef = useRef(false);
  const hasFetchedInitiallyRef = useRef(false);
  const fetchIdRef = useRef(0);

  const authToken = stores.auth?.token;

  const isPriceFiltered = Boolean(
    appliedPriceFilter &&
      (appliedPriceFilter[0] > minProductPrice || appliedPriceFilter[1] < maxProductPrice)
  );

  // Fetch Products dynamically from Backend on sort or committed price filter changes
  const fetchProducts = useCallback(async () => {
    const currentFetchId = ++fetchIdRef.current;
    setLoading(true);
    try {
      let productList: any[] = [];
      const usePersonalizedDeals = sortBy === 'popularity' && !appliedPriceFilter;

      if (usePersonalizedDeals) {
        const isLoggedIn = Boolean(authToken);
        const followedDeals = isLoggedIn
          ? await shopStore.getFollowedShopDeals(18, true)
          : [];
        if (currentFetchId !== fetchIdRef.current) return;

        const merged: any[] = [];
        const seenIds = new Set<string>();
        for (const item of Array.isArray(followedDeals) ? followedDeals : []) {
          const id = String(item?._id || "");
          if (id && !seenIds.has(id)) {
            seenIds.add(id);
            merged.push(item);
          }
        }

        // If followed-shop deals are fewer than 10, fill remaining slots (up to 18) with recommended deals
        if (merged.length < 10) {
          const recommended = await shopStore.getRecommendedProducts(18, "deals");
          if (currentFetchId !== fetchIdRef.current) return;
          for (const item of Array.isArray(recommended) ? recommended : []) {
            if (merged.length >= 18) break;
            const id = String(item?._id || "");
            if (id && !seenIds.has(id)) {
              seenIds.add(id);
              merged.push(item);
            }
          }
        }

        if (merged.length > 0) {
          productList = merged;
        }
      }

      if (productList.length < 10 && usePersonalizedDeals) {
        const fallbackResp = await shopStore.getAllProducts({ page: 1, limit: 18 });
        if (currentFetchId !== fetchIdRef.current) return;
        const fallbackList = Array.isArray(fallbackResp?.data?.products)
          ? fallbackResp.data.products
          : Array.isArray(fallbackResp?.data)
            ? fallbackResp.data
            : [];
        const seenIds = new Set(productList.map((p: any) => String(p?._id || "")));
        for (const item of fallbackList) {
          if (productList.length >= 18) break;
          const id = String(item?._id || "");
          if (id && !seenIds.has(id)) {
            seenIds.add(id);
            productList.push(item);
          }
        }
      }

      if (productList.length === 0) {
        const payload: any = {
          page: 1,
          limit: 18,
          ...(sortBy !== 'popularity' && { sortBy }),
          ...(appliedPriceFilter && {
            filters: {
              price: { min: appliedPriceFilter[0], max: appliedPriceFilter[1] },
            },
          }),
        };

        const response = await shopStore.getAllProducts(payload);
        if (currentFetchId !== fetchIdRef.current) return;

        if (response?.status === 'success') {
          if (Array.isArray(response.data)) productList = response.data;
          else if (response.data?.products) productList = response.data.products;
        } else if (Array.isArray(response?.data?.products)) {
          productList = response.data.products;
        } else if (Array.isArray(response?.data)) {
          productList = response.data;
        } else if (Array.isArray(response)) {
          productList = response;
        }
      }

      if (!Array.isArray(productList)) productList = [];

      if (!priceBoundsInitializedRef.current && productList.length > 0) {
        const prices = productList
          .map(getEffectiveItemPrice)
          .filter((val) => Number.isFinite(val) && val >= 0);

        if (prices.length > 0) {
          const min = Math.floor(Math.min(...prices));
          const max = Math.ceil(Math.max(...prices));
          const safeMax = max > min ? max : min + 1000;
          setMinProductPrice(min);
          setMaxProductPrice(safeMax);
          setPriceRange([min, safeMax]);
          priceBoundsInitializedRef.current = true;
        }
      }

      setProducts(productList);
    } catch (error: any) {
      if (currentFetchId !== fetchIdRef.current) return;
      console.error('Error fetching products:', error);
      toast({
        title: 'Unable to load products',
        description: 'Please check your connection and try again.',
        status: 'error',
        duration: 3000,
      });
      setProducts([]);
    } finally {
      if (currentFetchId === fetchIdRef.current) {
        setLoading(false);
      }
    }
  }, [sortBy, appliedPriceFilter, toast, authToken]);

  // Fetch immediately on first mount (0ms); debounce subsequent filter/sort interactions
  useEffect(() => {
    if (!hasFetchedInitiallyRef.current) {
      hasFetchedInitiallyRef.current = true;
      fetchProducts();
      return;
    }

    const timer = setTimeout(() => {
      fetchProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  // Ensure sort + price remain consistent whether backend is local (sorted) or deployed (fallback)
  const filteredProducts = useMemo(() => {
    if (!products.length) return [];

    const filtered = appliedPriceFilter
      ? products.filter((item) => {
          const itemPrice = getEffectiveItemPrice(item);
          return itemPrice >= appliedPriceFilter[0] && itemPrice <= appliedPriceFilter[1];
        })
      : [...products];

    switch (sortBy) {
      case 'price_low':
        filtered.sort((a, b) => getEffectiveItemPrice(a) - getEffectiveItemPrice(b));
        break;
      case 'price_high':
        filtered.sort((a, b) => getEffectiveItemPrice(b) - getEffectiveItemPrice(a));
        break;
      case 'rating':
        filtered.sort(
          (a, b) =>
            Number(b?.ratings?.average ?? b?.rating ?? 0) -
            Number(a?.ratings?.average ?? a?.rating ?? 0)
        );
        break;
      case 'sales':
        filtered.sort(
          (a, b) =>
            Number(b?.soldCount ?? b?.sales ?? 0) -
            Number(a?.soldCount ?? a?.sales ?? 0)
        );
        break;
      default:
        break;
    }

    const inStock: any[] = [];
    const outOfStock: any[] = [];
    filtered.forEach((item) => {
      const oos =
        item.stock === 0 ||
        item.quantity === 0 ||
        item.availability === 'out_of_stock' ||
        item.isOutOfStock;
      if (oos) outOfStock.push(item);
      else inStock.push(item);
    });
    return [...inStock, ...outOfStock];
  }, [products, appliedPriceFilter, sortBy]);

  const hasActiveFilters = isPriceFiltered || sortBy !== 'popularity';

  const clearFilters = useCallback(() => {
    setPriceRange([minProductPrice, maxProductPrice]);
    setAppliedPriceFilter(null);
    setSortBy('popularity');
  }, [minProductPrice, maxProductPrice]);

  const formatPrice = useCallback(
    (price: number) => `₹${INR_FORMATTER.format(Math.round(price))}`,
    []
  );

  return (
    <Box
      as="section"
      py={{ base: 3, md: 5 }}
      bg={sectionBg}
    >
      {/* 1. Clean 1-Row Section Header + Inline Sort & Price Filter */}
      <Flex
        direction="row"
        justify="space-between"
        align={{ base: 'center', md: 'flex-end' }}
        mb={{ base: 2.5, md: 4 }}
        gap={2}
        wrap="nowrap"
      >
        <Box minW={0} flex="1">
          <HStack spacing={2} mb={0.5} display={{ base: 'none', md: 'flex' }}>
            <Badge
              bg={selectedChipBg}
              color={selectedChipColor}
              fontSize="10px"
              fontWeight="800"
              px={2.5}
              py={0.5}
              borderRadius="full"
              display="inline-flex"
              alignItems="center"
              gap={1}
            >
              <Icon as={FiZap} boxSize={2.5} />
              FLASH DEALS
            </Badge>
            <Text fontSize="xs" fontWeight="600" color="var(--color-primary-text)">
              Up to 50% Off Local Favorites
            </Text>
          </HStack>

          <Heading
            as="h2"
            fontSize={{ base: '15px', sm: 'xl', md: '2xl' }}
            fontWeight="800"
            color={titleColor}
            letterSpacing="tight"
            lineHeight="1.2"
            noOfLines={1}
          >
            <Box as="span" display={{ base: 'none', sm: 'inline' }}>
              Explore{' '}
            </Box>
            Deals &amp; Offers
          </Heading>
        </Box>

        <HStack spacing={{ base: 1.5, md: 2 }} flexShrink={0} align="center">
          <Text fontSize="xs" fontWeight="600" color={mutedText} display={{ base: 'none', md: 'block' }} mr={1}>
            {loading
              ? 'Loading...'
              : `${filteredProducts.length} ${
                  filteredProducts.length === 1 ? 'item' : 'items'
                }`}
          </Text>

          <Box w={{ base: '104px', sm: '136px', md: '155px' }}>
            <Select
              size="sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              h={{ base: '30px', md: '34px' }}
              rounded="full"
              bg={cardBg}
              borderColor={borderColor}
              fontSize={{ base: '11px', md: 'xs' }}
              fontWeight="600"
              w="full"
            >
              <option value="popularity">Popular</option>
              <option value="price_low">Price: Low-High</option>
              <option value="price_high">Price: High-Low</option>
              <option value="rating">Top Rated</option>
              <option value="sales">Best Selling</option>
            </Select>
          </Box>

          <Button
            size="sm"
            h={{ base: '30px', md: '34px' }}
            px={{ base: 2.5, md: 3.5 }}
            rounded="full"
            bg={showFilters || isPriceFiltered ? selectedChipBg : cardBg}
            color={showFilters || isPriceFiltered ? selectedChipColor : titleColor}
            border="1px solid"
            borderColor={showFilters || isPriceFiltered ? selectedChipBg : borderColor}
            leftIcon={<Icon as={FiSliders} boxSize={3} />}
            fontSize={{ base: '11px', md: 'xs' }}
            fontWeight="700"
            flexShrink={0}
            _hover={{ borderColor: 'var(--color-primary-border)' }}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            Price
            {isPriceFiltered ? ' •' : ''}
          </Button>

          {hasActiveFilters && (
            <IconButton
              aria-label="Reset all filters"
              icon={<AiFillCloseCircle size={14} />}
              size="sm"
              h={{ base: '30px', md: '34px' }}
              w={{ base: '30px', md: '34px' }}
              rounded="xl"
              colorScheme="red"
              variant="subtle"
              onClick={clearFilters}
            />
          )}
        </HStack>
      </Flex>

      {/* Collapsible Price Range & Quick Budget Chips */}
      <Collapse in={showFilters} animateOpacity unmountOnExit>
        <Box
          bg={cardBg}
          p={{ base: 3, md: 3.5 }}
          rounded="2xl"
          border="1px solid"
          borderColor={borderColor}
          mb={{ base: 3, md: 4 }}
        >
            <Flex
              direction={{ base: 'column', md: 'row' }}
              justify="space-between"
              align={{ base: 'stretch', md: 'center' }}
              gap={4}
            >
              <Box flex="1">
                <HStack justify="space-between" mb={2}>
                  <Text fontSize="xs" fontWeight="700" color={titleColor}>
                    Price Range:{' '}
                    <Text as="span" color="var(--color-primary)">
                      {formatPrice(priceRange[0])} – {formatPrice(priceRange[1])}
                    </Text>
                  </Text>
                  {isPriceFiltered && (
                    <Button
                      size="xs"
                      variant="link"
                      color="var(--color-primary-text)"
                      onClick={() => {
                        setPriceRange([minProductPrice, maxProductPrice]);
                        setAppliedPriceFilter(null);
                      }}
                    >
                      Reset Price
                    </Button>
                  )}
                </HStack>

                {maxProductPrice > minProductPrice && (
                  <Box px={2}>
                    <RangeSlider
                      aria-label={['Minimum price', 'Maximum price']}
                      min={minProductPrice}
                      max={maxProductPrice}
                      step={Math.max(
                        10,
                        Math.round((maxProductPrice - minProductPrice) / 50)
                      )}
                      value={priceRange}
                      onChange={(val) =>
                        setPriceRange(val as [number, number])
                      }
                      onChangeEnd={(val) => {
                        const range = val as [number, number];
                        setPriceRange(range);
                        setAppliedPriceFilter(
                          range[0] > minProductPrice || range[1] < maxProductPrice ? range : null
                        );
                      }}
                      colorScheme="brand"
                    >
                      <RangeSliderTrack h="5px" rounded="full">
                        <RangeSliderFilledTrack />
                      </RangeSliderTrack>
                      <RangeSliderThumb
                        index={0}
                        boxSize={4}
                        border="2px solid"
                        borderColor="var(--color-primary)"
                      />
                      <RangeSliderThumb
                        index={1}
                        boxSize={4}
                        border="2px solid"
                        borderColor="var(--color-primary)"
                      />
                    </RangeSlider>
                  </Box>
                )}
              </Box>

              {/* Quick Budget Tap Pills */}
              <Wrap spacing={1.5} flexShrink={0}>
                {[299, 499, 999, 1999]
                  .filter((cap) => cap > minProductPrice && cap <= maxProductPrice)
                  .map((cap) => {
                    const isActive =
                      priceRange[0] === minProductPrice &&
                      priceRange[1] === cap;
                    return (
                      <Button
                        key={cap}
                        size="xs"
                        h="26px"
                        px={2.5}
                        rounded="full"
                        fontSize="11px"
                        bg={isActive ? selectedChipBg : 'transparent'}
                        color={isActive ? selectedChipColor : titleColor}
                        border="1px solid"
                        borderColor={isActive ? selectedChipBg : borderColor}
                        onClick={() => {
                          const nextRange: [number, number] = [minProductPrice, cap];
                          setPriceRange(nextRange);
                          setAppliedPriceFilter(nextRange);
                        }}
                      >
                        Under ₹{cap}
                      </Button>
                    );
                  })}
              </Wrap>
            </Flex>
          </Box>
        </Collapse>

      {/* 4. Product Grid */}
      {loading ? (
        <SimpleGrid
          columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }}
          spacing={{ base: 2.5, sm: 3, md: 4 }}
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <Box
              key={idx}
              bg={cardBg}
              rounded="2xl"
              p={2.5}
              border="1px solid"
              borderColor={borderColor}
            >
              <Skeleton
                h={{ base: '140px', sm: '165px', md: '190px' }}
                rounded="xl"
                mb={2.5}
                startColor="var(--skeleton-start)"
                endColor="var(--skeleton-end)"
              />
              <Skeleton h="10px" w="45%" mb={2} rounded="sm" startColor="var(--skeleton-start)" endColor="var(--skeleton-end)" />
              <Skeleton h="14px" w="85%" mb={1.5} rounded="sm" startColor="var(--skeleton-start)" endColor="var(--skeleton-end)" />
              <Skeleton h="14px" w="60%" mb={3} rounded="sm" startColor="var(--skeleton-start)" endColor="var(--skeleton-end)" />
              <Flex justify="space-between" align="center">
                <Skeleton h="18px" w="40%" rounded="md" startColor="var(--skeleton-start)" endColor="var(--skeleton-end)" />
                <Skeleton h="28px" w="56px" rounded="lg" startColor="var(--skeleton-start)" endColor="var(--skeleton-end)" />
              </Flex>
            </Box>
          ))}
        </SimpleGrid>
      ) : filteredProducts.length > 0 ? (
        <SimpleGrid
          columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }}
          spacing={{ base: 2.5, sm: 3, md: 4 }}
        >
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.productId || product._id || product.id || index}
              product={product}
            />
          ))}
        </SimpleGrid>
      ) : (
        /* Clean Empty State */
        <VStack
          py={12}
          px={4}
          spacing={2.5}
          bg={cardBg}
          rounded="2xl"
          border="1px dashed"
          borderColor={borderColor}
          textAlign="center"
        >
          <Flex
            w="44px"
            h="44px"
            rounded="full"
            bg="var(--color-surface-hover)"
            color="var(--color-primary)"
            align="center"
            justify="center"
          >
            <Icon as={FiShoppingBag} boxSize={5} />
          </Flex>
          <Text fontSize="md" fontWeight="700" color={titleColor}>
            No matching products found
          </Text>
          <Text fontSize="xs" color={mutedText} maxW="xs">
            Try adjusting your price slider or clearing your active search
            filters.
          </Text>
          <Button
            size="xs"
            h="32px"
            px={4}
            mt={1}
            colorScheme="brand"
            rounded="full"
            onClick={clearFilters}
          >
            Reset All Filters
          </Button>
        </VStack>
      )}
    </Box>
  );
});

export default memo(ProductBanner);

'use client';

import {
  Badge,
  Box,
  Flex,
  HStack,
  Icon,
  Image,
  Skeleton,
  Text,
  VStack,
  useColorMode,
  useColorModeValue,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState, memo } from 'react';
import {
  FiActivity,
  FiAward,
  FiBookOpen,
  FiCoffee,
  FiGift,
  FiGrid,
  FiHeart,
  FiHome,
  FiShoppingBag,
  FiSmartphone,
  FiTool,
  FiTruck,
} from 'react-icons/fi';
import { useHorizontalScroll } from '../../../hooks/useHorizontalScroll';
import categoryStore from '../../../store/categoryStore/categoryStore';
import SectionHeader from '../SectionHeader/SectionHeader';

// ─── Sub-component: Memoized Category Card ───
interface CategoryCardItemProps {
  category: {
    _id?: string;
    name: string;
    slug?: string;
    image?: { url?: string };
    productCount?: number;
  };
  onClick: (_category: any) => void;
  titleColor: string;
  boxBorderColor: string;
  imageBg: string;
  isDark: boolean;
}

const getCategoryVisual = (name: string) => {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('toy') || lower.includes('baby') || lower.includes('kid') || lower.includes('gift')) {
    return { icon: FiGift, bg: 'linear(to-br, #FEF9C3, #FFEDD5)', darkBg: 'linear(to-br, rgba(250,204,21,0.18), rgba(251,146,60,0.22))', color: '#EA580C', darkColor: '#FDBA74' };
  }
  if (lower.includes('shoe') || lower.includes('footwear')) {
    return { icon: FiAward, bg: 'linear(to-br, #FFFBEB, #FEF3C7)', darkBg: 'linear(to-br, rgba(245,158,11,0.18), rgba(234,179,8,0.22))', color: '#B45309', darkColor: '#FCD34D' };
  }
  if (lower.includes('health') || lower.includes('wellness')) {
    return { icon: FiActivity, bg: 'linear(to-br, #ECFDF5, #CCFBF1)', darkBg: 'linear(to-br, rgba(16,185,129,0.18), rgba(20,184,166,0.22))', color: '#059669', darkColor: '#6EE7B7' };
  }
  if (lower.includes('electron') || lower.includes('gadget') || lower.includes('mobile') || lower.includes('phone') || lower.includes('laptop')) {
    return { icon: FiSmartphone, bg: 'linear(to-br, #EFF6FF, #DBEAFE)', darkBg: 'linear(to-br, rgba(56,189,248,0.18), rgba(37,99,235,0.22))', color: '#2563EB', darkColor: '#7DD3FC' };
  }
  if (lower.includes('cloth') || lower.includes('fashion') || lower.includes('apparel')) {
    return { icon: FiShoppingBag, bg: 'linear(to-br, #FAF5FF, #FCE7F3)', darkBg: 'linear(to-br, rgba(192,132,252,0.18), rgba(244,114,182,0.22))', color: '#9333EA', darkColor: '#E879F9' };
  }
  if (lower.includes('grocery') || lower.includes('food') || lower.includes('gourmet') || lower.includes('veg') || lower.includes('fruit')) {
    return { icon: FiCoffee, bg: 'linear(to-br, #F0FDF4, #DCFCE7)', darkBg: 'linear(to-br, rgba(52,211,153,0.18), rgba(16,185,129,0.22))', color: '#15803D', darkColor: '#6EE7B7' };
  }
  if (lower.includes('beauty') || lower.includes('personal')) {
    return { icon: FiHeart, bg: 'linear(to-br, #FFF1F2, #FFE4E6)', darkBg: 'linear(to-br, rgba(251,113,133,0.18), rgba(244,63,94,0.22))', color: '#E11D48', darkColor: '#FDA4AF' };
  }
  if (lower.includes('home') || lower.includes('kitchen') || lower.includes('decor') || lower.includes('furniture')) {
    return { icon: FiHome, bg: 'linear(to-br, #FFF7ED, #FFEDD5)', darkBg: 'linear(to-br, rgba(251,146,60,0.18), rgba(245,158,11,0.22))', color: '#D97706', darkColor: '#FCD34D' };
  }
  if (lower.includes('auto') || lower.includes('motor') || lower.includes('bike')) {
    return { icon: FiTruck, bg: 'linear(to-br, #ECFEFF, #CCFBF1)', darkBg: 'linear(to-br, rgba(34,211,238,0.18), rgba(20,184,166,0.22))', color: '#0D9488', darkColor: '#5EEAD4' };
  }
  if (lower.includes('book') || lower.includes('office') || lower.includes('station')) {
    return { icon: FiBookOpen, bg: 'linear(to-br, #EEF2FF, #E0E7FF)', darkBg: 'linear(to-br, rgba(129,140,248,0.18), rgba(99,102,241,0.22))', color: '#4F46E5', darkColor: '#A5B4FC' };
  }
  if (lower.includes('safety') || lower.includes('industrial') || lower.includes('tool') || lower.includes('hardware')) {
    return { icon: FiTool, bg: 'linear(to-br, #F1F5F9, #E2E8F0)', darkBg: 'linear(to-br, rgba(148,163,184,0.18), rgba(100,116,139,0.22))', color: '#475569', darkColor: '#CBD5E1' };
  }
  return { icon: FiGrid, bg: 'linear(to-br, #F5F3FF, #EDE9FE)', darkBg: 'linear(to-br, rgba(167,139,250,0.18), rgba(99,102,241,0.22))', color: '#5B21B6', darkColor: '#A78BFA' };
};

const getShortCategoryLabel = (name: string) => {
  const raw = String(name || '').trim();
  const lower = raw.toLowerCase();
  if (lower.includes('electron') && lower.includes('gadget')) return 'Gadgets';
  if (lower.includes('industrial') || lower.includes('hardware')) return 'Hardware';
  if (raw.length <= 12) return raw;
  const firstSegment = raw.split(/[&,]/)[0].trim();
  return firstSegment.length <= 13 ? firstSegment : firstSegment.split(/\s+/)[0];
};

const CategoryCardItem = memo(
  ({
    category,
    onClick,
    titleColor,
    boxBorderColor,
    imageBg,
    isDark,
  }: CategoryCardItemProps) => {
    const [imgError, setImgError] = useState(false);
    const imageUrl = category.image?.url || '';
    const hasImage = Boolean(imageUrl) && !imgError;
    const productCount = category.productCount;
    const shortLabel = getShortCategoryLabel(category.name);
    const visual = hasImage ? null : getCategoryVisual(category.name);
    const fallbackBg = visual ? (isDark ? visual.darkBg : visual.bg) : undefined;
    const fallbackColor = visual ? (isDark ? visual.darkColor : visual.color) : undefined;

    return (
      <Box
        as="button"
        type="button"
        onClick={() => onClick(category)}
        title={category.name}
        w={{ base: '68px', sm: '82px', md: '94px' }}
        flexShrink={0}
        py={0.5}
        px={0}
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="flex-start"
        textAlign="center"
        position="relative"
        role="group"
        transition="transform 0.18s ease"
        _hover={{ transform: 'translateY(-2px)' }}
        _active={{ transform: 'scale(0.96)' }}
      >
        {/* Clean Minimalist Category Squircle (Blinkit / Zepto Style) */}
        <Flex
          w={{ base: '60px', sm: '68px', md: '74px' }}
          h={{ base: '60px', sm: '68px', md: '74px' }}
          mx="auto"
          rounded="2xl"
          overflow="hidden"
          bg={hasImage ? imageBg : undefined}
          bgGradient={hasImage ? undefined : fallbackBg}
          border="1px solid"
          borderColor={boxBorderColor}
          boxShadow={isDark ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.05)'}
          position="relative"
          mb={1.5}
          align="center"
          justify="center"
          transition="all 0.2s ease"
          _groupHover={{
            borderColor: 'var(--color-primary)',
            transform: 'scale(1.03)',
            boxShadow: '0 6px 14px -4px rgba(91, 33, 182, 0.22)',
          }}
        >
          {hasImage ? (
            <Image
              src={imageUrl}
              alt={category.name}
              w="full"
              h="full"
              objectFit="cover"
              loading="lazy"
              decoding="async"
              transition="transform 0.35s ease"
              _groupHover={{ transform: 'scale(1.08)' }}
              onError={() => setImgError(true)}
            />
          ) : (
            visual && <Icon as={visual.icon} boxSize={{ base: 6, md: 7 }} color={fallbackColor} />
          )}

          {typeof productCount === 'number' && productCount > 0 && (
            <Badge
              position="absolute"
              bottom={1}
              left="50%"
              transform="translateX(-50%)"
              bg="blackAlpha.800"
              color="white"
              backdropFilter="blur(4px)"
              rounded="full"
              px={1.5}
              py={0.2}
              fontSize="8px"
              fontWeight="700"
              whiteSpace="nowrap"
            >
              {productCount}+
            </Badge>
          )}
        </Flex>

        {/* Crisp Single-Line Label (Zero wrapping, zero truncation clutter) */}
        <Text
          w="full"
          fontSize={{ base: '11px', sm: '11.5px', md: '12px' }}
          fontWeight="600"
          color={titleColor}
          noOfLines={1}
          lineHeight="1.3"
          textAlign="center"
          _groupHover={{ color: 'var(--color-primary-text)' }}
          transition="color 0.15s ease"
        >
          {shortLabel}
        </Text>
      </Box>
    );
  }
);
CategoryCardItem.displayName = 'CategoryCardItem';

// ─── Main CategorySection ─────────────────────────────────────────────────────
const CategorySection = observer(() => {
  const router = useRouter();
  const { topCategories, topLoading } = categoryStore;
  const categories = topCategories;
  const loading = topLoading;
  const [hasAttemptedLoad, setHasAttemptedLoad] = useState(
    () => topCategories.length > 0
  );
  const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll(340, categories.length);

  // Hoisted theme tokens (single subscription per section instead of per category card)
  const { colorMode } = useColorMode();
  const isDark = colorMode === 'dark';
  const sectionBg = 'transparent';
  const boxBorderColor = useColorModeValue('blackAlpha.100', 'whiteAlpha.150');
  const titleColor = useColorModeValue('gray.900', 'white');
  const imageBg = useColorModeValue('white', 'gray.700');
  const skeletonStart = 'var(--skeleton-start)';
  const skeletonEnd = 'var(--skeleton-end)';

  useEffect(() => {
    let active = true;
    categoryStore.getTopCategories(20).finally(() => {
      if (active) setHasAttemptedLoad(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCategoryClick = useCallback(
    (category: { slug?: string; name?: string }) => {
      const slug = category.slug || category.name?.toLowerCase() || '';
      router.push(`/categories?slug=${encodeURIComponent(slug)}`);
    },
    [router]
  );

  const handleViewAll = useCallback(() => {
    router.push('/categories');
  }, [router]);

  const handleScrollLeft = useCallback(() => scroll('left'), [scroll]);
  const handleScrollRight = useCallback(() => scroll('right'), [scroll]);

  const scrollControls = useMemo(
    () => ({
      canScrollLeft,
      canScrollRight,
      onScrollLeft: handleScrollLeft,
      onScrollRight: handleScrollRight,
      leftAriaLabel: 'Scroll categories left',
      rightAriaLabel: 'Scroll categories right',
    }),
    [canScrollLeft, canScrollRight, handleScrollLeft, handleScrollRight]
  );

  const isLoading = (loading || !hasAttemptedLoad) && categories.length === 0;

  if (isLoading) {
    return (
      <Box bg={sectionBg} py={{ base: 2.5, md: 4 }}>
        <Flex justify="space-between" align="flex-end" mb={{ base: 3, md: 3.5 }}>
          <Box>
            <Skeleton
              h="12px"
              w="90px"
              mb={1.5}
              rounded="md"
              startColor={skeletonStart}
              endColor={skeletonEnd}
            />
            <Skeleton
              h="22px"
              w="180px"
              rounded="md"
              startColor={skeletonStart}
              endColor={skeletonEnd}
            />
          </Box>
          <HStack spacing={2}>
            <Skeleton
              h="30px"
              w="80px"
              rounded="full"
              startColor={skeletonStart}
              endColor={skeletonEnd}
            />
            <Skeleton
              h="34px"
              w="34px"
              rounded="full"
              display={{ base: 'none', md: 'block' }}
              startColor={skeletonStart}
              endColor={skeletonEnd}
            />
            <Skeleton
              h="34px"
              w="34px"
              rounded="full"
              display={{ base: 'none', md: 'block' }}
              startColor={skeletonStart}
              endColor={skeletonEnd}
            />
          </HStack>
        </Flex>

        <Flex gap={{ base: 1.5, sm: 2.5, md: 3 }} overflow="hidden" py={2}>
          {[...Array(12)].map((_, i) => (
            <VStack
              key={i}
              w={{ base: '72px', sm: '84px', md: '94px' }}
              flexShrink={0}
              spacing={1.5}
            >
              <Skeleton
                w={{ base: '58px', sm: '68px', md: '74px' }}
                h={{ base: '58px', sm: '68px', md: '74px' }}
                borderRadius="2xl"
                startColor={skeletonStart}
                endColor={skeletonEnd}
              />
              <Skeleton
                h="11px"
                w="70%"
                rounded="sm"
                startColor={skeletonStart}
                endColor={skeletonEnd}
              />
            </VStack>
          ))}
        </Flex>
      </Box>
    );
  }

  if (!categories.length) return null;

  return (
    <Box
      as="section"
      bg={sectionBg}
      pt={{ base: 2.5, md: 4 }}
      pb={{ base: 2, md: 2.5 }}
    >
      {/* Compact Section Header */}
      <SectionHeader
        eyebrow="Categories"
        eyebrowIcon={FiGrid}
        title="Shop by Category"
        subtitle="Browse products across popular neighborhood categories"
        onViewAll={handleViewAll}
        scrollControls={scrollControls}
      />

      {/* Single Horizontal Category Row (Blinkit / Zepto Style on Mobile & Desktop) */}
      <Box position="relative" mx={{ base: -3, sm: 0 }}>
        <Flex
          ref={scrollRef}
          align="flex-start"
          gap={{ base: 3, sm: 3, md: 3.5 }}
          overflowX="auto"
          py={2}
          px={{ base: 3, sm: 0.5 }}
          sx={{
            scrollSnapType: 'x proximity',
            '& > *': { scrollSnapAlign: 'start' },
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {categories.map((category: any, index: number) => (
            <CategoryCardItem
              key={category._id || category.slug || index}
              category={category}
              onClick={handleCategoryClick}
              titleColor={titleColor}
              boxBorderColor={boxBorderColor}
              imageBg={imageBg}
              isDark={isDark}
            />
          ))}
        </Flex>
      </Box>
    </Box>
  );
});

export default CategorySection;
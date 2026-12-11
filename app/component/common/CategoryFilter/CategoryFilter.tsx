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
  useColorModeValue,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState, memo } from 'react';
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

const MotionBox = motion(Box);

// ─── Sub-component: Memoized Category Card ───
interface CategoryCardItemProps {
  category: {
    _id?: string;
    name: string;
    slug?: string;
    image?: { url?: string };
    productCount?: number;
  };
  index: number;
  onClick: (category: any) => void;
  titleColor: string;
  borderColor: string;
  cardHoverBg: string;
  hoverBorderColor: string;
  imageBg: string;
}

const getCategoryVisual = (name: string) => {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('toy') || lower.includes('baby') || lower.includes('kid') || lower.includes('gift')) {
    return { icon: FiGift, bg: 'linear(to-br, yellow.50, orange.100)', darkBg: 'linear(to-br, rgba(250,204,21,0.18), rgba(251,146,60,0.22))', color: '#EA580C', darkColor: '#FDBA74' };
  }
  if (lower.includes('shoe') || lower.includes('footwear')) {
    return { icon: FiAward, bg: 'linear(to-br, amber.50, yellow.100)', darkBg: 'linear(to-br, rgba(245,158,11,0.18), rgba(234,179,8,0.22))', color: '#B45309', darkColor: '#FCD34D' };
  }
  if (lower.includes('health') || lower.includes('wellness')) {
    return { icon: FiActivity, bg: 'linear(to-br, emerald.50, teal.100)', darkBg: 'linear(to-br, rgba(16,185,129,0.18), rgba(20,184,166,0.22))', color: '#059669', darkColor: '#6EE7B7' };
  }
  if (lower.includes('electron') || lower.includes('gadget') || lower.includes('mobile') || lower.includes('phone') || lower.includes('laptop')) {
    return { icon: FiSmartphone, bg: 'linear(to-br, blue.50, sky.100)', darkBg: 'linear(to-br, rgba(56,189,248,0.18), rgba(37,99,235,0.22))', color: '#2563EB', darkColor: '#7DD3FC' };
  }
  if (lower.includes('cloth') || lower.includes('fashion') || lower.includes('apparel')) {
    return { icon: FiShoppingBag, bg: 'linear(to-br, purple.50, pink.100)', darkBg: 'linear(to-br, rgba(192,132,252,0.18), rgba(244,114,182,0.22))', color: '#9333EA', darkColor: '#E879F9' };
  }
  if (lower.includes('grocery') || lower.includes('food') || lower.includes('gourmet') || lower.includes('veg') || lower.includes('fruit')) {
    return { icon: FiCoffee, bg: 'linear(to-br, green.50, emerald.100)', darkBg: 'linear(to-br, rgba(52,211,153,0.18), rgba(16,185,129,0.22))', color: '#059669', darkColor: '#6EE7B7' };
  }
  if (lower.includes('beauty') || lower.includes('personal')) {
    return { icon: FiHeart, bg: 'linear(to-br, rose.50, red.100)', darkBg: 'linear(to-br, rgba(251,113,133,0.18), rgba(244,63,94,0.22))', color: '#E11D48', darkColor: '#FDA4AF' };
  }
  if (lower.includes('home') || lower.includes('kitchen') || lower.includes('decor') || lower.includes('furniture')) {
    return { icon: FiHome, bg: 'linear(to-br, orange.50, amber.100)', darkBg: 'linear(to-br, rgba(251,146,60,0.18), rgba(245,158,11,0.22))', color: '#D97706', darkColor: '#FCD34D' };
  }
  if (lower.includes('auto') || lower.includes('motor') || lower.includes('bike')) {
    return { icon: FiTruck, bg: 'linear(to-br, cyan.50, teal.100)', darkBg: 'linear(to-br, rgba(34,211,238,0.18), rgba(20,184,166,0.22))', color: '#0D9488', darkColor: '#5EEAD4' };
  }
  if (lower.includes('book') || lower.includes('office') || lower.includes('station')) {
    return { icon: FiBookOpen, bg: 'linear(to-br, indigo.50, blue.100)', darkBg: 'linear(to-br, rgba(129,140,248,0.18), rgba(99,102,241,0.22))', color: '#4F46E5', darkColor: '#A5B4FC' };
  }
  if (lower.includes('safety') || lower.includes('industrial') || lower.includes('tool') || lower.includes('hardware')) {
    return { icon: FiTool, bg: 'linear(to-br, slate.100, gray.200)', darkBg: 'linear(to-br, rgba(148,163,184,0.18), rgba(100,116,139,0.22))', color: '#475569', darkColor: '#CBD5E1' };
  }
  return { icon: FiGrid, bg: 'linear(to-br, purple.50, indigo.100)', darkBg: 'linear(to-br, rgba(167,139,250,0.18), rgba(99,102,241,0.22))', color: '#5B21B6', darkColor: '#A78BFA' };
};

const CategoryCardItem = memo(
  ({
    category,
    onClick,
    titleColor,
    imageBg,
  }: CategoryCardItemProps) => {
    const [imgError, setImgError] = useState(false);
    const imageUrl = category.image?.url || '';
    const hasImage = Boolean(imageUrl) && !imgError;
    const productCount = category.productCount;
    const visual = getCategoryVisual(category.name);
    const fallbackBg = useColorModeValue(visual.bg, visual.darkBg);
    const fallbackColor = useColorModeValue(visual.color, visual.darkColor);
    const boxBorderColor = useColorModeValue('gray.100', 'whiteAlpha.100');

    return (
      <MotionBox
        as="button"
        onClick={() => onClick(category)}
        w={{ base: '70px', sm: '92px', md: '112px' }}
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
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.18 }}
      >
        {/* Clean Category Squircle */}
        <Flex
          w={{ base: '52px', sm: '66px', md: '76px' }}
          h={{ base: '52px', sm: '66px', md: '76px' }}
          mx="auto"
          rounded="2xl"
          overflow="hidden"
          bg={hasImage ? imageBg : undefined}
          bgGradient={hasImage ? undefined : fallbackBg}
          border="1.5px solid"
          borderColor={boxBorderColor}
          position="relative"
          mb={1.5}
          align="center"
          justify="center"
          boxShadow="xs"
          transition="all 0.25s ease"
          _groupHover={{
            borderColor: 'var(--color-primary)',
            transform: 'scale(1.05)',
            boxShadow: '0 8px 18px -4px rgba(37, 99, 235, 0.22)',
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
              _groupHover={{ transform: 'scale(1.1)' }}
              onError={() => setImgError(true)}
            />
          ) : (
            <Icon as={visual.icon} boxSize={{ base: 6, md: 7 }} color={fallbackColor} />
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

        {/* Category Name (locked 2-line height for uniform alignment) */}
        <Box minW={0} w="full" px={0.5} h={{ base: '27px', md: '34px' }} overflow="hidden">
          <Text
            fontSize={{ base: '10px', sm: '11px', md: '12px' }}
            fontWeight="700"
            color={titleColor}
            noOfLines={2}
            lineHeight="1.25"
            textAlign="center"
            wordBreak="normal"
            overflowWrap="normal"
            _groupHover={{ color: 'var(--color-primary-text)' }}
            transition="color 0.15s ease"
          >
            {category.name}
          </Text>
        </Box>
      </MotionBox>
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
  const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll(340, categories.length);

  // Hoisted theme tokens
  const sectionBg = 'transparent';
  const cardHoverBg = useColorModeValue('white', 'gray.750');
  const borderColor = useColorModeValue('gray.200', 'rgba(148, 163, 184, 0.12)');
  const hoverBorderColor = useColorModeValue('blue.200', 'blue.500');
  const titleColor = useColorModeValue('gray.900', 'white');
  const imageBg = useColorModeValue('white', 'gray.700');
  const skeletonStart = useColorModeValue('gray.100', 'gray.800');
  const skeletonEnd = useColorModeValue('gray.200', 'gray.700');

  useEffect(() => {
    categoryStore.getTopCategories(20);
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

  const isLoading = loading && categories.length === 0;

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

        <Flex gap={{ base: 2.5, sm: 3.5, md: 4 }} overflow="hidden" py={1}>
          {[...Array(12)].map((_, i) => (
            <VStack
              key={i}
              w={{ base: '78px', sm: '92px', md: '104px' }}
              flexShrink={0}
              spacing={2}
            >
              <Skeleton
                w={{ base: '64px', sm: '76px', md: '88px' }}
                h={{ base: '64px', sm: '76px', md: '88px' }}
                borderRadius="full"
                startColor={skeletonStart}
                endColor={skeletonEnd}
              />
              <Skeleton
                h="11px"
                w="75%"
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
      py={{ base: 2.5, md: 4 }}
    >
      {/* Compact Section Header */}
      <SectionHeader
        eyebrow="Categories"
        eyebrowIcon={FiGrid}
        title="Shop by Category"
        subtitle="Browse products across popular neighborhood categories"
        onViewAll={handleViewAll}
        scrollControls={{
          canScrollLeft,
          canScrollRight,
          onScrollLeft: () => scroll('left'),
          onScrollRight: () => scroll('right'),
          leftAriaLabel: 'Scroll categories left',
          rightAriaLabel: 'Scroll categories right',
        }}
      />

      {/* Horizontal Category Rail */}
      <Box position="relative">
        <Flex
          ref={scrollRef}
          align="flex-start"
          gap={{ base: 1.5, sm: 3, md: 3.5 }}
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
          {categories.map((category: any, index: number) => (
            <CategoryCardItem
              key={category._id || index}
              category={category}
              index={index}
              onClick={handleCategoryClick}
              titleColor={titleColor}
              borderColor={borderColor}
              cardHoverBg={cardHoverBg}
              hoverBorderColor={hoverBorderColor}
              imageBg={imageBg}
            />
          ))}
        </Flex>
      </Box>
    </Box>
  );
});

export default memo(CategorySection);
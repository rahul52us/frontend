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
import React, { useCallback, useEffect, memo } from 'react';
import { FiArrowUpRight, FiGrid } from 'react-icons/fi';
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

const CategoryCardItem = memo(
  ({
    category,
    index,
    onClick,
    titleColor,
    borderColor,
    cardHoverBg,
    hoverBorderColor,
    imageBg,
  }: CategoryCardItemProps) => {
    const imageUrl =
      category.image?.url ||
      `https://picsum.photos/seed/${category._id || index}/300/300`;
    const productCount = category.productCount;

    return (
      <MotionBox
        as="button"
        onClick={() => onClick(category)}
        w={{ base: '78px', sm: '96px', md: '110px' }}
        flexShrink={0}
        p={{ base: 1.5, sm: 2 }}
        textAlign="center"
        position="relative"
        role="group"
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.18 }}
      >
        {/* Circular / Squircle Story Bubble for All Screens */}
        <Box
          w={{ base: '64px', sm: '76px', md: '84px' }}
          h={{ base: '64px', sm: '76px', md: '84px' }}
          mx="auto"
          rounded="full"
          overflow="hidden"
          bg={imageBg}
          border="2.5px solid"
          borderColor="transparent"
          position="relative"
          mb={2}
          boxShadow="sm"
          transition="all 0.25s ease"
          _groupHover={{
            borderColor: "var(--color-primary)",
            transform: "scale(1.06)",
            boxShadow: "0 8px 20px -4px rgba(37, 99, 235, 0.25)",
          }}
        >
          <Image
            src={imageUrl}
            alt={category.name}
            w="full"
            h="full"
            objectFit="cover"
            loading="lazy"
            decoding="async"
            transition="transform 0.35s ease"
            _groupHover={{ transform: 'scale(1.12)' }}
          />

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
        </Box>

        {/* Category Name */}
        <Box minW={0} w="full" px={1}>
          <Text
            fontSize={{ base: '11px', md: '12px' }}
            fontWeight="700"
            color={titleColor}
            noOfLines={2}
            lineHeight="1.25"
            textAlign="center"
            _groupHover={{ color: 'var(--color-primary)' }}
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
      <Box bg={sectionBg} py={{ base: 5, md: 6 }}>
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
      py={{ base: 5, md: 6 }}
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
          gap={{ base: 2.5, sm: 3.5, md: 4 }}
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
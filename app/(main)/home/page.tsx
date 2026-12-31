"use client";
import { Box, Skeleton, useColorModeValue, VStack } from "@chakra-ui/react";
import dynamic from "next/dynamic";
import { memo, useEffect, useRef, useState, ReactNode } from "react";
import CategoryFilter from "../../component/common/CategoryFilter/CategoryFilter";
import FlashDealsBanner from "../../component/common/FlashDealsBanner/FlashDealsBanner";
import ProductBanner from "../../component/common/ProductBanner/ProductBanner";
import HomeActivity from "../../component/mobile/HomeActivity";
import ServicesStrip from "../../component/services/ServicesStrip";
import HeroSection from "../../component/HeroSection/HeroSection";
import ProductsListSection from "../products/components/ProductCard/ProductsListSection";
import ProductCarousel from "../products/components/ProductCarousel/ProductCarousel";

// Defer below-the-fold bundles & APIs until near viewport
const LazySection = memo(
  ({
    children,
    fallback,
    rootMargin = "350px",
  }: {
    children: ReactNode;
    fallback: ReactNode;
    rootMargin?: string;
  }) => {
    const [visible, setVisible] = useState(false);
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      if (visible) return;
      const el = ref.current;
      if (!el || typeof IntersectionObserver === "undefined") {
        setVisible(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setVisible(true);
            observer.disconnect();
          }
        },
        { rootMargin }
      );

      observer.observe(el);
      return () => observer.disconnect();
    }, [visible, rootMargin]);

    return <Box ref={ref}>{visible ? children : fallback}</Box>;
  }
);
LazySection.displayName = "LazySection";

const MapComponent = dynamic(() => import("../../component/maps/MapMarker"), {
  ssr: false,
  loading: () => <Skeleton height="350px" borderRadius="24px" />,
});

const BentoGridSection = dynamic(
  () => import("../products/components/BentoGridSection/BentoGridSection"),
  {
    ssr: false,
    loading: () => <Skeleton height="400px" borderRadius="24px" />,
  }
);

const Page = memo(() => {
  const dividerColor = useColorModeValue("gray.200", "whiteAlpha.100");

  return (
    <Box
      w="full"
      px={{ base: 3, sm: 4, md: 6 }}
      pt={0}
      pb={{ base: 6, md: 10 }}
      overflowX="hidden"
    >
      <VStack spacing={0} align="stretch" w="full">
        <HomeActivity />

        {/* 1. Shop by Category (Immediate 1-Tap Discovery) */}
        <Box>
          <CategoryFilter />
          <ServicesStrip />
        </Box>

        {/* 1.5 Live Flash Deals & Countdown Banners */}
        <FlashDealsBanner />

        {/* 2. Featured Products & Deals Grid (Actual Products Above the Fold) */}
        <Box borderTop="1px solid" borderColor={dividerColor}>
          <ProductBanner />
        </Box>

        {/* 3. Hero + Trust Strip */}
        <Box borderTop="1px solid" borderColor={dividerColor}>
          <HeroSection />
        </Box>

        {/* 4. Top Rated Products Carousel (Deferred until near viewport) */}
        <Box borderTop="1px solid" borderColor={dividerColor}>
          <LazySection rootMargin="450px" fallback={<Skeleton height="320px" borderRadius="24px" my={5} />}>
            <ProductCarousel />
          </LazySection>
        </Box>

        {/* 5. Verified Local Shops Grid (Deferred until near viewport) */}
        <Box w="full" borderTop="1px solid" borderColor={dividerColor}>
          <LazySection rootMargin="450px" fallback={<Skeleton height="360px" borderRadius="24px" my={5} />}>
            <ProductsListSection />
          </LazySection>
        </Box>

        {/* 6. Local Store Discovery (Nearby Map) */}
        <Box borderTop="1px solid" borderColor={dividerColor}>
          <LazySection rootMargin="400px" fallback={<Skeleton height="350px" borderRadius="24px" my={6} />}>
            <MapComponent />
          </LazySection>
        </Box>

        {/* 7. Bento Grid Showcase */}
        <Box borderTop="1px solid" borderColor={dividerColor}>
          <LazySection rootMargin="400px" fallback={<Skeleton height="400px" borderRadius="24px" my={6} />}>
            <BentoGridSection />
          </LazySection>
        </Box>
      </VStack>
    </Box>
  );
});
Page.displayName = "HomePage";

export default Page;

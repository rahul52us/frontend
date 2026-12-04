"use client";
import { Box, Skeleton, useColorModeValue, VStack } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import dynamic from "next/dynamic";
import { Suspense, memo, useEffect, useRef, useState, ReactNode } from "react";
import CategoryFilter from "../../component/common/CategoryFilter/CategoryFilter";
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

const IndianStateFilter = dynamic(
  () => import("../../component/common/StateFilter/StateFilter"),
  {
    ssr: false,
    loading: () => <Skeleton height="280px" borderRadius="24px" />,
  }
);

const ProductBanner = dynamic(
  () => import("../../component/common/ProductBanner/ProductBanner"),
  {
    ssr: false,
    loading: () => <Skeleton height="300px" borderRadius="24px" />,
  }
);

const BentoGridSection = dynamic(
  () => import("../products/components/BentoGridSection/BentoGridSection"),
  {
    ssr: false,
    loading: () => <Skeleton height="400px" borderRadius="24px" />,
  }
);

const Page = memo(
  observer(() => {
    const dividerColor = useColorModeValue("gray.200", "whiteAlpha.100");

    return (
      <Box
        w="full"
        px={{ base: 3, sm: 5, md: 8 }}
        py={{ base: 2, md: 4 }}
        overflowX="hidden"
      >
        <VStack spacing={{ base: 2, md: 4 }} align="stretch" w="full">
          {/* 1. Hero + Trust Strip */}
          <HeroSection />

          {/* 2. Shop by Category */}
          <Box borderTop="1px solid" borderColor={dividerColor}>
            <CategoryFilter />
          </Box>

          {/* 3. Top Rated Products Carousel */}
          <Box borderTop="1px solid" borderColor={dividerColor}>
            <ProductCarousel />
          </Box>

          {/* 4. Curated Storefront Picks + CTA to /products */}
          <Box w="full" borderTop="1px solid" borderColor={dividerColor}>
            <Suspense fallback={null}>
              <ProductsListSection />
            </Suspense>
          </Box>

          {/* 5. Featured Promo Banner */}
          <Box borderTop="1px solid" borderColor={dividerColor} pt={{ base: 3, md: 5 }}>
            <LazySection fallback={<Skeleton height="300px" borderRadius="24px" />}>
              <ProductBanner />
            </LazySection>
          </Box>

          {/* 6. Local Store Discovery (Nearby Map + State Filter) */}
          <Box borderTop="1px solid" borderColor={dividerColor} pt={{ base: 3, md: 5 }}>
            <LazySection fallback={<Skeleton height="350px" borderRadius="24px" />}>
              <MapComponent />
            </LazySection>
          </Box>

          <Box borderTop="1px solid" borderColor={dividerColor} pt={{ base: 3, md: 5 }}>
            <LazySection fallback={<Skeleton height="280px" borderRadius="24px" />}>
              <IndianStateFilter />
            </LazySection>
          </Box>

          {/* 7. Bento Grid Showcase */}
          <Box borderTop="1px solid" borderColor={dividerColor} pt={{ base: 3, md: 5 }}>
            <LazySection fallback={<Skeleton height="400px" borderRadius="24px" />}>
              <BentoGridSection />
            </LazySection>
          </Box>
        </VStack>
      </Box>
    );
  })
);

export default Page;

"use client";
import { Box, Skeleton } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, memo, useEffect, useRef, useState, ReactNode } from "react";
import CategoryFilter from "../../component/common/CategoryFilter/CategoryFilter";
import HeroSection from "../../component/HeroSection/HeroSection";
import ProductsListSection from "./components/ProductCard/ProductsListSection";
import ProductCarousel from "./components/ProductCarousel/ProductCarousel";

// ── Performance Optimization: Defer below-the-fold bundles & APIs until near viewport ──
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
  loading: () => <Skeleton height="350px" borderRadius="24px" my={6} />,
});

const IndianStateFilter = dynamic(
  () => import("../../component/common/StateFilter/StateFilter"),
  {
    ssr: false,
    loading: () => <Skeleton height="280px" borderRadius="24px" my={4} />,
  }
);

const ProductBanner = dynamic(
  () => import("../../component/common/ProductBanner/ProductBanner"),
  {
    ssr: false,
    loading: () => <Skeleton height="320px" borderRadius="24px" my={4} />,
  }
);

const BentoGridSection = dynamic(
  () => import("./components/BentoGridSection/BentoGridSection"),
  {
    ssr: false,
    loading: () => <Skeleton height="400px" borderRadius="24px" my={6} />,
  }
);

// Backward-compatibility: Redirect any legacy `/products?search=...` to `/search?q=...`
const SearchRedirectWatcher = memo(() => {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.get("q") || searchParams.get("search");
    if (query) {
      router.replace(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }, [router, searchParams]);

  return null;
});
SearchRedirectWatcher.displayName = "SearchRedirectWatcher";

const Page = memo(
  observer(() => {
    return (
      <Box overflowX="hidden">
        <Suspense fallback={null}>
          <SearchRedirectWatcher />
        </Suspense>

        {/* Above the fold (Fast First Paint) */}
        <HeroSection />
        <CategoryFilter />
        <ProductCarousel />

        <Box w="full">
          <Suspense fallback={null}>
            <ProductsListSection />
          </Suspense>
        </Box>

        {/* Below the fold sections (Mounted & fetched only when user scrolls near) */}
        <LazySection fallback={<Skeleton height="350px" borderRadius="24px" my={6} />}>
          <MapComponent />
        </LazySection>

        <LazySection fallback={<Skeleton height="280px" borderRadius="24px" my={4} />}>
          <IndianStateFilter />
        </LazySection>

        <Box mb={{ base: 4, md: 6 }}>
          <LazySection fallback={<Skeleton height="320px" borderRadius="24px" my={4} />}>
            <ProductBanner />
          </LazySection>
        </Box>

        <LazySection fallback={<Skeleton height="400px" borderRadius="24px" my={6} />}>
          <BentoGridSection />
        </LazySection>
      </Box>
    );
  })
);

export default Page;

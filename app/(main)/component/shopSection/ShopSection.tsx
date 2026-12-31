"use client";

import {
  Box,
  Flex,
  Icon,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiShoppingBag } from "react-icons/fi";
import LoadError from "../../../component/common/LoadError/LoadError";
import useDebounce from "../../../component/config/component/customHooks/useDebounce";
import stores from "../../../store/stores";
import ShopCardSkeleton from "./ShopSkeletonCard/ShowSkeletonCard";
import ShopCard from "./element/ShopCard";

const tablePageLimit = 10;
const EMPTY_BESTSELLERS: any[] = [];
const SKELETON_ITEMS = Array.from({ length: tablePageLimit }, (_, i) => i);

interface GeoFilter {
  lat: number | null;
  lng: number | null;
  radiusKm: number;
}

interface ShopSectionProps {
  searchQuery?: string;
  cityFilter?: string;
  activeCategory?: string | null;
  geoFilter?: GeoFilter;
  sortBy?: "distance" | "latest";
  enableInfiniteLoad?: boolean;
}

const DEFAULT_GEO_FILTER: GeoFilter = { lat: null, lng: null, radiusKm: 5 };

const ShopSection = observer(
  ({
    searchQuery = "",
    cityFilter = "",
    activeCategory = null,
    geoFilter = DEFAULT_GEO_FILTER,
    sortBy = "distance",
    enableInfiniteLoad = true,
  }: ShopSectionProps) => {
    const {
      shopStore: { getAllShops, getAllShopProducts, shop },
      auth: { openNotification },
    } = stores;

    const [currentPage, setCurrentPage] = useState<number>(1);
    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [loadFailed, setLoadFailed] = useState(false);
    const debouncedSearchQuery = useDebounce(searchQuery, 800);
    const debouncedCityFilter = useDebounce(cityFilter, 600);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const geoLat = geoFilter.lat;
    const geoLng = geoFilter.lng;
    const geoRadiusKm = geoFilter.radiusKm;

    const emptyBg = useColorModeValue("white", "gray.900");
    const emptyBorder = useColorModeValue("gray.200", "gray.800");
    const mutedText = useColorModeValue("gray.500", "gray.400");
    const titleColor = useColorModeValue("gray.800", "white");

    const applyGetAllShops = useCallback(
      async ({
        page = 1,
        limit = tablePageLimit,
        name = "",
        city = "",
        categories = null,
        lat = null,
        lng = null,
        radiusKm = 5,
        sortBy = "distance",
      }: {
        page?: number;
        limit?: number;
        name?: string;
        city?: string;
        categories?: string | null;
        lat?: number | null;
        lng?: number | null;
        radiusKm?: number;
        sortBy?: "distance" | "latest";
      }) => {
        setLoadFailed(false);
        try {
          const cleanCity = city?.trim() || "";
          const payload: any = {
            page,
            limit,
            name: name?.trim() || "",
            ...(cleanCity ? { city: cleanCity } : {}),
            categories: categories === "All Shops" ? null : categories,
            sortBy,
          };

          if (!cleanCity && lat !== null && lng !== null) {
            payload.lat = lat;
            payload.lng = lng;
            payload.radiusKm = radiusKm;
          }

          await getAllShops(payload);
        } catch (err: any) {
          setLoadFailed(true);
          openNotification({
            title: "Failed to get Shops",
            message: err.message,
            type: "error",
          });
        }
      },
      [getAllShops, openNotification]
    );

    useEffect(() => {
      setCurrentPage(1);
      applyGetAllShops({
        page: 1,
        limit: tablePageLimit,
        name: debouncedSearchQuery,
        city: debouncedCityFilter,
        categories: activeCategory,
        lat: geoLat,
        lng: geoLng,
        radiusKm: geoRadiusKm,
        sortBy,
      });
    }, [
      debouncedSearchQuery,
      debouncedCityFilter,
      activeCategory,
      geoLat,
      geoLng,
      geoRadiusKm,
      sortBy,
      applyGetAllShops,
    ]);

    const handleLoadMore = useCallback(() => {
      const nextPage = currentPage + 1;
      if (nextPage > (shop.totalPages || 1)) return;

      setCurrentPage(nextPage);
      applyGetAllShops({
        page: nextPage,
        name: debouncedSearchQuery,
        city: debouncedCityFilter,
        categories: activeCategory,
        lat: geoLat,
        lng: geoLng,
        radiusKm: geoRadiusKm,
        sortBy,
      });
    }, [
      currentPage,
      shop.totalPages,
      applyGetAllShops,
      debouncedSearchQuery,
      debouncedCityFilter,
      activeCategory,
      geoLat,
      geoLng,
      geoRadiusKm,
      sortBy,
    ]);

    useEffect(() => {
      if (!enableInfiniteLoad) {
        return undefined;
      }

      const currentLoadMoreRef = loadMoreRef.current;
      if (!currentLoadMoreRef) return;

      const observerInstance = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && !shop.loading) {
            handleLoadMore();
          }
        },
        { threshold: 0.5 }
      );

      observerInstance.observe(currentLoadMoreRef);
      return () => observerInstance.disconnect();
    }, [enableInfiniteLoad, handleLoadMore, shop.loading]);

    useEffect(() => {
      let active = true;
      getAllShopProducts()
        .then((res: any) => {
          if (!active) return;
          const list = Array.isArray(res) ? res : res?.products || res?.data || [];
          setAllProducts(Array.isArray(list) ? list : []);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [getAllShopProducts]);

    const productsByShop = useMemo(() => {
      const map = new Map<string, any[]>();
      allProducts.forEach((prod: any) => {
        const companyId =
          typeof prod?.company === "object" ? prod?.company?._id : prod?.company;
        if (!companyId) return;
        const key = String(companyId);
        const existing = map.get(key) || [];
        if (existing.length < 6) {
          existing.push(prod);
          map.set(key, existing);
        }
      });
      return map;
    }, [allProducts]);

    const shops = Array.isArray(shop?.data) ? shop.data : [];
    const loading = shop?.loading && currentPage === 1;

    return (
      <Box position="relative" w="full" pb={enableInfiniteLoad ? { base: 2, md: 6 } : 0}>
        {!loading && shops.length > 0 && (
          <SimpleGrid
            columns={{ base: 1, sm: 2, md: 3, lg: 4, xl: 5 }}
            spacing={{ base: 3.5, md: 4 }}
          >
            {shops.map((shopItem: any, index: number) => (
              <Box key={shopItem._id || index} h="full">
                <ShopCard
                  shop={shopItem}
                  bestsellers={productsByShop.get(String(shopItem._id || "")) || EMPTY_BESTSELLERS}
                />
              </Box>
            ))}
          </SimpleGrid>
        )}

        {loading && (
          <SimpleGrid
            columns={{ base: 1, sm: 2, md: 3, lg: 4, xl: 5 }}
            spacing={{ base: 3.5, md: 4 }}
          >
            {SKELETON_ITEMS.map((index) => (
              <Box key={index} borderRadius="2xl" overflow="hidden">
                <ShopCardSkeleton />
              </Box>
            ))}
          </SimpleGrid>
        )}

        {shops.length === 0 && !loading && loadFailed && (
          <LoadError
            onRetry={() =>
              applyGetAllShops({
                page: 1,
                name: debouncedSearchQuery,
                city: debouncedCityFilter,
                categories: activeCategory,
                lat: geoLat,
                lng: geoLng,
                radiusKm: geoRadiusKm,
                sortBy,
              })
            }
          />
        )}

        {shops.length === 0 && !loading && !loadFailed && (
          <VStack
            py={12}
            px={4}
            spacing={2.5}
            bg={emptyBg}
            borderRadius="2xl"
            border="1px dashed"
            borderColor={emptyBorder}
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
              No local shops found
            </Text>
            <Text fontSize="xs" color={mutedText} maxW="xs">
              Try expanding your search radius or selecting a different category.
            </Text>
          </VStack>
        )}

        {enableInfiniteLoad && (
          <Box ref={loadMoreRef} h={{ base: "12px", md: "20px" }} />
        )}

        {shop.loading && currentPage > 1 && (
          <Flex py={6} justify="center" align="center" gap={2}>
            <Spinner size="sm" color="var(--color-primary)" thickness="2px" />
            <Text fontSize="xs" fontWeight="600" color={mutedText}>
              Loading more shops...
            </Text>
          </Flex>
        )}
      </Box>
    );
  }
);

ShopSection.displayName = "ShopSection";

export default ShopSection;
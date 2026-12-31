"use client";
import {
  AspectRatio,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Skeleton,
  Switch,
  Text,
  useColorModeValue,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, memo, useEffect, useMemo, useState } from "react";
import { FiCheck, FiFilter, FiRefreshCw, FiSearch, FiSliders, FiX } from "react-icons/fi";
import LoadError from "../../component/common/LoadError/LoadError";
import categoryStore from "../../store/categoryStore/categoryStore";
import { shopStore } from "../../store/shopStore/shopStore";
import ProductCard from "./components/ProductCard/ProductCard";

type SortOption = "recommended" | "price_asc" | "price_desc" | "discount_desc" | "newest";

const PRICE_RANGES = [
  { id: "under_500", label: "Under ₹500", min: 0, max: 500 },
  { id: "500_1500", label: "₹500 – ₹1,500", min: 500, max: 1500 },
  { id: "1500_3000", label: "₹1,500 – ₹3,000", min: 1500, max: 3000 },
  { id: "above_3000", label: "Above ₹3,000", min: 3000, max: Infinity },
] as const;

const DISCOUNT_OPTIONS = [
  { value: 10, label: "10% and above" },
  { value: 30, label: "30% and above" },
  { value: 50, label: "50% and above" },
] as const;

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

const getProductMrp = (p: any) =>
  Number(p?.originalPrice ?? p?.mrp ?? p?.price ?? 0);
const getProductPrice = (p: any) => {
  const base = Number(p?.price ?? p?.sellingPrice ?? 0);
  const disc = Number(p?.discountPrice ?? 0);
  if (Number.isFinite(disc) && disc > 0 && (base <= 0 || disc < base)) {
    return disc;
  }
  return Number.isFinite(base) ? base : 0;
};
const getProductDiscount = (p: any) => {
  const pct = Number(p?.discountPercentage ?? 0);
  if (Number.isFinite(pct) && pct > 0) return Math.round(pct);
  const price = getProductPrice(p);
  const mrp = getProductMrp(p);
  return mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
};
const isObjectIdString = (val: string) => /^[a-f\d]{24}$/i.test(val.trim());

const getProductCategoryName = (p: any, categoryNameById?: Map<string, string>): string => {
  if (!p) return "";
  const raw =
    typeof p.category === "string"
      ? p.category
      : p.category?.name || p.categoryName || p.category?._id || "";
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (isObjectIdString(trimmed)) {
    return categoryNameById?.get(trimmed) || "";
  }
  return trimmed;
};

const getProductBrandName = (p: any): string => {
  const raw = String(p?.brand || "").trim();
  if (!raw || raw.toLowerCase() === "brand") return "";
  return raw;
};
const isProductOutOfStock = (p: any) =>
  p?.stock === 0 ||
  p?.quantity === 0 ||
  p?.availability === "out_of_stock" ||
  p?.isOutOfStock === true;

const ProductsListingContent = observer(() => {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category") || "";
  const urlSortRaw = (searchParams.get("sort") || searchParams.get("sortBy") || "").toLowerCase();
  const resolveSortFromUrl = (raw: string): SortOption => {
    if (raw === "deals" || raw === "discount_desc") return "discount_desc";
    if (raw === "newest" || raw === "trending") return "newest";
    if (raw === "price_asc") return "price_asc";
    if (raw === "price_desc") return "price_desc";
    if (raw === "top-rated" || raw === "top_rated" || raw === "rating") return "recommended";
    return "recommended";
  };
  const initialSort = resolveSortFromUrl(urlSortRaw);

  const PAGE_LIMIT = 24;
  const [products, setProducts] = useState<any[]>([]);
  const [facetProducts, setFacetProducts] = useState<any[]>([]);
  const [backendCategoryFacets, setBackendCategoryFacets] = useState<Array<{ name: string; count: number }>>([]);
  const [backendBrandFacets, setBackendBrandFacets] = useState<Array<{ name: string; count: number }>>([]);
  const [page, setPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    urlCategory ? [urlCategory] : []
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedPriceIds, setSelectedPriceIds] = useState<string[]>([]);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);

  // Mobile drawer draft filter state (applied dynamically to backend on "Show Results" click)
  const [draftCategories, setDraftCategories] = useState<string[]>(
    urlCategory ? [urlCategory] : []
  );
  const [draftBrands, setDraftBrands] = useState<string[]>([]);
  const [draftPriceIds, setDraftPriceIds] = useState<string[]>([]);
  const [draftMinDiscount, setDraftMinDiscount] = useState<number>(0);
  const [draftInStockOnly, setDraftInStockOnly] = useState(false);

  const [activeMobileFilterTab, setActiveMobileFilterTab] = useState<
    "categories" | "brand" | "price" | "discount" | "availability"
  >("categories");
  const [filterOptionSearch, setFilterOptionSearch] = useState("");

  const {
    isOpen: isFilterDrawerOpen,
    onOpen: onFilterDrawerOpen,
    onClose: onFilterDrawerClose,
  } = useDisclosure();
  const {
    isOpen: isSortDrawerOpen,
    onOpen: onSortDrawerOpen,
    onClose: onSortDrawerClose,
  } = useDisclosure();

  const pageBg = useColorModeValue("white", "gray.950");
  const panelBg = useColorModeValue("white", "#0B1120");
  const railBg = useColorModeValue("gray.50", "#070B14");
  const subtleSurface = useColorModeValue("gray.100", "whiteAlpha.100");
  const handleBarBg = useColorModeValue("gray.300", "whiteAlpha.300");
  const borderColor = useColorModeValue("gray.200", "rgba(148, 163, 184, 0.16)");
  const textPrimary = useColorModeValue("#282C3F", "#F8FAFC");
  const textMuted = useColorModeValue("#535766", "#94A3B8");
  const accentColor = "var(--color-primary)";

  const buildQueryParams = (opts: {
    categories: string[];
    brands: string[];
    priceIds: string[];
    discount: number;
    stockOnly: boolean;
    sort: SortOption;
    pageNum?: number;
  }) => {
    const priceTokens = opts.priceIds
      .map((id) => {
        const range = PRICE_RANGES.find((r) => r.id === id);
        if (!range) return null;
        return Number.isFinite(range.max) ? `${range.min}-${range.max}` : `${range.min}-`;
      })
      .filter(Boolean);

    const serializeFilterList = (items: string[]) => {
      if (!items.length) return undefined;
      return items.some((v) => v.includes(",")) ? JSON.stringify(items) : items.join(",");
    };

    return {
      categories: serializeFilterList(opts.categories),
      brands: serializeFilterList(opts.brands),
      priceRanges: priceTokens.length ? priceTokens.join(",") : undefined,
      minDiscount: opts.discount > 0 ? opts.discount : undefined,
      inStockOnly: opts.stockOnly ? "true" : undefined,
      sortBy: opts.sort !== "recommended" ? opts.sort : undefined,
      page: opts.pageNum ?? 1,
      limit: PAGE_LIMIT,
    };
  };

  const extractPaginatedProducts = (res: any) => {
    const payload = res?.data ?? res;
    if (Array.isArray(payload)) {
      return {
        list: payload,
        total: payload.length,
        pages: 1,
        facets: null,
      };
    }
    const list = Array.isArray(payload?.products) ? payload.products : [];
    const total = Number(payload?.total ?? list.length);
    const pages = Math.max(1, Number(payload?.totalPages ?? Math.ceil(total / PAGE_LIMIT)));
    const facets = payload?.facets || null;
    return { list, total, pages, facets };
  };

  const fetchSeqRef = React.useRef(0);

  const fetchProductsFromBackend = async (opts: {
    categories: string[];
    brands: string[];
    priceIds: string[];
    discount: number;
    stockOnly: boolean;
    sort: SortOption;
    pageNum?: number;
  }) => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    setLoadFailed(false);
    try {
      const params = buildQueryParams(opts);
      const productsRes = await shopStore.getAllShopProducts(false, params);
      if (seq !== fetchSeqRef.current) return;
      const { list, total, pages } = extractPaginatedProducts(productsRes);
      setProducts(list);
      setTotalItems(total);
      setTotalPages(pages);
      setFacetProducts((prev) => (prev.length > 0 ? prev : list));
    } catch (err) {
      if (seq !== fetchSeqRef.current) return;
      console.error("Failed to fetch products:", err);
      setLoadFailed(true);
      setProducts([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    const nextSort = resolveSortFromUrl(urlSortRaw);
    const nextCategories = urlCategory ? [urlCategory] : [];
    setSortBy(nextSort);
    setSelectedCategories(nextCategories);
    setDraftCategories(nextCategories);
    setPage(1);

    const loadInitial = async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        const initialParams = buildQueryParams({
          categories: nextCategories,
          brands: selectedBrands,
          priceIds: selectedPriceIds,
          discount: minDiscount,
          stockOnly: inStockOnly,
          sort: nextSort,
          pageNum: 1,
        });
        const [productsRes, facetsRes] = await Promise.all([
          shopStore.getAllShopProducts(false, initialParams),
          shopStore.getProductFilterFacets(nextCategories),
          categoryStore.getTopCategories(20),
        ]);
        if (!isMounted) return;
        const { list, total, pages } = extractPaginatedProducts(productsRes);
        setProducts(list);
        setTotalItems(total);
        setTotalPages(pages);
        if (facetsRes?.categories?.length) setBackendCategoryFacets(facetsRes.categories);
        if (Array.isArray(facetsRes?.brands)) setBackendBrandFacets(facetsRes.brands);
        setFacetProducts(list);
      } catch {
        if (isMounted) {
          setLoadFailed(true);
          setProducts([]);
          setTotalItems(0);
          setTotalPages(1);
          setFacetProducts([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlCategory, urlSortRaw]);

  const hasMountedFacetsRef = React.useRef(false);
  useEffect(() => {
    if (!hasMountedFacetsRef.current) {
      hasMountedFacetsRef.current = true;
      return;
    }
    let active = true;
    shopStore.getProductFilterFacets(selectedCategories).then((facetsRes) => {
      if (!active) return;
      if (facetsRes?.categories?.length) setBackendCategoryFacets(facetsRes.categories);
      if (Array.isArray(facetsRes?.brands)) setBackendBrandFacets(facetsRes.brands);
    });
    return () => {
      active = false;
    };
  }, [selectedCategories]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    (categoryStore.topCategories || []).forEach((c: any) => {
      if (c?._id && c?.name) {
        map.set(String(c._id), String(c.name).trim());
      }
    });
    return map;
  }, [categoryStore.topCategories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (backendCategoryFacets.length > 0) {
      backendCategoryFacets.forEach((c) => {
        if (c?.name) counts.set(String(c.name).trim(), Number(c.count || 0));
      });
      return counts;
    }
    facetProducts.forEach((p) => {
      const cat = getProductCategoryName(p, categoryNameById);
      if (cat && !isObjectIdString(cat)) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    });
    return counts;
  }, [backendCategoryFacets, facetProducts, categoryNameById]);

  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (backendBrandFacets.length > 0) {
      backendBrandFacets.forEach((b) => {
        if (b?.name) counts.set(String(b.name).trim(), Number(b.count || 0));
      });
      return counts;
    }
    facetProducts.forEach((p) => {
      const brand = getProductBrandName(p);
      if (brand) {
        counts.set(brand, (counts.get(brand) || 0) + 1);
      }
    });
    return counts;
  }, [backendBrandFacets, facetProducts]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    backendCategoryFacets.forEach((c) => {
      if (c?.name) set.add(String(c.name).trim());
    });
    (categoryStore.topCategories || []).forEach((c: any) => {
      if (c?.name && !isObjectIdString(String(c.name))) set.add(String(c.name).trim());
    });
    if (set.size === 0) {
      facetProducts.forEach((p) => {
        const cat = getProductCategoryName(p, categoryNameById);
        if (cat && !isObjectIdString(cat)) set.add(cat);
      });
    }
    return Array.from(set).sort((a, b) => {
      const diff = (categoryCounts.get(b) || 0) - (categoryCounts.get(a) || 0);
      return diff !== 0 ? diff : a.localeCompare(b);
    });
  }, [backendCategoryFacets, facetProducts, categoryNameById, categoryCounts]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    if (backendBrandFacets.length > 0) {
      backendBrandFacets.forEach((b) => {
        if (b?.name) set.add(String(b.name).trim());
      });
    } else if (selectedCategories.length === 0) {
      facetProducts.forEach((p) => {
        const brand = getProductBrandName(p);
        if (brand) set.add(brand);
      });
    }
    return Array.from(set).sort((a, b) => {
      const diff = (brandCounts.get(b) || 0) - (brandCounts.get(a) || 0);
      return diff !== 0 ? diff : a.localeCompare(b);
    });
  }, [backendBrandFacets, facetProducts, brandCounts, selectedCategories.length]);

  // Filtering, sorting, and pagination are handled dynamically on the backend
  const filteredProducts = products;

  const activeFilterCount =
    selectedCategories.length +
    selectedBrands.length +
    selectedPriceIds.length +
    (minDiscount > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const applyAndFetchFilters = (next: {
    categories?: string[];
    brands?: string[];
    priceIds?: string[];
    discount?: number;
    stockOnly?: boolean;
    sort?: SortOption;
    pageNum?: number;
  }) => {
    const nextCategories = next.categories ?? selectedCategories;
    const nextBrands = next.brands ?? selectedBrands;
    const nextPriceIds = next.priceIds ?? selectedPriceIds;
    const nextDiscount = next.discount ?? minDiscount;
    const nextStockOnly = next.stockOnly ?? inStockOnly;
    const nextSort = next.sort ?? sortBy;
    const nextPage = next.pageNum ?? 1;

    setSelectedCategories(nextCategories);
    setSelectedBrands(nextBrands);
    setSelectedPriceIds(nextPriceIds);
    setMinDiscount(nextDiscount);
    setInStockOnly(nextStockOnly);
    setSortBy(nextSort);
    setPage(nextPage);

    fetchProductsFromBackend({
      categories: nextCategories,
      brands: nextBrands,
      priceIds: nextPriceIds,
      discount: nextDiscount,
      stockOnly: nextStockOnly,
      sort: nextSort,
      pageNum: nextPage,
    });
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    applyAndFetchFilters({ pageNum: nextPage });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleCategory = (cat: string) => {
    const next = selectedCategories.includes(cat)
      ? selectedCategories.filter((item) => item !== cat)
      : [...selectedCategories, cat];
    applyAndFetchFilters({ categories: next });
  };

  const toggleBrand = (brand: string) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((item) => item !== brand)
      : [...selectedBrands, brand];
    applyAndFetchFilters({ brands: next });
  };

  const togglePriceRange = (id: string) => {
    const next = selectedPriceIds.includes(id)
      ? selectedPriceIds.filter((item) => item !== id)
      : [...selectedPriceIds, id];
    applyAndFetchFilters({ priceIds: next });
  };

  const clearAllFilters = () => {
    setDraftCategories([]);
    setDraftBrands([]);
    setDraftPriceIds([]);
    setDraftMinDiscount(0);
    setDraftInStockOnly(false);
    applyAndFetchFilters({
      categories: [],
      brands: [],
      priceIds: [],
      discount: 0,
      stockOnly: false,
      sort: "recommended",
    });
  };

  const openMobileFilterDrawer = () => {
    setDraftCategories(selectedCategories);
    setDraftBrands(selectedBrands);
    setDraftPriceIds(selectedPriceIds);
    setDraftMinDiscount(minDiscount);
    setDraftInStockOnly(inStockOnly);
    setFilterOptionSearch("");
    onFilterDrawerOpen();
  };

  const applyMobileDraftFilters = () => {
    onFilterDrawerClose();
    applyAndFetchFilters({
      categories: draftCategories,
      brands: draftBrands,
      priceIds: draftPriceIds,
      discount: draftMinDiscount,
      stockOnly: draftInStockOnly,
    });
  };

  const draftFilterCount =
    draftCategories.length +
    draftBrands.length +
    draftPriceIds.length +
    (draftMinDiscount > 0 ? 1 : 0) +
    (draftInStockOnly ? 1 : 0);

  const renderFilterSections = () => (
    <VStack align="stretch" spacing={5}>
      {/* Categories */}
      {availableCategories.length > 0 && (
        <Box>
          <Text
            fontSize="xs"
            fontWeight="800"
            textTransform="uppercase"
            letterSpacing="0.08em"
            color={textPrimary}
            mb={2.5}
          >
            Categories
          </Text>
          <VStack align="stretch" spacing={2} maxH="220px" overflowY="auto" pr={1}>
            {availableCategories.map((cat) => (
              <Checkbox
                key={cat}
                size="sm"
                colorScheme="pink"
                isChecked={selectedCategories.includes(cat)}
                onChange={() => toggleCategory(cat)}
              >
                <Text fontSize="xs" color={textMuted} noOfLines={1}>
                  {cat}
                </Text>
              </Checkbox>
            ))}
          </VStack>
        </Box>
      )}

      <Divider borderColor={borderColor} />

      {/* Brand */}
      {availableBrands.length > 0 && (
        <>
          <Box>
            <Text
              fontSize="xs"
              fontWeight="800"
              textTransform="uppercase"
              letterSpacing="0.08em"
              color={textPrimary}
              mb={2.5}
            >
              Brand
            </Text>
            <VStack align="stretch" spacing={2} maxH="180px" overflowY="auto" pr={1}>
              {availableBrands.map((brand) => (
                <Checkbox
                  key={brand}
                  size="sm"
                  colorScheme="pink"
                  isChecked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                >
                  <Text fontSize="xs" color={textMuted} noOfLines={1}>
                    {brand}
                  </Text>
                </Checkbox>
              ))}
            </VStack>
          </Box>
          <Divider borderColor={borderColor} />
        </>
      )}

      {/* Price */}
      <Box>
        <Text
          fontSize="xs"
          fontWeight="800"
          textTransform="uppercase"
          letterSpacing="0.08em"
          color={textPrimary}
          mb={2.5}
        >
          Price
        </Text>
        <VStack align="stretch" spacing={2}>
          {PRICE_RANGES.map((range) => (
            <Checkbox
              key={range.id}
              size="sm"
              colorScheme="pink"
              isChecked={selectedPriceIds.includes(range.id)}
              onChange={() => togglePriceRange(range.id)}
            >
              <Text fontSize="xs" color={textMuted}>
                {range.label}
              </Text>
            </Checkbox>
          ))}
        </VStack>
      </Box>

      <Divider borderColor={borderColor} />

      {/* Discount */}
      <Box>
        <Text
          fontSize="xs"
          fontWeight="800"
          textTransform="uppercase"
          letterSpacing="0.08em"
          color={textPrimary}
          mb={2.5}
        >
          Discount Range
        </Text>
        <VStack align="stretch" spacing={2}>
          {DISCOUNT_OPTIONS.map((opt) => (
            <Checkbox
              key={opt.value}
              size="sm"
              colorScheme="pink"
              isChecked={minDiscount === opt.value}
              onChange={() => {
                const next = minDiscount === opt.value ? 0 : opt.value;
                applyAndFetchFilters({ discount: next });
              }}
            >
              <Text fontSize="xs" color={textMuted}>
                {opt.label}
              </Text>
            </Checkbox>
          ))}
        </VStack>
      </Box>

      <Divider borderColor={borderColor} />

      {/* Availability */}
      <Flex justify="space-between" align="center">
        <Text fontSize="xs" fontWeight="700" color={textPrimary}>
          Exclude Out of Stock
        </Text>
        <Switch
          size="sm"
          colorScheme="pink"
          isChecked={inStockOnly}
          onChange={(e) => applyAndFetchFilters({ stockOnly: e.target.checked })}
        />
      </Flex>
    </VStack>
  );

  return (
    <Box bg={pageBg} minH="100vh" pb={{ base: "100px", md: 10 }}>
      {/* Top Header Strip (Sticky on Mobile with Sort & Filter) */}
      <Box
        position={{ base: "sticky", md: "static" }}
        top={{ base: "0px", md: "auto" }}
        zIndex={{ base: 20, md: "auto" }}
        bg={pageBg}
        borderBottom="1px solid"
        borderColor={borderColor}
        px={{ base: 3, sm: 5, md: 8 }}
        py={{ base: 2.5, md: 4 }}
      >
        <Flex justify="space-between" align="center" gap={2} wrap="wrap">
          <HStack spacing={2} align="baseline">
            <Heading
              as="h1"
              fontSize={{ base: "md", md: "lg" }}
              fontWeight="800"
              color={textPrimary}
            >
              All Products
            </Heading>
            <Text fontSize="xs" color={textMuted} fontWeight="500">
              - {totalItems || filteredProducts.length} items
            </Text>
          </HStack>

          {/* Mobile Compact Sort & Filter Pills (never blocked by Bottom Nav) */}
          <HStack spacing={1.5} display={{ base: "flex", md: "none" }}>
            <Button
              size="xs"
              h="30px"
              px={2.5}
              borderRadius="full"
              variant="outline"
              borderColor={borderColor}
              color={textPrimary}
              fontWeight="700"
              leftIcon={<Icon as={FiSliders} boxSize={3} />}
              onClick={onSortDrawerOpen}
            >
              Sort
            </Button>
            <Button
              size="xs"
              h="30px"
              px={2.5}
              borderRadius="full"
              variant={activeFilterCount > 0 ? "solid" : "outline"}
              bg={activeFilterCount > 0 ? accentColor : undefined}
              color={activeFilterCount > 0 ? "white" : textPrimary}
              borderColor={activeFilterCount > 0 ? accentColor : borderColor}
              fontWeight="700"
              leftIcon={<Icon as={FiFilter} boxSize={3} />}
              onClick={openMobileFilterDrawer}
            >
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
          </HStack>

          {/* Desktop Sort Dropdown */}
          <HStack spacing={2} display={{ base: "none", md: "flex" }}>
            <Text fontSize="xs" color={textMuted} fontWeight="600" whiteSpace="nowrap">
              Sort by:
            </Text>
            <Select
              size="sm"
              w="210px"
              borderRadius="md"
              borderColor={borderColor}
              fontSize="xs"
              fontWeight="700"
              value={sortBy}
              onChange={(e) => applyAndFetchFilters({ sort: e.target.value as SortOption })}
            >
              <option value="recommended">Recommended</option>
              <option value="newest">What&apos;s New</option>
              <option value="discount_desc">Better Discount</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </Select>
          </HStack>
        </Flex>
      </Box>

      {/* Main Split: Left Filters (Desktop) + Right 3:4 Product Grid */}
      <Flex align="flex-start" px={{ base: 2.5, sm: 5, md: 8 }} pt={{ base: 3, md: 5 }} gap={6}>
        {/* Desktop Left Sidebar */}
        <Box
          display={{ base: "none", md: "block" }}
          w="240px"
          flexShrink={0}
          pr={5}
          borderRight="1px solid"
          borderColor={borderColor}
          position="sticky"
          top="88px"
        >
          <Flex justify="space-between" align="center" mb={4}>
            <Text
              fontSize="xs"
              fontWeight="800"
              textTransform="uppercase"
              letterSpacing="0.1em"
              color={textPrimary}
            >
              Filters
            </Text>
            {activeFilterCount > 0 && (
              <Button
                size="xs"
                variant="link"
                color={accentColor}
                fontWeight="800"
                onClick={clearAllFilters}
              >
                CLEAR ALL
              </Button>
            )}
          </Flex>
          {renderFilterSections()}
        </Box>

        {/* Product Grid */}
        <Box flex="1" minW={0}>
          {/* Active Filter Pills */}
          {activeFilterCount > 0 && (
            <HStack spacing={2} mb={3.5} wrap="wrap">
              {selectedCategories.map((cat) => (
                <Badge
                  key={cat}
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  fontSize="11px"
                  cursor="pointer"
                  onClick={() => toggleCategory(cat)}
                >
                  {cat} ×
                </Badge>
              ))}
              {selectedBrands.map((brand) => (
                <Badge
                  key={brand}
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  fontSize="11px"
                  cursor="pointer"
                  onClick={() => toggleBrand(brand)}
                >
                  {brand} ×
                </Badge>
              ))}
              {selectedPriceIds.map((id) => {
                const label = PRICE_RANGES.find((r) => r.id === id)?.label || id;
                return (
                  <Badge
                    key={id}
                    px={2.5}
                    py={1}
                    borderRadius="full"
                    fontSize="11px"
                    cursor="pointer"
                    onClick={() => togglePriceRange(id)}
                  >
                    {label} ×
                  </Badge>
                );
              })}
              {minDiscount > 0 && (
                <Badge
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  fontSize="11px"
                  cursor="pointer"
                  onClick={() => applyAndFetchFilters({ discount: 0 })}
                >
                  {minDiscount}%+ OFF ×
                </Badge>
              )}
              {inStockOnly && (
                <Badge
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  fontSize="11px"
                  cursor="pointer"
                  onClick={() => applyAndFetchFilters({ stockOnly: false })}
                >
                  In Stock ×
                </Badge>
              )}
            </HStack>
          )}

          {loading ? (
            <SimpleGrid columns={{ base: 2, sm: 3, lg: 5, xl: 5 }} spacing={{ base: 2.5, md: 3.5 }}>
              {Array.from({ length: 8 }).map((_, idx) => (
                <Box key={idx} borderRadius="lg" overflow="hidden" border="1px solid" borderColor={borderColor}>
                  <AspectRatio ratio={3 / 4}>
                    <Skeleton />
                  </AspectRatio>
                  <Box p={2.5}>
                    <Skeleton h="12px" w="55%" mb={2} />
                    <Skeleton h="12px" w="85%" mb={2} />
                    <Skeleton h="14px" w="65%" />
                  </Box>
                </Box>
              ))}
            </SimpleGrid>
          ) : loadFailed ? (
            <LoadError
              onRetry={() =>
                fetchProductsFromBackend({
                  categories: selectedCategories,
                  brands: selectedBrands,
                  priceIds: selectedPriceIds,
                  discount: minDiscount,
                  stockOnly: inStockOnly,
                  sort: sortBy,
                  pageNum: page,
                })
              }
            />
          ) : filteredProducts.length === 0 ? (
            <Flex
              minH="280px"
              direction="column"
              align="center"
              justify="center"
              textAlign="center"
              border="1px dashed"
              borderColor={borderColor}
              borderRadius="xl"
              p={6}
            >
              <Text fontSize="md" fontWeight="800" color={textPrimary}>
                No products match your filters
              </Text>
              <Text fontSize="xs" color={textMuted} mt={1} mb={4}>
                Try clearing some filters to see more products.
              </Text>
              <Button
                size="sm"
                bg={accentColor}
                color="white"
                _hover={{ opacity: 0.9 }}
                leftIcon={<Icon as={FiRefreshCw} />}
                onClick={clearAllFilters}
              >
                Clear All Filters
              </Button>
            </Flex>
          ) : (
            <SimpleGrid columns={{ base: 2, sm: 3, lg: 5, xl: 5 }} spacing={{ base: 2.5, md: 3.5 }}>
              {filteredProducts.map((product, i) => (
                <ProductCard key={product?._id || product?.productId || i} product={product} i={i} />
              ))}
            </SimpleGrid>
          )}

          {!loading && totalPages > 1 && (
            <Flex
              mt={8}
              pt={5}
              borderTop="1px solid"
              borderColor={borderColor}
              align="center"
              justify="space-between"
              wrap="wrap"
              gap={3}
            >
              <Text fontSize="xs" color={textMuted}>
                Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalItems} items)
              </Text>
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="outline"
                  borderColor={borderColor}
                  isDisabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  borderColor={borderColor}
                  isDisabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          )}
        </Box>
      </Flex>

      {/* Mobile Sort Bottom Sheet */}
      <Drawer isOpen={isSortDrawerOpen} placement="bottom" onClose={onSortDrawerClose}>
        <DrawerOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
        <DrawerContent
          borderTopRadius="24px"
          bg={panelBg}
          borderTop="1px solid"
          borderColor={borderColor}
        >
          <Flex justify="center" pt={3} pb={1}>
            <Box w="42px" h="4px" borderRadius="full" bg={handleBarBg} />
          </Flex>
          <DrawerHeader
            borderBottom="1px solid"
            borderColor={borderColor}
            pt={2}
            pb={3}
            px={4}
          >
            <Flex align="center" justify="space-between" gap={3}>
              <HStack spacing={2.5} align="center">
                <Flex
                  w="32px"
                  h="32px"
                  borderRadius="10px"
                  bg="rgba(255, 63, 108, 0.14)"
                  color={accentColor}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={FiSliders} boxSize={4} />
                </Flex>
                <Box>
                  <Text fontSize="sm" fontWeight="800" color={textPrimary} lineHeight="1.2">
                    Sort By
                  </Text>
                  <Text fontSize="11px" fontWeight="500" color={textMuted}>
                    Choose display order
                  </Text>
                </Box>
              </HStack>
              <IconButton
                aria-label="Close sort"
                icon={<Icon as={FiX} boxSize={4} />}
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                borderRadius="10px"
                variant="ghost"
                bg={subtleSurface}
                border="1px solid"
                borderColor={borderColor}
                color={textMuted}
                _hover={{ color: textPrimary }}
                onClick={onSortDrawerClose}
              />
            </Flex>
          </DrawerHeader>
          <DrawerBody py={3} px={3}>
            <VStack align="stretch" spacing={1.5}>
              {[
                { value: "recommended", label: "Recommended" },
                { value: "newest", label: "What's New" },
                { value: "discount_desc", label: "Better Discount" },
                { value: "price_asc", label: "Price: Low to High" },
                { value: "price_desc", label: "Price: High to Low" },
              ].map((opt) => {
                const isSelected = sortBy === opt.value;
                return (
                  <Flex
                    key={opt.value}
                    as="button"
                    type="button"
                    align="center"
                    justify="space-between"
                    px={3.5}
                    py={3}
                    borderRadius="xl"
                    bg={isSelected ? "rgba(255, 63, 108, 0.12)" : "transparent"}
                    border="1px solid"
                    borderColor={isSelected ? "rgba(255, 63, 108, 0.35)" : "transparent"}
                    onClick={() => {
                      onSortDrawerClose();
                      applyAndFetchFilters({ sort: opt.value as SortOption });
                    }}
                  >
                    <Text
                      fontSize="sm"
                      fontWeight={isSelected ? "700" : "500"}
                      color={isSelected ? accentColor : textPrimary}
                    >
                      {opt.label}
                    </Text>
                    <Flex
                      w="20px"
                      h="20px"
                      borderRadius="full"
                      align="center"
                      justify="center"
                      bg={isSelected ? accentColor : "transparent"}
                      border="1.5px solid"
                      borderColor={isSelected ? accentColor : borderColor}
                      color="white"
                    >
                      {isSelected && <Icon as={FiCheck} boxSize={3} />}
                    </Flex>
                  </Flex>
                );
              })}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {/* Mobile Filter Bottom Sheet (Sleek 2-Pane Split Layout) */}
      <Drawer isOpen={isFilterDrawerOpen} placement="bottom" onClose={onFilterDrawerClose}>
        <DrawerOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
        <DrawerContent
          borderTopRadius="24px"
          h="80vh"
          maxH="84vh"
          bg={panelBg}
          borderTop="1px solid"
          borderColor={borderColor}
          overflow="hidden"
        >
          {/* Drag Handle */}
          <Flex justify="center" pt={3} pb={1}>
            <Box w="42px" h="4px" borderRadius="full" bg={handleBarBg} />
          </Flex>
          <DrawerHeader
            borderBottom="1px solid"
            borderColor={borderColor}
            pt={2}
            pb={3}
            px={4}
          >
            <Flex align="center" justify="space-between" gap={3}>
              <HStack spacing={2.5} align="center">
                <Flex
                  w="32px"
                  h="32px"
                  borderRadius="10px"
                  bg="rgba(255, 63, 108, 0.14)"
                  color={accentColor}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={FiFilter} boxSize={4} />
                </Flex>
                <Box>
                  <HStack spacing={2} align="center">
                    <Text fontSize="sm" fontWeight="800" color={textPrimary} lineHeight="1.2">
                      Filters
                    </Text>
                    {activeFilterCount > 0 && (
                      <Badge
                        borderRadius="full"
                        bg={accentColor}
                        color="white"
                        fontSize="10px"
                        px={1.5}
                      >
                        {activeFilterCount}
                      </Badge>
                    )}
                  </HStack>
                  <Text fontSize="11px" fontWeight="500" color={textMuted}>
                    {totalItems || filteredProducts.length} matching items
                  </Text>
                </Box>
              </HStack>
              <IconButton
                aria-label="Close filters"
                icon={<Icon as={FiX} boxSize={4} />}
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                borderRadius="10px"
                variant="ghost"
                bg={subtleSurface}
                border="1px solid"
                borderColor={borderColor}
                color={textMuted}
                _hover={{ color: textPrimary }}
                onClick={onFilterDrawerClose}
              />
            </Flex>
          </DrawerHeader>
          <DrawerBody p={0} display="flex" overflow="hidden">
            {/* Left Tab Rail */}
            <VStack
              w="120px"
              flexShrink={0}
              align="stretch"
              spacing={0}
              borderRight="1px solid"
              borderColor={borderColor}
              bg={railBg}
              overflowY="auto"
            >
              {[
                { id: "categories" as const, label: "Categories", count: draftCategories.length },
                ...(availableBrands.length > 0
                  ? [{ id: "brand" as const, label: "Brand", count: draftBrands.length }]
                  : []),
                { id: "price" as const, label: "Price", count: draftPriceIds.length },
                { id: "discount" as const, label: "Discount", count: draftMinDiscount > 0 ? 1 : 0 },
                { id: "availability" as const, label: "Stock", count: draftInStockOnly ? 1 : 0 },
              ].map((tab) => {
                const isActive = activeMobileFilterTab === tab.id;
                return (
                  <Flex
                    key={tab.id}
                    as="button"
                    type="button"
                    onClick={() => {
                      setActiveMobileFilterTab(tab.id);
                      setFilterOptionSearch("");
                    }}
                    align="center"
                    justify="space-between"
                    px={3.5}
                    py={4}
                    textAlign="left"
                    bg={isActive ? panelBg : "transparent"}
                    borderLeft="3px solid"
                    borderLeftColor={isActive ? accentColor : "transparent"}
                    borderBottom="1px solid"
                    borderBottomColor={borderColor}
                    color={isActive ? textPrimary : textMuted}
                    fontWeight={isActive ? "800" : "600"}
                    fontSize="xs"
                    transition="all 0.15s ease"
                  >
                    <Text noOfLines={1}>{tab.label}</Text>
                    {tab.count > 0 && (
                      <Badge
                        borderRadius="full"
                        bg={accentColor}
                        color="white"
                        fontSize="9px"
                        minW="16px"
                        h="16px"
                        display="inline-flex"
                        alignItems="center"
                        justifyContent="center"
                        px={1}
                      >
                        {tab.count}
                      </Badge>
                    )}
                  </Flex>
                );
              })}
            </VStack>

            {/* Right Active Options Pane */}
            <Box flex={1} overflowY="auto" p={3.5}>
              {(activeMobileFilterTab === "categories" || activeMobileFilterTab === "brand") && (
                <InputGroup size="sm" mb={3}>
                  <InputLeftElement pointerEvents="none">
                    <Icon as={FiSearch} color={textMuted} boxSize={3.5} />
                  </InputLeftElement>
                  <Input
                    borderRadius="xl"
                    bg={subtleSurface}
                    border="1px solid"
                    borderColor={borderColor}
                    placeholder={`Search ${activeMobileFilterTab}...`}
                    fontSize="xs"
                    _focus={{ borderColor: accentColor, boxShadow: "none" }}
                    value={filterOptionSearch}
                    onChange={(e) => setFilterOptionSearch(e.target.value)}
                  />
                </InputGroup>
              )}

              {activeMobileFilterTab === "categories" && (
                <VStack align="stretch" spacing={1.5}>
                  {availableCategories
                    .filter((cat) =>
                      !filterOptionSearch.trim() ||
                      cat.toLowerCase().includes(filterOptionSearch.trim().toLowerCase())
                    )
                    .map((cat) => {
                      const isChecked = draftCategories.includes(cat);
                      const count = categoryCounts.get(cat) || 0;
                      return (
                        <Flex
                          key={cat}
                          align="center"
                          justify="space-between"
                          px={3}
                          py={2.5}
                          borderRadius="xl"
                          bg={isChecked ? "rgba(255, 63, 108, 0.12)" : "transparent"}
                          border="1px solid"
                          borderColor={isChecked ? "rgba(255, 63, 108, 0.35)" : "transparent"}
                          cursor="pointer"
                          transition="all 0.15s ease"
                          onClick={() =>
                            setDraftCategories((prev) =>
                              prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
                            )
                          }
                        >
                          <HStack spacing={2.5} minW={0} flex={1}>
                            <Flex
                              w="18px"
                              h="18px"
                              borderRadius="6px"
                              flexShrink={0}
                              align="center"
                              justify="center"
                              bg={isChecked ? accentColor : "transparent"}
                              border="1.5px solid"
                              borderColor={isChecked ? accentColor : borderColor}
                              color="white"
                            >
                              {isChecked && <Icon as={FiCheck} boxSize={3} />}
                            </Flex>
                            <Text
                              fontSize="xs"
                              fontWeight={isChecked ? "700" : "500"}
                              color={textPrimary}
                              noOfLines={2}
                            >
                              {cat}
                            </Text>
                          </HStack>
                          <Badge
                            borderRadius="full"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontWeight="700"
                            bg={subtleSurface}
                            color={count > 0 ? textPrimary : textMuted}
                            flexShrink={0}
                            ml={2}
                          >
                            {count}
                          </Badge>
                        </Flex>
                      );
                    })}
                </VStack>
              )}

              {activeMobileFilterTab === "brand" && (
                <VStack align="stretch" spacing={1.5}>
                  {availableBrands
                    .filter((brand) =>
                      !filterOptionSearch.trim() ||
                      brand.toLowerCase().includes(filterOptionSearch.trim().toLowerCase())
                    )
                    .map((brand) => {
                      const isChecked = draftBrands.includes(brand);
                      const count = brandCounts.get(brand) || 0;
                      return (
                        <Flex
                          key={brand}
                          align="center"
                          justify="space-between"
                          px={3}
                          py={2.5}
                          borderRadius="xl"
                          bg={isChecked ? "rgba(255, 63, 108, 0.12)" : "transparent"}
                          border="1px solid"
                          borderColor={isChecked ? "rgba(255, 63, 108, 0.35)" : "transparent"}
                          cursor="pointer"
                          transition="all 0.15s ease"
                          onClick={() =>
                            setDraftBrands((prev) =>
                              prev.includes(brand) ? prev.filter((item) => item !== brand) : [...prev, brand]
                            )
                          }
                        >
                          <HStack spacing={2.5} minW={0} flex={1}>
                            <Flex
                              w="18px"
                              h="18px"
                              borderRadius="6px"
                              flexShrink={0}
                              align="center"
                              justify="center"
                              bg={isChecked ? accentColor : "transparent"}
                              border="1.5px solid"
                              borderColor={isChecked ? accentColor : borderColor}
                              color="white"
                            >
                              {isChecked && <Icon as={FiCheck} boxSize={3} />}
                            </Flex>
                            <Text
                              fontSize="xs"
                              fontWeight={isChecked ? "700" : "500"}
                              color={textPrimary}
                              noOfLines={1}
                            >
                              {brand}
                            </Text>
                          </HStack>
                          <Badge
                            borderRadius="full"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontWeight="700"
                            bg={subtleSurface}
                            color={count > 0 ? textPrimary : textMuted}
                            flexShrink={0}
                            ml={2}
                          >
                            {count}
                          </Badge>
                        </Flex>
                      );
                    })}
                </VStack>
              )}

              {activeMobileFilterTab === "price" && (
                <VStack align="stretch" spacing={1.5}>
                  {PRICE_RANGES.map((range) => {
                    const isChecked = draftPriceIds.includes(range.id);
                    return (
                      <Flex
                        key={range.id}
                        align="center"
                        px={3}
                        py={2.5}
                        borderRadius="xl"
                        bg={isChecked ? "rgba(255, 63, 108, 0.12)" : "transparent"}
                        border="1px solid"
                        borderColor={isChecked ? "rgba(255, 63, 108, 0.35)" : "transparent"}
                        cursor="pointer"
                        transition="all 0.15s ease"
                        onClick={() =>
                          setDraftPriceIds((prev) =>
                            prev.includes(range.id) ? prev.filter((item) => item !== range.id) : [...prev, range.id]
                          )
                        }
                      >
                        <HStack spacing={2.5}>
                          <Flex
                            w="18px"
                            h="18px"
                            borderRadius="6px"
                            flexShrink={0}
                            align="center"
                            justify="center"
                            bg={isChecked ? accentColor : "transparent"}
                            border="1.5px solid"
                            borderColor={isChecked ? accentColor : borderColor}
                            color="white"
                          >
                            {isChecked && <Icon as={FiCheck} boxSize={3} />}
                          </Flex>
                          <Text fontSize="xs" fontWeight={isChecked ? "700" : "500"} color={textPrimary}>
                            {range.label}
                          </Text>
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              )}

              {activeMobileFilterTab === "discount" && (
                <VStack align="stretch" spacing={1.5}>
                  {DISCOUNT_OPTIONS.map((opt) => {
                    const isChecked = draftMinDiscount === opt.value;
                    return (
                      <Flex
                        key={opt.value}
                        align="center"
                        px={3}
                        py={2.5}
                        borderRadius="xl"
                        bg={isChecked ? "rgba(255, 63, 108, 0.12)" : "transparent"}
                        border="1px solid"
                        borderColor={isChecked ? "rgba(255, 63, 108, 0.35)" : "transparent"}
                        cursor="pointer"
                        transition="all 0.15s ease"
                        onClick={() => setDraftMinDiscount((prev) => (prev === opt.value ? 0 : opt.value))}
                      >
                        <HStack spacing={2.5}>
                          <Flex
                            w="18px"
                            h="18px"
                            borderRadius="full"
                            flexShrink={0}
                            align="center"
                            justify="center"
                            bg={isChecked ? accentColor : "transparent"}
                            border="1.5px solid"
                            borderColor={isChecked ? accentColor : borderColor}
                            color="white"
                          >
                            {isChecked && <Icon as={FiCheck} boxSize={3} />}
                          </Flex>
                          <Text fontSize="xs" fontWeight={isChecked ? "700" : "500"} color={textPrimary}>
                            {opt.label}
                          </Text>
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              )}

              {activeMobileFilterTab === "availability" && (
                <Flex
                  justify="space-between"
                  align="center"
                  p={3.5}
                  borderRadius="xl"
                  bg={subtleSurface}
                  border="1px solid"
                  borderColor={borderColor}
                >
                  <Box pr={3}>
                    <Text fontSize="sm" fontWeight="700" color={textPrimary}>
                      Exclude Out of Stock
                    </Text>
                    <Text fontSize="xs" color={textMuted} mt={0.5}>
                      Only show items ready to order
                    </Text>
                  </Box>
                  <Switch
                    size="md"
                    colorScheme="pink"
                    isChecked={draftInStockOnly}
                    onChange={(e) => setDraftInStockOnly(e.target.checked)}
                  />
                </Flex>
              )}
            </Box>
          </DrawerBody>
          <DrawerFooter
            borderTop="1px solid"
            borderColor={borderColor}
            bg={railBg}
            gap={3}
            px={4}
            py={3.5}
          >
            <Button
              flex={1}
              variant="outline"
              size="md"
              h="42px"
              borderRadius="xl"
              borderColor={borderColor}
              color={textPrimary}
              fontWeight="700"
              isDisabled={draftFilterCount === 0 && activeFilterCount === 0}
              onClick={clearAllFilters}
            >
              Clear All
            </Button>
            <Button
              flex={1.4}
              size="md"
              h="42px"
              borderRadius="xl"
              bg={accentColor}
              color="white"
              fontWeight="800"
              boxShadow="0 6px 16px rgba(255, 63, 108, 0.35)"
              _hover={{ opacity: 0.92 }}
              onClick={applyMobileDraftFilters}
            >
              Apply Filters {draftFilterCount > 0 ? `(${draftFilterCount})` : ""}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </Box>
  );
});

const Page = memo(() => {
  return (
    <>
      <Suspense fallback={null}>
        <SearchRedirectWatcher />
      </Suspense>
      <Suspense fallback={<Box p={6}><Skeleton h="360px" borderRadius="xl" /></Box>}>
        <ProductsListingContent />
      </Suspense>
    </>
  );
});

export default Page;

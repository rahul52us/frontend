"use client";

import {
  Box,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Skeleton,
  Spinner,
  Text,
  useColorMode,
  useOutsideClick,
  VStack,
} from "@chakra-ui/react";
import { ChevronRightIcon } from "@chakra-ui/icons";
import { observer } from "mobx-react-lite";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBookOpen,
  FiBox,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiCoffee,
  FiCpu,
  FiHeart,
  FiHome,
  FiSearch,
  FiShield,
  FiShoppingBag,
  FiSliders,
  FiSmile,
  FiTool,
  FiTruck,
  FiZap,
} from "react-icons/fi";
import categoryStore from "../../store/categoryStore/categoryStore";
import stores from "../../store/stores";
import ProductCard from "../products/components/ProductCard/ProductCard";

const CATEGORY_GRADIENTS = [
  "linear-gradient(135deg, rgba(255,63,108,0.18), rgba(255,107,107,0.08))",
  "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(37,99,235,0.08))",
  "linear-gradient(135deg, rgba(16,185,129,0.18), rgba(5,150,105,0.08))",
  "linear-gradient(135deg, rgba(168,85,247,0.18), rgba(126,34,206,0.08))",
  "linear-gradient(135deg, rgba(245,158,11,0.18), rgba(217,119,6,0.08))",
  "linear-gradient(135deg, rgba(6,182,212,0.18), rgba(8,145,178,0.08))",
];

const ACCENT_COLORS = [
  "#FF3F6C",
  "#3B82F6",
  "#10B981",
  "#A855F7",
  "#F59E0B",
  "#06B6D4",
];

function getCategoryIcon(name: string) {
  const n = (name || "").toLowerCase();
  if (n.includes("electron") || n.includes("gadget") || n.includes("multi") || n.includes("mcb") || n.includes("electric")) return FiCpu;
  if (n.includes("cloth") || n.includes("fashion") || n.includes("apparel") || n.includes("wear")) return FiShoppingBag;
  if (n.includes("foot") || n.includes("shoe") || n.includes("safety")) return FiShield;
  if (n.includes("tool") || n.includes("hard") || n.includes("industr") || n.includes("glove")) return FiTool;
  if (n.includes("home") || n.includes("kitchen") || n.includes("living")) return FiHome;
  if (n.includes("book") || n.includes("office") || n.includes("stationery")) return FiBookOpen;
  if (n.includes("grocer") || n.includes("food") || n.includes("gourmet")) return FiCoffee;
  if (n.includes("health") || n.includes("beauty") || n.includes("care") || n.includes("fitness")) return FiHeart;
  if (n.includes("auto") || n.includes("motor") || n.includes("reflect")) return FiTruck;
  if (n.includes("toy") || n.includes("kid") || n.includes("baby")) return FiSmile;
  if (n.includes("power") || n.includes("light")) return FiZap;
  return FiBox;
}

// ─── Memoized Category Grid Card Item ──────────────────────────────────
const CategoryGridItem = memo(
  ({
    category,
    index,
    onClick,
  }: {
    category: any;
    index: number;
    onClick: (_category: any) => void;
  }) => {
    const [imgError, setImgError] = useState(false);
    const rawUrl = category?.image?.url;
    const hasValidImage =
      Boolean(rawUrl) &&
      !rawUrl.includes("via.placeholder.com") &&
      !imgError;

    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const cardBg = isDark ? "#111827" : "white";
    const borderColor = isDark ? "whiteAlpha.100" : "gray.200";
    const titleColor = isDark ? "gray.100" : "gray.800";
    const mutedColor = isDark ? "gray.400" : "gray.500";

    const gradient = CATEGORY_GRADIENTS[index % CATEGORY_GRADIENTS.length];
    const accent = ACCENT_COLORS[index % ACCENT_COLORS.length];
    const CategoryIcon = getCategoryIcon(category?.name);

    return (
      <Flex
        direction="column"
        cursor="pointer"
        bg={cardBg}
        borderWidth="1px"
        borderColor={borderColor}
        borderRadius="2xl"
        overflow="hidden"
        transition="all 0.22s ease"
        _hover={{
          transform: "translateY(-4px)",
          boxShadow: "md",
          borderColor: "var(--color-primary)",
        }}
        onClick={() => onClick(category)}
        role="group"
        h="full"
      >
        <Box
          h={{ base: "118px", sm: "130px", md: "145px" }}
          position="relative"
          overflow="hidden"
          bg={hasValidImage ? "gray.900" : undefined}
          style={!hasValidImage ? { background: gradient } : undefined}
        >
          {hasValidImage ? (
            <>
              <Image
                src={rawUrl}
                alt={category.name}
                w="100%"
                h="100%"
                objectFit="cover"
                transition="transform 0.35s ease"
                _groupHover={{ transform: "scale(1.06)" }}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
              />
              <Box
                position="absolute"
                inset={0}
                bgGradient="linear(to-t, blackAlpha.400, transparent)"
                pointerEvents="none"
              />
            </>
          ) : (
            <Flex
              w="100%"
              h="100%"
              align="center"
              justify="center"
              direction="column"
              gap={2}
            >
              <Flex
                w={{ base: "48px", md: "54px" }}
                h={{ base: "48px", md: "54px" }}
                rounded="2xl"
                bg="whiteAlpha.200"
                border="1px solid"
                borderColor="whiteAlpha.300"
                align="center"
                justify="center"
                color={accent}
                transition="transform 0.25s ease"
                _groupHover={{ transform: "scale(1.1)" }}
              >
                <Icon as={CategoryIcon} boxSize={{ base: 5, md: 6 }} />
              </Flex>
            </Flex>
          )}
        </Box>

        <Flex
          p={{ base: 3, md: 3.5 }}
          direction="column"
          justify="space-between"
          flex={1}
          gap={1.5}
        >
          <Text
            fontWeight="700"
            fontSize={{ base: "xs", sm: "sm" }}
            color={titleColor}
            _groupHover={{ color: "var(--color-primary)" }}
            noOfLines={2}
            minH={{ base: "32px", md: "38px" }}
            lineHeight="1.35"
          >
            {category.name}
          </Text>
          <HStack spacing={1} color={mutedColor} _groupHover={{ color: "var(--color-primary)" }}>
            <Text fontSize="11px" fontWeight="600">
              Explore
            </Text>
            <Icon as={FiArrowRight} boxSize={3} />
          </HStack>
        </Flex>
      </Flex>
    );
  }
);
CategoryGridItem.displayName = "CategoryGridItem";

// ─── Skeleton View for Category Products ─────────────────────────────────
const CategoryProductsSkeleton = memo(() => (
  <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing={{ base: 3, md: 4 }}>
    {[...Array(10)].map((_, i) => (
      <Box key={i} rounded="2xl" p={3} borderWidth="1px" borderColor="whiteAlpha.100">
        <Skeleton h="180px" rounded="xl" mb={3} />
        <Skeleton h="14px" w="75%" mb={2} />
        <Skeleton h="12px" w="45%" />
      </Box>
    ))}
  </SimpleGrid>
));
CategoryProductsSkeleton.displayName = "CategoryProductsSkeleton";

// ─── View when a specific category slug is selected ──────────────────────
const CategoryProductsView = observer(({ slug }: { slug: string }) => {
    const router = useRouter();
    const { shopStore } = stores;
    const { topCategories } = categoryStore;
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [sortBy, setSortBy] = useState<"recommended" | "price_low" | "price_high" | "rating" | "sales">("recommended");
    const [catSearch, setCatSearch] = useState("");
    const [catDropdownOpen, setCatDropdownOpen] = useState(false);
    const [catSearchResults, setCatSearchResults] = useState<any[]>([]);
    const [catSearching, setCatSearching] = useState(false);
    const catPickerRef = useRef<HTMLDivElement>(null);
    const prevFilterRef = useRef({ slug, sortBy });
    const fetchIdRef = useRef(0);
    const LIMIT = 20;

    useOutsideClick({
      ref: catPickerRef,
      handler: () => setCatDropdownOpen(false),
    });

    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const titleColor = isDark ? "white" : "gray.900";
    const mutedColor = isDark ? "gray.400" : "gray.600";
    const emptyBg = isDark ? "#111827" : "white";
    const borderColor = isDark ? "whiteAlpha.150" : "gray.200";
    const selectBg = isDark ? "#111827" : "white";
    const optionBg = isDark ? "#111827" : "#ffffff";
    const optionColor = isDark ? "#f7fafc" : "#1a202c";
    const pillBg = isDark ? "whiteAlpha.100" : "gray.100";

    useEffect(() => {
      if (!topCategories || topCategories.length === 0) {
        categoryStore.getTopCategories(20);
      }
    }, [topCategories]);

    // Real-time backend category search ONLY when user types
    useEffect(() => {
      const q = catSearch.trim();
      if (!catDropdownOpen || !q) {
        setCatSearchResults([]);
        setCatSearching(false);
        return;
      }

      let isMounted = true;
      const timer = setTimeout(async () => {
        setCatSearching(true);
        try {
          const res: any = await categoryStore.searchRootCategories(q, 1, 20);
          if (isMounted) {
            const list = Array.isArray(res?.data) ? res.data : [];
            setCatSearchResults(list);
          }
        } catch {
          if (isMounted) setCatSearchResults([]);
        } finally {
          if (isMounted) setCatSearching(false);
        }
      }, 250);

      return () => {
        isMounted = false;
        clearTimeout(timer);
      };
    }, [catSearch, catDropdownOpen]);

    useEffect(() => {
      const filterChanged =
        prevFilterRef.current.slug !== slug ||
        prevFilterRef.current.sortBy !== sortBy;
      if (filterChanged) {
        prevFilterRef.current = { slug, sortBy };
        if (page !== 1) {
          setPage(1);
          return;
        }
      }

      let isMounted = true;
      const currentFetchId = ++fetchIdRef.current;

      const fetchProducts = async () => {
        setLoading(true);
        try {
          const response: any = await shopStore.getShopProducts({
            categorySlug: slug,
            page,
            limit: LIMIT,
            ...(sortBy !== "recommended" && { sortBy }),
          });

          if (!isMounted || currentFetchId !== fetchIdRef.current) return;

          if (response?.data) {
            const list = response.data.products || [];
            const total =
              response.data.totalProducts ??
              response.data.total ??
              response.data.pagination?.total ??
              list.length;
            const pages =
              response.data.totalPages ??
              response.data.pagination?.totalPages ??
              Math.max(1, Math.ceil(total / LIMIT));
            setProducts(list);
            setTotalItems(total);
            setTotalPages(pages);
          }
        } catch {
          if (isMounted && currentFetchId === fetchIdRef.current) {
            setProducts([]);
            setTotalItems(0);
            setTotalPages(1);
          }
        } finally {
          if (isMounted && currentFetchId === fetchIdRef.current) {
            setLoading(false);
          }
        }
      };

      fetchProducts();

      return () => {
        isMounted = false;
      };
    }, [slug, page, sortBy, shopStore]);

    const handlePageChange = useCallback((nextPage: number) => {
      setPage(nextPage);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, []);

    const sortedProducts = useMemo(() => {
      if (sortBy === "recommended") return products;
      const copy = [...products];
      copy.sort((a, b) => {
        if (sortBy === "rating") {
          return (
            Number(b?.ratings?.average ?? b?.rating ?? 0) -
            Number(a?.ratings?.average ?? a?.rating ?? 0)
          );
        }
        if (sortBy === "sales") {
          return (
            Number(b?.soldCount ?? b?.sales ?? 0) -
            Number(a?.soldCount ?? a?.sales ?? 0)
          );
        }
        const getEff = (p: any) => {
          const base = Number(p?.price ?? p?.sellingPrice ?? 0);
          const disc = Number(p?.discountPrice ?? 0);
          return Number.isFinite(disc) && disc > 0 && (base <= 0 || disc < base) ? disc : base;
        };
        const pa = getEff(a);
        const pb = getEff(b);
        return sortBy === "price_low" ? pa - pb : pb - pa;
      });
      return copy;
    }, [products, sortBy]);

    const displayTitle = useMemo(() => {
      const clean = String(slug || "");
      return clean.charAt(0).toUpperCase() + clean.slice(1).replace(/-/g, " ");
    }, [slug]);

    const filteredSwitchCategories = useMemo(() => {
      if (catSearchResults.length > 0 || catSearch.trim()) {
        return catSearchResults;
      }
      return topCategories || [];
    }, [catSearchResults, topCategories, catSearch]);

    return (
      <Box pt={{ base: 3, md: 6 }} pb={{ base: 20, md: 8 }} px={{ base: 3, sm: 4, md: 6 }} minH="80vh" w="full">
        <Flex justify="space-between" align="center" mb={{ base: 2.5, md: 4 }} gap={2} flexWrap="wrap">
          <Breadcrumb
            spacing="6px"
            separator={<ChevronRightIcon color={mutedColor} />}
            fontSize="xs"
            color={mutedColor}
          >
            <BreadcrumbItem>
              <BreadcrumbLink as={NextLink} href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem>
              <BreadcrumbLink as={NextLink} href="/categories">Categories</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>
              <BreadcrumbLink color="var(--color-primary)" fontWeight="600">
                {displayTitle}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </Breadcrumb>

          <Button
            display={{ base: "none", sm: "inline-flex" }}
            size="xs"
            variant="ghost"
            leftIcon={<Icon as={FiArrowLeft} />}
            color={mutedColor}
            _hover={{ color: titleColor, bg: pillBg }}
            onClick={() => router.push("/categories")}
            rounded="full"
          >
            All Categories
          </Button>
        </Flex>

        <Flex
          justify="space-between"
          align={{ base: "stretch", md: "center" }}
          direction={{ base: "column", md: "row" }}
          gap={{ base: 3, md: 3 }}
          mb={{ base: 4, md: 5 }}
        >
          <Box>
            <HStack spacing={2.5} align="baseline" mb={0.5}>
              <Heading
                as="h1"
                fontSize={{ base: "xl", md: "2xl" }}
                fontWeight="800"
                textTransform="capitalize"
                color={titleColor}
              >
                {displayTitle}
              </Heading>
              {!loading && (
                <Text fontSize="xs" fontWeight="600" color={mutedColor}>
                  · {totalItems} {totalItems === 1 ? "item" : "items"}
                </Text>
              )}
            </HStack>
            <Text display={{ base: "none", sm: "block" }} fontSize="sm" color={mutedColor}>
              Explore verified local products in {displayTitle}
            </Text>
          </Box>

          <Flex
            direction={{ base: "column", sm: "row" }}
            align={{ base: "stretch", sm: "center" }}
            gap={2}
          >
            {topCategories && topCategories.length > 0 && (
              <Box ref={catPickerRef} position="relative" display={{ base: "none", md: "block" }} w="210px">
                <InputGroup size="sm">
                  <InputLeftElement pointerEvents="none">
                    <Icon as={FiSearch} color={mutedColor} boxSize={3.5} />
                  </InputLeftElement>
                  <Input
                    value={catDropdownOpen ? catSearch : displayTitle}
                    onFocus={() => {
                      setCatSearch("");
                      setCatDropdownOpen(true);
                    }}
                    onChange={(e) => {
                      setCatSearch(e.target.value);
                      if (!catDropdownOpen) setCatDropdownOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setCatDropdownOpen(false);
                      } else if (e.key === "Enter" && filteredSwitchCategories.length > 0) {
                        const first = filteredSwitchCategories[0];
                        const nextSlug = first.slug || first.name?.toLowerCase();
                        setCatDropdownOpen(false);
                        setCatSearch("");
                        router.push(`/categories?slug=${encodeURIComponent(nextSlug)}`);
                      }
                    }}
                    placeholder="Search category..."
                    bg={selectBg}
                    borderColor={catDropdownOpen ? "var(--color-primary)" : borderColor}
                    color={titleColor}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="600"
                    _focus={{ borderColor: "var(--color-primary)", boxShadow: "0 0 0 1px var(--color-primary)" }}
                  />
                </InputGroup>

                {catDropdownOpen && (
                  <Box
                    position="absolute"
                    top="calc(100% + 6px)"
                    left={0}
                    right={0}
                    zIndex={30}
                    bg={selectBg}
                    border="1px solid"
                    borderColor={borderColor}
                    rounded="xl"
                    boxShadow="xl"
                    maxH="250px"
                    overflowY="auto"
                    py={1}
                  >
                    {catSearching ? (
                      <Flex justify="center" align="center" py={4} gap={2}>
                        <Spinner size="xs" color="var(--color-primary)" />
                        <Text fontSize="xs" color={mutedColor}>
                          Searching...
                        </Text>
                      </Flex>
                    ) : filteredSwitchCategories.length > 0 ? (
                      filteredSwitchCategories.map((cat: any) => {
                        const catSlug = cat.slug || cat.name?.toLowerCase();
                        const isActive = catSlug === slug;
                        return (
                          <Flex
                            key={cat._id || catSlug}
                            px={3}
                            py={2}
                            align="center"
                            justify="space-between"
                            cursor="pointer"
                            fontSize="xs"
                            fontWeight={isActive ? "700" : "500"}
                            color={isActive ? "var(--color-primary)" : titleColor}
                            bg={isActive ? "var(--color-primary-soft)" : "transparent"}
                            _hover={{ bg: pillBg }}
                            onClick={() => {
                              setCatDropdownOpen(false);
                              setCatSearch("");
                              router.push(`/categories?slug=${encodeURIComponent(catSlug)}`);
                            }}
                          >
                            <Text noOfLines={1}>{cat.name}</Text>
                            {isActive && <Icon as={FiCheck} boxSize={3.5} color="var(--color-primary)" />}
                          </Flex>
                        );
                      })
                    ) : (
                      <Text px={3} py={2.5} fontSize="xs" color={mutedColor}>
                        No category found
                      </Text>
                    )}
                  </Box>
                )}
              </Box>
            )}

            {!loading && sortedProducts.length > 0 && (
              <HStack spacing={2} w={{ base: "full", sm: "auto" }}>
                <Select
                  size="sm"
                  value={sortBy}
                  isDisabled={sortedProducts.length <= 1}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  bg={selectBg}
                  borderColor={borderColor}
                  color={titleColor}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="600"
                  flex={{ base: 1, sm: "none" }}
                  w={{ base: "auto", sm: "175px" }}
                  sx={{
                    option: {
                      background: optionBg,
                      color: optionColor,
                    },
                  }}
                  _focus={{ borderColor: "var(--color-primary)", boxShadow: "none" }}
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="sales">Best Selling</option>
                </Select>

                <Button
                  size="sm"
                  variant="outline"
                  borderColor={borderColor}
                  color={titleColor}
                  leftIcon={<Icon as={FiSliders} />}
                  onClick={() => router.push(`/products?category=${encodeURIComponent(slug)}`)}
                  rounded="full"
                  fontSize="xs"
                  flexShrink={0}
                  px={{ base: 3.5, md: 4 }}
                  _hover={{ borderColor: "var(--color-primary)", color: "var(--color-primary)" }}
                >
                  Filters
                </Button>
              </HStack>
            )}
          </Flex>
        </Flex>

        {loading ? (
          <CategoryProductsSkeleton />
        ) : sortedProducts.length > 0 ? (
          <>
            <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5, "2xl": 6 }} spacing={{ base: 3, md: 4 }}>
              {sortedProducts.map((product, idx) => (
                <ProductCard key={product._id || idx} product={product} i={idx} />
              ))}
            </SimpleGrid>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <Flex
                justify="center"
                align="center"
                gap={2}
                mt={8}
                pt={5}
                borderTop="1px solid"
                borderColor={borderColor}
                flexWrap="wrap"
              >
                <Button
                  size="sm"
                  variant="outline"
                  borderColor={borderColor}
                  color={titleColor}
                  rounded="full"
                  leftIcon={<Icon as={FiChevronLeft} />}
                  isDisabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  _hover={{ borderColor: "var(--color-primary)", color: "var(--color-primary)" }}
                >
                  Prev
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    rounded="full"
                    minW="34px"
                    bg={p === page ? "var(--color-primary)" : "transparent"}
                    color={p === page ? "white" : titleColor}
                    border="1px solid"
                    borderColor={p === page ? "var(--color-primary)" : borderColor}
                    _hover={{ borderColor: "var(--color-primary)", color: p === page ? "white" : "var(--color-primary)" }}
                    onClick={() => handlePageChange(p)}
                  >
                    {p}
                  </Button>
                ))}

                <Button
                  size="sm"
                  variant="outline"
                  borderColor={borderColor}
                  color={titleColor}
                  rounded="full"
                  rightIcon={<Icon as={FiChevronRight} />}
                  isDisabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  _hover={{ borderColor: "var(--color-primary)", color: "var(--color-primary)" }}
                >
                  Next
                </Button>
              </Flex>
            )}
          </>
        ) : (
          <Flex
            direction="column"
            align="center"
            justify="center"
            bg={emptyBg}
            p={{ base: 8, md: 12 }}
            borderRadius="2xl"
            border="1px dashed"
            borderColor={borderColor}
            textAlign="center"
            gap={3}
          >
            <Text fontSize="sm" fontWeight="600" color={mutedColor} textAlign="center">
              No products found in this category.
            </Text>
            <Button
              size="sm"
              bg="var(--color-primary)"
              color="white"
              rounded="full"
              _hover={{ opacity: 0.9 }}
              onClick={() => router.push("/categories")}
            >
              Browse All Categories
            </Button>
          </Flex>
        )}
      </Box>
    );
  });
CategoryProductsView.displayName = "CategoryProductsView";

// ─── View when no slug is provided - shows all categories ────────────────
const AllCategoriesView = observer(() => {
    const router = useRouter();
    const { topCategories, topLoading } = categoryStore;
    const [searchQuery, setSearchQuery] = useState("");
    const [searchedCategories, setSearchedCategories] = useState<any[] | null>(null);
    const [searching, setSearching] = useState(false);

    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const titleColor = isDark ? "white" : "gray.900";
    const mutedColor = isDark ? "gray.400" : "gray.600";
    const inputBg = isDark ? "#111827" : "white";
    const borderColor = isDark ? "whiteAlpha.150" : "gray.200";
    const emptyBg = isDark ? "#111827" : "white";

    useEffect(() => {
      categoryStore.getTopCategories(50);
    }, []);

    // Real-time backend search on typing
    useEffect(() => {
      const q = searchQuery.trim();
      if (!q) {
        setSearchedCategories(null);
        setSearching(false);
        return;
      }

      let isMounted = true;
      const timer = setTimeout(async () => {
        setSearching(true);
        try {
          const res: any = await categoryStore.searchRootCategories(q, 1, 50);
          if (isMounted) {
            setSearchedCategories(Array.isArray(res?.data) ? res.data : []);
          }
        } catch {
          if (isMounted) setSearchedCategories([]);
        } finally {
          if (isMounted) setSearching(false);
        }
      }, 300);

      return () => {
        isMounted = false;
        clearTimeout(timer);
      };
    }, [searchQuery]);

    const filteredCategories = searchedCategories !== null ? searchedCategories : topCategories || [];
    const categories = topCategories;
    const loading = (topLoading && (!topCategories || topCategories.length === 0)) || searching;

    const handleCategoryClick = useCallback(
      (category: any) => {
        router.push(
          `/categories?slug=${category.slug || category.name.toLowerCase()}`
        );
      },
      [router]
    );

    return (
      <Box py={{ base: 4, md: 6 }} px={{ base: 3, sm: 4, md: 6 }} minH="80vh" w="full">
        {/* Breadcrumb */}
        <Breadcrumb
          spacing="6px"
          separator={<ChevronRightIcon color={mutedColor} />}
          mb={{ base: 2.5, md: 4 }}
          fontSize="xs"
          color={mutedColor}
        >
          <BreadcrumbItem>
            <BreadcrumbLink as={NextLink} href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink color="var(--color-primary)" fontWeight="600">
              Categories
            </BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        {/* Clean Header + Desktop Search */}
        <Flex
          justify="space-between"
          align={{ base: "center", md: "flex-end" }}
          direction={{ base: "row", md: "row" }}
          gap={3}
          mb={{ base: 4, md: 5 }}
        >
          <Box>
            <HStack spacing={2.5} align="baseline">
              <Heading
                as="h1"
                fontSize={{ base: "xl", md: "2xl" }}
                fontWeight="800"
                color={titleColor}
              >
                All Categories
              </Heading>
              {categories?.length > 0 && (
                <Text fontSize="xs" fontWeight="600" color={mutedColor}>
                  · {categories.length}
                </Text>
              )}
            </HStack>
            <Text display={{ base: "none", md: "block" }} fontSize="sm" color={mutedColor} mt={0.5}>
              Pick a category to explore products from verified local shops
            </Text>
          </Box>

          <InputGroup display={{ base: "none", md: "block" }} maxW="280px" size="sm">
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color={mutedColor} boxSize={3.5} />
            </InputLeftElement>
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories..."
              bg={inputBg}
              borderColor={borderColor}
              color={titleColor}
              rounded="full"
              _focus={{
                borderColor: "var(--color-primary)",
                boxShadow: "0 0 0 1px var(--color-primary)",
              }}
            />
          </InputGroup>
        </Flex>

        {/* Categories Grid */}
        {loading && (!categories || categories.length === 0) ? (
          <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }} spacing={{ base: 3, md: 4 }}>
            {[...Array(12)].map((_, i) => (
              <Box key={i} rounded="2xl" p={2} borderWidth="1px" borderColor={borderColor}>
                <Skeleton h={{ base: "118px", md: "145px" }} rounded="xl" mb={3} />
                <Skeleton h="14px" w="70%" mx="auto" />
              </Box>
            ))}
          </SimpleGrid>
        ) : filteredCategories.length > 0 ? (
          <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }} spacing={{ base: 3, md: 4 }}>
            {filteredCategories.map((category: any, index: number) => (
              <CategoryGridItem
                key={category._id || index}
                category={category}
                index={index}
                onClick={handleCategoryClick}
              />
            ))}
          </SimpleGrid>
        ) : (
          <Flex
            direction="column"
            align="center"
            justify="center"
            bg={emptyBg}
            p={12}
            borderRadius="2xl"
            border="1px dashed"
            borderColor={borderColor}
            gap={3}
          >
            <VStack spacing={1}>
              <Text fontSize="md" fontWeight="600" color={titleColor}>
                No matching categories found
              </Text>
              <Text fontSize="xs" color={mutedColor}>
                Try searching with a different keyword
              </Text>
            </VStack>
            {searchQuery && (
              <Button
                size="xs"
                variant="outline"
                rounded="full"
                onClick={() => setSearchQuery("")}
              >
                Clear Search
              </Button>
            )}
          </Flex>
        )}
      </Box>
    );
  });
AllCategoriesView.displayName = "AllCategoriesView";

const CategoryClient = memo(() => {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");

  if (slug) {
    return <CategoryProductsView slug={slug} />;
  }

  return <AllCategoriesView />;
});

CategoryClient.displayName = "CategoryClient";

export default CategoryClient;

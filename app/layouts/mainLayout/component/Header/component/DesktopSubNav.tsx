"use client";

import {
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  useColorMode,
} from "@chakra-ui/react";
import { usePathname, useRouter } from "next/navigation";
import React, { memo, useCallback, useEffect, useState } from "react";
import { FiGrid, FiTrendingUp } from "react-icons/fi";
import NavItemsLayout from "./NavItemsLayout";

const QuickLinks = [
  { label: "Today's Deals", path: "/products?sort=deals" },
  { label: "New Arrivals", path: "/products?sort=newest" },
  { label: "Top Rated", path: "/products?sort=top-rated" },
  { label: "Local Sellers", path: "/shops" },
  { label: "Home Services", path: "/services" },
];

export const DesktopSubNav: React.FC = memo(() => {
  const router = useRouter();
  const pathname = usePathname();
  const [currentSearch, setCurrentSearch] = useState("");

  useEffect(() => {
    setCurrentSearch(typeof window !== "undefined" ? window.location.search : "");
  }, [pathname]);
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";

  const subNavBg = isDark ? "rgba(15, 23, 42, 0.72)" : "white";
  const subNavBorder = isDark ? "whiteAlpha.100" : "gray.100";
  const subNavDivider = isDark ? "whiteAlpha.200" : "gray.200";
  const subNavText = isDark ? "gray.200" : "gray.700";
  const activeColor = "var(--color-primary-text)";
  const activeBg = "var(--color-primary-soft)";
  const hoverBg = isDark ? "whiteAlpha.100" : "gray.100";
  const allCatBg = isDark ? "#7C3AED" : "#5B21B6";
  const allCatHoverBg = isDark ? "#6D28D9" : "#4C1D95";

  const handleCategories = useCallback(() => router.push("/categories"), [router]);
  const handleTrending = useCallback(() => router.push("/products?sort=trending"), [router]);

  if (pathname === "/shop" || pathname?.startsWith("/shop/")) {
    return null;
  }

  return (
    <Box
      display={{ base: "none", md: "block" }}
      bg={subNavBg}
      borderTop="1px solid"
      borderColor={subNavBorder}
      py={1.5}
    >
      <Flex w="full" px={6} align="center" justify="space-between" gap={4}>
        <HStack spacing={2} overflowX="auto" className="no-scrollbar" py={0.5}>
          <Button
            size="xs"
            h="28px"
            bg={allCatBg}
            color="white"
            fontWeight="700"
            leftIcon={<FiGrid />}
            onClick={handleCategories}
            _hover={{
              bg: allCatHoverBg,
            }}
            transition="all 0.2s ease"
            borderRadius="md"
            px={3}
            flexShrink={0}
          >
            All Categories
          </Button>

          <Divider orientation="vertical" h="16px" borderColor={subNavDivider} />

          <Box flexShrink={0}>
            <NavItemsLayout />
          </Box>

          <Divider orientation="vertical" h="16px" borderColor={subNavDivider} />

          {QuickLinks.map((item) => {
            const [itemPath, itemQuery] = item.path.split("?");
            const isItemActive = (() => {
              if (pathname !== itemPath) return false;
              if (!itemQuery) return true;
              const curParams = new URLSearchParams(currentSearch);
              const tgtParams = new URLSearchParams(itemQuery);
              let allMatch = true;
              tgtParams.forEach((val, key) => {
                if (curParams.get(key) !== val) allMatch = false;
              });
              return allMatch;
            })();
            return (
              <Button
                key={item.label}
                size="xs"
                h="28px"
                variant="ghost"
                bg={isItemActive ? activeBg : "transparent"}
                color={isItemActive ? activeColor : subNavText}
                fontWeight={isItemActive ? "700" : "500"}
                onClick={() => router.push(item.path)}
                _hover={{ bg: hoverBg, color: activeColor }}
                borderRadius="md"
                px={2.5}
                flexShrink={0}
              >
                {item.label}
              </Button>
            );
          })}
        </HStack>

        <Button
          size="xs"
          h="28px"
          variant="ghost"
          color={subNavText}
          leftIcon={<FiTrendingUp />}
          onClick={handleTrending}
          borderRadius="md"
          px={2.5}
          fontWeight="600"
          flexShrink={0}
          _hover={{ bg: hoverBg, color: activeColor }}
        >
          Trending
        </Button>
      </Flex>
    </Box>
  );
});
DesktopSubNav.displayName = "DesktopSubNav";

export default DesktopSubNav;


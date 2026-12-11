"use client";

import {
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { FiGrid, FiTrendingUp } from "react-icons/fi";
import NavItemsLayout from "./NavItemsLayout";

const QuickLinks = [
  { label: "Today's Deals", path: "/deals" },
  { label: "New Arrivals", path: "/new-arrivals" },
  { label: "Top Rated", path: "/top-rated" },
  { label: "Local Sellers", path: "/sellers" },
];

export const DesktopSubNav: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();

  const subNavBg = useColorModeValue("white", "rgba(15, 23, 42, 0.72)");
  const subNavBorder = useColorModeValue("gray.100", "whiteAlpha.100");
  const subNavDivider = useColorModeValue("gray.200", "whiteAlpha.200");
  const subNavText = useColorModeValue("gray.700", "gray.200");
  const activeColor = "var(--color-primary-text)";
  const activeBg = "var(--color-primary-soft)";
  const hoverBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const allCatBg = useColorModeValue("#5B21B6", "#7C3AED");
  const allCatHoverBg = useColorModeValue("#4C1D95", "#6D28D9");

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
            onClick={() => router.push("/categories")}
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
            const isItemActive = pathname === item.path;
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
          onClick={() => router.push("/trending")}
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
};

export default DesktopSubNav;


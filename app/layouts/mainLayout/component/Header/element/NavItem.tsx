"use client";

import { ChevronDownIcon } from "@chakra-ui/icons";
import {
  Box,
  Collapse,
  Flex,
  Icon,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Portal,
  SimpleGrid,
  Text,
  useBreakpointValue,
  useColorMode,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { usePathname, useRouter } from "next/navigation";
import React, { memo, useCallback, useEffect, useState } from "react";
import {
  FiArrowRight,
  FiAward,
  FiBox,
  FiCpu,
  FiGlobe,
  FiGrid,
  FiHeart,
  FiHome,
  FiMapPin,
  FiShoppingBag,
  FiSmile,
  FiTruck,
} from "react-icons/fi";

function getNavChildMeta(title: string) {
  const t = title.toLowerCase();
  if (t.includes("electron")) return { icon: FiCpu, color: "#3B82F6", bg: "rgba(59, 130, 246, 0.14)", sub: "Gadgets & tech" };
  if (t.includes("cloth")) return { icon: FiShoppingBag, color: "#FF3F6C", bg: "rgba(255, 63, 108, 0.14)", sub: "Fashion & wear" };
  if (t.includes("home") || t.includes("garden")) return { icon: FiHome, color: "#10B981", bg: "rgba(16, 185, 129, 0.14)", sub: "Decor & living" };
  if (t.includes("sport")) return { icon: FiAward, color: "#F59E0B", bg: "rgba(245, 158, 11, 0.14)", sub: "Gear & fitness" };
  if (t.includes("toy")) return { icon: FiSmile, color: "#EC4899", bg: "rgba(236, 72, 153, 0.14)", sub: "Kids & fun" };
  if (t.includes("health") || t.includes("beauty")) return { icon: FiHeart, color: "#A855F7", bg: "rgba(168, 85, 247, 0.14)", sub: "Care & wellness" };
  if (t.includes("auto")) return { icon: FiTruck, color: "#06B6D4", bg: "rgba(6, 182, 212, 0.14)", sub: "Parts & gear" };
  if (t.includes("local")) return { icon: FiMapPin, color: "#10B981", bg: "rgba(16, 185, 129, 0.14)", sub: "Near your area" };
  if (t.includes("online")) return { icon: FiGlobe, color: "#3B82F6", bg: "rgba(59, 130, 246, 0.14)", sub: "All verified stores" };
  if (t.includes("all")) return { icon: FiGrid, color: "#2563EB", bg: "rgba(37, 99, 235, 0.14)", sub: "Full directory" };
  return { icon: FiBox, color: "#6366F1", bg: "rgba(99, 102, 241, 0.14)", sub: "Explore more" };
}

interface NavItemProps {
  item: {
    title: string;
    link: string;
    children?: { title: string; link: string }[];
  };
  onClose: () => void;
}

const NavItem: React.FC<NavItemProps> = memo(({ item, onClose }) => {
  const router = useRouter();
  const pathname = usePathname();
  const hasChildren = Boolean(item.children?.length);

  // Separate disclosure for mobile accordion
  const { isOpen, onToggle } = useDisclosure();
  const [mounted, setMounted] = useState(false);
  const rawIsMobile = useBreakpointValue({ base: true, md: false });
  const isMobile = mounted ? Boolean(rawIsMobile) : false;
  const [currentSearch, setCurrentSearch] = useState("");

  useEffect(() => {
    setMounted(true);
    setCurrentSearch(typeof window !== "undefined" ? window.location.search : "");
  }, [pathname]);

  const matchesLink = (targetLink?: string) => {
    if (!targetLink) return false;
    const [targetPath, targetQuery] = targetLink.split("?");
    if (pathname !== targetPath) return false;
    if (!targetQuery) return true;
    const curParams = new URLSearchParams(currentSearch);
    const tgtParams = new URLSearchParams(targetQuery);
    let allMatch = true;
    tgtParams.forEach((val, key) => {
      if (curParams.get(key) !== val) allMatch = false;
    });
    return allMatch;
  };

  const isActive =
    matchesLink(item.link) ||
    item.children?.some((child) => matchesLink(child.link));

  // Single ColorMode subscription instead of 6 useColorModeValue hooks per NavItem
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const activeBg = "var(--color-primary-soft)";
  const activeColor = "var(--color-primary)";
  const inactiveColor = isDark ? "gray.300" : "gray.600";
  const activeGlow = "none";
  const hoverBg = isDark ? "whiteAlpha.100" : "blackAlpha.50";
  const popoverBg = isDark ? "#0F172A" : "white";
  const popoverBorder = isDark ? "whiteAlpha.150" : "gray.200";
  const popoverHeaderColor = isDark ? "gray.400" : "gray.500";
  const itemActiveBg = "var(--color-primary-soft)";
  const cardHoverBg = isDark ? "whiteAlpha.100" : "gray.50";
  const titleTextColor = isDark ? "gray.100" : "gray.800";

  const handleNavigate = useCallback((link: string) => {
    router.push(link);
    onClose();
  }, [onClose, router]);

  // 1. Mobile View: Clean Collapsible Accordion inside the Drawer
  if (isMobile) {
    return (
      <Box w="full">
        <Flex
          as="button"
          w="full"
          align="center"
          justify="space-between"
          py={2}
          px={3}
          borderRadius="lg"
          bg={isActive ? itemActiveBg : "transparent"}
          color={isActive ? activeColor : inactiveColor}
          boxShadow={isActive ? activeGlow : "none"}
          _hover={{ bg: hoverBg, color: activeColor }}
          _active={{ bg: hoverBg }}
          transition="all 0.15s ease"
          onClick={() => {
            if (hasChildren) {
              onToggle();
            } else {
              handleNavigate(item.link);
            }
          }}
        >
          <Text
            fontSize="sm"
            fontWeight={isActive ? "600" : "500"}
            noOfLines={1}
          >
            {item.title}
          </Text>

          {hasChildren && (
            <ChevronDownIcon
              boxSize={4}
              color={isActive ? activeColor : "gray.400"}
              transform={isOpen ? "rotate(180deg)" : "rotate(0deg)"}
              transition="transform 0.2s ease"
            />
          )}
        </Flex>

        {hasChildren && (
          <Collapse in={isOpen} animateOpacity>
            <VStack
              align="stretch"
              spacing={0.5}
              pl={3}
              ml={3}
              mt={0.5}
              mb={1}
              borderLeft="1.5px solid"
              borderColor={popoverBorder}
            >
              {item.children!.map((child) => {
                const isChildActive = pathname === child.link;
                return (
                  <Flex
                    as="button"
                    key={child.title}
                    align="center"
                    py={1.5}
                    px={2.5}
                    borderRadius="md"
                    fontSize="xs"
                    fontWeight={isChildActive ? "600" : "500"}
                    color={isChildActive ? activeColor : inactiveColor}
                    bg={isChildActive ? itemActiveBg : "transparent"}
                    boxShadow={isChildActive ? activeGlow : "none"}
                    _hover={{ bg: hoverBg, color: activeColor }}
                    textAlign="left"
                    transition="all 0.15s ease"
                    onClick={() => handleNavigate(child.link)}
                  >
                    <Text noOfLines={1}>{child.title}</Text>
                  </Flex>
                );
              })}
            </VStack>
          </Collapse>
        )}
      </Box>
    );
  }

  // 2. Desktop View: Compact Pill Button + Hover Popover Menu
  return (
    <Popover trigger="hover" placement="bottom-start" gutter={6} isLazy>
      <PopoverTrigger>
        <Flex
          as="button"
          align="center"
          gap={1}
          px={3}
          py={1}
          cursor="pointer"
          position="relative"
          role="group"
          borderRadius="full"
          bg={isActive ? activeBg : "transparent"}
          color={isActive ? activeColor : inactiveColor}
          _hover={{
            bg: isActive ? activeBg : hoverBg,
            color: activeColor,
          }}
          transition="all 0.15s ease"
          whiteSpace="nowrap"
          onClick={() => {
            if (!hasChildren) {
              handleNavigate(item.link);
            }
          }}
        >
          <Text fontSize="sm" fontWeight={isActive ? "600" : "500"}>
            {item.title}
          </Text>

          {hasChildren && (
            <ChevronDownIcon
              boxSize={3.5}
              color={isActive ? activeColor : "gray.400"}
              transition="transform 0.2s ease, color 0.2s ease"
              _groupHover={{
                transform: "rotate(180deg)",
                color: activeColor,
              }}
            />
          )}
        </Flex>
      </PopoverTrigger>

      {hasChildren && (
        <Portal>
          <PopoverContent
            w={item.children!.length > 4 ? "400px" : "260px"}
            bg={popoverBg}
            borderRadius="xl"
            boxShadow="0 16px 36px -10px rgba(15, 23, 42, 0.18)"
            border="1px solid"
            borderColor={popoverBorder}
            overflow="hidden"
            _focus={{ outline: "none" }}
            zIndex="1500"
          >
            <PopoverBody p={3}>
              <Text
                fontSize="10px"
                fontWeight="800"
                textTransform="uppercase"
                letterSpacing="0.12em"
                color={popoverHeaderColor}
                px={2}
                pb={2.5}
              >
                Explore {item.title}
              </Text>

              <SimpleGrid
                columns={item.children!.length > 4 ? 2 : 1}
                spacing={2}
              >
                {item.children!
                  .filter((c) => !c.title.toLowerCase().includes("show all"))
                  .map((child) => {
                    const isChildActive = pathname === child.link;
                    const meta = getNavChildMeta(child.title);
                    const ChildIcon = meta.icon;
                    return (
                      <Flex
                        as="button"
                        key={child.title}
                        align="center"
                        gap={2.5}
                        px={2.5}
                        py={2}
                        cursor="pointer"
                        borderRadius="xl"
                        border="1px solid"
                        borderColor={isChildActive ? "rgba(37, 99, 235, 0.35)" : "transparent"}
                        bg={isChildActive ? itemActiveBg : "transparent"}
                        role="group"
                        transition="all 0.18s ease"
                        _hover={{
                          bg: cardHoverBg,
                          borderColor: popoverBorder,
                          transform: "translateY(-1px)",
                          boxShadow: "xs",
                        }}
                        textAlign="left"
                        onClick={() => handleNavigate(child.link)}
                      >
                        <Flex
                          w="34px"
                          h="34px"
                          rounded="xl"
                          bg={meta.bg}
                          color={meta.color}
                          align="center"
                          justify="center"
                          flexShrink={0}
                          transition="transform 0.18s ease"
                          _groupHover={{ transform: "scale(1.1)" }}
                        >
                          <Icon as={ChildIcon} boxSize={4} />
                        </Flex>
                        <Box minW={0} flex={1}>
                          <Text
                            fontSize="xs"
                            fontWeight="700"
                            color={isChildActive ? activeColor : titleTextColor}
                            _groupHover={{ color: activeColor }}
                            noOfLines={1}
                            lineHeight="1.25"
                          >
                            {child.title}
                          </Text>
                          <Text
                            fontSize="10px"
                            color={popoverHeaderColor}
                            noOfLines={1}
                            lineHeight="1.2"
                          >
                            {meta.sub}
                          </Text>
                        </Box>
                      </Flex>
                    );
                  })}
              </SimpleGrid>

              {item.children!.some((c) => c.title.toLowerCase().includes("show all")) && (
                <Flex
                  as="button"
                  w="full"
                  mt={2.5}
                  py={2}
                  px={3}
                  rounded="xl"
                  bg={itemActiveBg}
                  align="center"
                  justify="space-between"
                  fontSize="xs"
                  fontWeight="700"
                  color={activeColor}
                  cursor="pointer"
                  transition="all 0.15s ease"
                  _hover={{ opacity: 0.9, transform: "translateY(-1px)" }}
                  onClick={() => handleNavigate(item.link)}
                >
                  <Text>View All {item.title}</Text>
                  <Icon as={FiArrowRight} boxSize={3.5} />
                </Flex>
              )}
            </PopoverBody>
          </PopoverContent>
        </Portal>
      )}
    </Popover>
  );
});
NavItem.displayName = "NavItem";

export default NavItem;
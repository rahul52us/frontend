"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { FaWhatsapp } from "react-icons/fa";
import {
  FiChevronRight,
  FiGrid,
  FiHeart,
  FiHelpCircle,
  FiHome,
  FiInfo,
  FiLogOut,
  FiMapPin,
  FiShoppingBag,
  FiShoppingCart,
  FiTool,
  FiTrendingUp,
  FiUser,
  FiX,
} from "react-icons/fi";
import { ThemeModeSwitcher } from "../../../../../theme/ThemeModeSwitcher";
import { SUPPORT_CHAT_URL } from "../../../../../component/common/whatsApp/whatsAppButton";
import RoleSwitch from "../../../../../component/mobile/RoleSwitch";
import HeroNavButton from "./HeroNavButton";
import QuickAction from "./QuickAction";

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  user: any;
  userAvatar: string;
  cartTotalItems: number;
  onCartOpen: () => void;
  onWishlistOpen: () => void;
  onLogout: () => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  isOpen,
  onClose,
  isAuthenticated,
  user,
  userAvatar,
  cartTotalItems,
  onCartOpen,
  onWishlistOpen,
  onLogout,
}) => {
  const router = useRouter();
  const pathname = usePathname();

  const drawerBg = useColorModeValue("white", "var(--color-surface)");
  const drawerHeaderBg = useColorModeValue("gray.50", "var(--color-surface-alt)");
  const drawerFooterBg = useColorModeValue("gray.50", "var(--color-surface-alt)");
  const drawerBorder = useColorModeValue("gray.100", "var(--color-border)");
  const drawerTextColor = useColorModeValue("gray.800", "var(--color-text-primary)");
  const drawerMutedColor = useColorModeValue("gray.500", "var(--color-text-muted)");
  const tileBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const tileHoverBg = useColorModeValue("purple.50", "whiteAlpha.100");

  const greetingName = user?.name?.split(" ")[0] || "There";

  const dashboardLabel =
    user?.type === "superAdmin" || user?.type === "admin"
      ? "Admin Dashboard"
      : user?.type === "seller"
      ? "Seller Dashboard"
      : "My Dashboard";

  const accountTiles = [
    {
      label: "Cart",
      icon: FiShoppingCart,
      color: "#7C3AED",
      bg: "rgba(124, 58, 237, 0.12)",
      badge: cartTotalItems > 0 ? cartTotalItems : null,
      onClick: () => {
        onClose();
        onCartOpen();
      },
    },
    {
      label: "Wishlist",
      icon: FiHeart,
      color: "#EF4444",
      bg: "rgba(239, 68, 68, 0.12)",
      badge: null,
      onClick: () => {
        onClose();
        onWishlistOpen();
      },
    },
    {
      label: "Home Services",
      icon: FiTool,
      color: "#0D9488",
      bg: "rgba(13, 148, 136, 0.12)",
      badge: null,
      onClick: () => {
        onClose();
        router.push("/services");
      },
    },
    ...(isAuthenticated
      ? [
          {
            label: "My Orders",
            icon: FiShoppingBag,
            color: "#2563EB",
            bg: "rgba(37, 99, 235, 0.12)",
            badge: null,
            onClick: () => {
              onClose();
              router.push("/account?tab=orders");
            },
          },
          {
            label: "Addresses",
            icon: FiMapPin,
            color: "#10B981",
            bg: "rgba(16, 185, 129, 0.12)",
            badge: null,
            onClick: () => {
              onClose();
              router.push("/account?tab=addresses");
            },
          },
        ]
      : []),
  ];

  return (
    <Drawer isOpen={isOpen} placement="left" onClose={onClose} size={{ base: "full", sm: "sm" }}>
      <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.500" />
      <DrawerContent
        borderRightRadius={{ base: 0, sm: "2xl" }}
        overflow="hidden"
        bg={drawerBg}
        color={drawerTextColor}
        h="100dvh"
        maxH="100dvh"
        mt={0}
        pt={0}
        pb={0}
      >
        {/* Drawer Header matching CustomDrawer style */}
        <DrawerHeader
          bg={drawerBg}
          borderBottom="1px solid"
          borderColor={drawerBorder}
          pt={{ base: 2.5, md: 4 }}
          pb={2.5}
          px={4}
        >
          <Flex align="center" justify="space-between" gap={3}>
            <Flex
              align="center"
              gap={3}
              flex={1}
              minW={0}
              cursor={isAuthenticated ? "pointer" : "default"}
              onClick={() => {
                if (!isAuthenticated) return;
                onClose();
                router.push("/account");
              }}
            >
              <Avatar
                boxSize="40px"
                borderRadius="12px"
                name={isAuthenticated ? user?.name : undefined}
                src={isAuthenticated ? userAvatar : undefined}
                bg="purple.600"
                color="white"
                icon={!isAuthenticated ? <FiUser color="white" /> : undefined}
                flexShrink={0}
              />
              <Box overflow="hidden" flex={1}>
                <HStack spacing={2}>
                  <Text fontSize="md" fontWeight="700" color={drawerTextColor} noOfLines={1} letterSpacing="-0.01em">
                    {isAuthenticated ? `Hi, ${greetingName}` : "Welcome"}
                  </Text>
                  {isAuthenticated && user?.type && (
                    <Badge colorScheme="purple" borderRadius="full" fontSize="9px" px={2} textTransform="capitalize">
                      {user.type === "user" ? "Buyer" : user.type}
                    </Badge>
                  )}
                </HStack>
                <Text fontSize="xs" color={drawerMutedColor} fontWeight="400" noOfLines={1}>
                  {isAuthenticated
                    ? user?.email || user?.phone || "View your profile & orders"
                    : "Sign in for orders & offers"}
                </Text>
              </Box>
            </Flex>

            <IconButton
              aria-label="Close menu"
              icon={<FiX size={16} />}
              size="sm"
              w="34px"
              h="34px"
              minW="34px"
              borderRadius="10px"
              variant="outline"
              borderColor={drawerBorder}
              color={drawerMutedColor}
              bg="transparent"
              _hover={{ bg: tileBg, color: drawerTextColor }}
              onClick={onClose}
            />
          </Flex>

          {!isAuthenticated && (
            <Box mt={3} onClick={onClose}>
              <HeroNavButton />
            </Box>
          )}
        </DrawerHeader>

        {/* Drawer Body */}
        <DrawerBody px={4} py={3}>
          <VStack align="stretch" spacing={3}>
            <RoleSwitch onSwitch={onClose} />

            {/* Quick Account Grid (2x2 easy-to-tap tiles) */}
            <Box>
              <Text
                px={1}
                mb={2.5}
                fontSize="11px"
                fontWeight="800"
                color={drawerMutedColor}
                textTransform="uppercase"
                letterSpacing="wider"
              >
                Quick Access
              </Text>
              <SimpleGrid columns={2} spacing={2.5}>
                {accountTiles.map((tile) => (
                  <Flex
                    key={tile.label}
                    as="button"
                    type="button"
                    align="center"
                    justify="space-between"
                    p={3}
                    borderRadius="16px"
                    bg={tileBg}
                    border="1px solid"
                    borderColor={drawerBorder}
                    transition="all 0.16s ease"
                    _hover={{ bg: tileHoverBg }}
                    _active={{ transform: "scale(0.98)" }}
                    onClick={tile.onClick}
                  >
                    <HStack spacing={2.5}>
                      <Flex
                        w="34px"
                        h="34px"
                        borderRadius="10px"
                        bg={tile.bg}
                        color={tile.color}
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={tile.icon} boxSize={4} />
                      </Flex>
                      <Text fontSize="xs" fontWeight="700" color={drawerTextColor}>
                        {tile.label}
                      </Text>
                    </HStack>
                    {tile.badge !== null && (
                      <Badge colorScheme="purple" borderRadius="full" px={2} fontSize="10px">
                        {tile.badge}
                      </Badge>
                    )}
                  </Flex>
                ))}
              </SimpleGrid>

              {isAuthenticated && (
                <Flex
                  as="button"
                  type="button"
                  mt={2.5}
                  w="full"
                  px={4}
                  py={3}
                  borderRadius="16px"
                  bgGradient="linear(to-r, purple.600, brand.500)"
                  color="white"
                  align="center"
                  justify="space-between"
                  boxShadow="0 6px 18px rgba(124, 58, 237, 0.25)"
                  _active={{ transform: "scale(0.99)" }}
                  onClick={() => {
                    onClose();
                    router.push("/dashboard");
                  }}
                >
                  <HStack spacing={3}>
                    <Flex
                      w="34px"
                      h="34px"
                      borderRadius="10px"
                      bg="whiteAlpha.200"
                      align="center"
                      justify="center"
                    >
                      <Icon as={FiGrid} boxSize={4} />
                    </Flex>
                    <Box textAlign="left">
                      <Text fontSize="xs" fontWeight="800">
                        Open {dashboardLabel}
                      </Text>
                      <Text fontSize="10px" color="whiteAlpha.800">
                        Manage orders, products & coupons
                      </Text>
                    </Box>
                  </HStack>
                  <Icon as={FiChevronRight} boxSize={4} />
                </Flex>
              )}
            </Box>

            {/* Explore Section - Grouped Card */}
            <Box>
              <Text
                px={1}
                mb={2}
                fontSize="11px"
                fontWeight="800"
                color={drawerMutedColor}
                textTransform="uppercase"
                letterSpacing="wider"
              >
                Explore Store
              </Text>
              <Box
                borderRadius="16px"
                bg={tileBg}
                border="1px solid"
                borderColor={drawerBorder}
                overflow="hidden"
              >
                {[
                  {
                    icon: FiHome,
                    label: "Home",
                    href: "/",
                    color: "#7C3AED",
                    bg: "rgba(124, 58, 237, 0.12)",
                  },
                  {
                    icon: FiGrid,
                    label: "All Categories",
                    href: "/categories",
                    color: "#EC4899",
                    bg: "rgba(236, 72, 153, 0.12)",
                  },
                  {
                    icon: FiTrendingUp,
                    label: "Trending Deals",
                    href: "/products?sort=trending",
                    color: "#F59E0B",
                    bg: "rgba(245, 158, 11, 0.14)",
                  },
                  {
                    icon: FiShoppingBag,
                    label: "Local Shops",
                    href: "/shops",
                    color: "#3B82F6",
                    bg: "rgba(59, 130, 246, 0.12)",
                  },
                  {
                    icon: FiInfo,
                    label: "About Us",
                    href: "/about",
                    color: "#14B8A6",
                    bg: "rgba(20, 184, 166, 0.12)",
                  },
                  {
                    icon: FiHelpCircle,
                    label: "Help & Support",
                    href: "/contact-us",
                    color: "#64748B",
                    bg: "rgba(100, 116, 139, 0.14)",
                  },
                  {
                    icon: FaWhatsapp,
                    label: "Chat on WhatsApp",
                    href: SUPPORT_CHAT_URL,
                    color: "#16A34A",
                    bg: "rgba(22, 163, 74, 0.14)",
                  },
                ].map((nav, idx, arr) => {
                  const baseHref = nav.href.split("?")[0];
                  const isActive =
                    baseHref === "/"
                      ? pathname === "/" || pathname === "/home"
                      : pathname?.startsWith(baseHref);
                  return (
                    <React.Fragment key={nav.label}>
                      <Flex
                        as="button"
                        type="button"
                        w="full"
                        align="center"
                        justify="space-between"
                        px={3.5}
                        py={2.5}
                        bg={isActive ? tileHoverBg : "transparent"}
                        transition="background 0.15s ease"
                        _hover={{ bg: tileHoverBg }}
                        _active={{ transform: "scale(0.99)" }}
                        onClick={() => {
                          onClose();
                          if (nav.href === SUPPORT_CHAT_URL) window.open(nav.href, "_blank", "noopener");
                          else router.push(nav.href);
                        }}
                      >
                        <HStack spacing={3}>
                          <Flex
                            w="30px"
                            h="30px"
                            borderRadius="9px"
                            bg={nav.bg}
                            color={nav.color}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon as={nav.icon} boxSize={3.5} />
                          </Flex>
                          <Text
                            fontSize="sm"
                            fontWeight={isActive ? "700" : "600"}
                            color={drawerTextColor}
                          >
                            {nav.label}
                          </Text>
                        </HStack>
                        <Icon
                          as={FiChevronRight}
                          boxSize={4}
                          color={isActive ? "purple.400" : drawerMutedColor}
                        />
                      </Flex>
                      {idx < arr.length - 1 && <Divider borderColor={drawerBorder} />}
                    </React.Fragment>
                  );
                })}
              </Box>
            </Box>

            {/* Theme Settings - Compact Row Card */}
            <Flex
              align="center"
              justify="space-between"
              px={3.5}
              py={2.5}
              borderRadius="16px"
              bg={tileBg}
              border="1px solid"
              borderColor={drawerBorder}
            >
              <Box>
                <Text fontSize="xs" fontWeight="700" color={drawerTextColor}>
                  Appearance
                </Text>
                <Text fontSize="11px" color={drawerMutedColor}>
                  Switch between Light & Dark mode
                </Text>
              </Box>
              <ThemeModeSwitcher />
            </Flex>
          </VStack>
        </DrawerBody>

        {/* Drawer Footer */}
        {isAuthenticated && (
          <DrawerFooter
            borderTop="1px solid"
            borderColor={drawerBorder}
            bg={drawerFooterBg}
            px={4}
            pt={3}
            pb="max(14px, calc(14px + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px))))"
          >
            <Button
              size="md"
              w="full"
              h="42px"
              borderRadius="12px"
              variant="outline"
              borderColor="red.400"
              color="red.400"
              bg="rgba(239, 68, 68, 0.08)"
              _hover={{ bg: "rgba(239, 68, 68, 0.16)" }}
              fontWeight="700"
              fontSize="sm"
              leftIcon={<FiLogOut />}
              onClick={onLogout}
            >
              Logout
            </Button>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
};

export default MobileNavDrawer;

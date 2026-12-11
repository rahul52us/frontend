"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  // keyframes,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  SimpleGrid,
  Text,
  Tooltip,
  useColorMode,
  useDisclosure,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { observer } from "mobx-react-lite";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { FaCheck } from "react-icons/fa";
import {
  FiGrid,
  FiHeart,
  FiLogOut,
  FiMapPin,
  FiShoppingBag,
  FiShoppingCart,
  FiUser,
} from "react-icons/fi";
import stores from "../../../../../store/stores";
import { ThemeModeSwitcher } from "../../../../../theme/ThemeModeSwitcher";

const CartDrawer = dynamic(
  () => import("../../../../../component/Cart/component/CartDrawer/CartDrawer"),
  { ssr: false }
);
const WishlistDrawer = dynamic(
  () => import("../../../../../component/Wishlist/component/WishlistDrawer/WishlistDrawer"),
  { ssr: false }
);

// Entrance animations (CSS, so they always run on mount)
const slideIn = keyframes`
  from { opacity: 0; transform: translateX(-10px); }
  to   { opacity: 1; transform: translateX(0); }
`;
const riseIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const PRESET_THEME_COLORS = [
  { name: "Teal Brand", code: "#065F68" },
  { name: "Classic Blue", code: "#094a82" },
  { name: "Ocean Blue", code: "#007acc" },
  { name: "Emerald", code: "#10b981" },
  { name: "Amber Yellow", code: "#d97706" },
  { name: "Sunset Orange", code: "#ea580c" },
  { name: "Crimson Red", code: "#e11d48" },
  { name: "Royal Purple", code: "#7c3aed" },
];

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
// `backwards` = hidden only during the delay, fully normal styles afterwards
const anim = (name: any, index: number) =>
  `${name} 0.28s ${EASE} ${(0.03 + index * 0.035).toFixed(3)}s backwards`;

type RowProps = {
  label: string;
  icon: any;
  color: string;
  onClick: () => void;
  index: number;
  danger?: boolean;
};

const MenuRow = memo(({ label, icon, color, onClick, index, danger, isDark }: RowProps & { isDark: boolean }) => {
  const hoverBg = danger
    ? isDark ? "rgba(239,68,68,0.16)" : "red.50"
    : isDark ? "var(--color-surface-hover)" : "gray.100";
  const tileBg = isDark ? `${color}.900` : `${color}.50`;
  const iconColor = isDark ? `${color}.300` : `${color}.500`;
  const textColor = danger
    ? isDark ? "red.300" : "red.500"
    : isDark ? "var(--color-text)" : "gray.700";

  return (
    <MenuItem
      onClick={onClick}
      animation={anim(slideIn, index)}
      px={2}
      py={1.5}
      rounded="lg"
      bg="transparent"
      transition="background 0.18s ease, transform 0.18s ease"
      _hover={{ bg: hoverBg, transform: "translateX(3px)" }}
      _focus={{ bg: hoverBg }}
      _active={{ transform: "scale(0.98)" }}
    >
      <Flex align="center" gap={2.5} w="full">
        <Flex
          w="28px"
          h="28px"
          align="center"
          justify="center"
          rounded="lg"
          bg={tileBg}
          flexShrink={0}
        >
          <Icon as={icon} color={iconColor} boxSize={4} />
        </Flex>
        <Text fontSize="sm" fontWeight="500" color={textColor} noOfLines={1}>
          {label}
        </Text>
      </Flex>
    </MenuItem>
  );
});
MenuRow.displayName = "MenuRow";

const QuickTile = memo(({ label, icon, color, onClick, index, isDark }: Omit<RowProps, "danger"> & { isDark: boolean }) => {
  const border = isDark ? "var(--color-border)" : "gray.200";
  const bg = isDark ? `${color}.900` : `${color}.50`;
  const iconColor = isDark ? `${color}.300` : `${color}.500`;
  const textColor = isDark ? "var(--color-text)" : "gray.700";

  return (
    <MenuItem
      onClick={onClick}
      animation={anim(riseIn, index)}
      flex={1}
      px={2.5}
      py={2}
      rounded="xl"
      bg={bg}
      border="1px solid"
      borderColor={border}
      transition="transform 0.18s ease, border-color 0.18s ease"
      _hover={{ bg, borderColor: iconColor, transform: "translateY(-2px)" }}
      _focus={{ bg, borderColor: iconColor }}
      _active={{ transform: "scale(0.96)" }}
    >
      <Flex align="center" justify="center" gap={2} w="full">
        <Icon as={icon} color={iconColor} boxSize={4} />
        <Text fontSize="xs" fontWeight="700" color={textColor}>
          {label}
        </Text>
      </Flex>
    </MenuItem>
  );
});
QuickTile.displayName = "QuickTile";

const UserMenu = observer(() => {
  const router = useRouter();
  const { user, logout } = stores.auth;
  const { setThemeConfig } = stores.themeStore;
  const [activePrimaryColor, setActivePrimaryColor] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return (
        localStorage.getItem("vendor_primary_theme_color") ||
        localStorage.getItem("business_primary_theme_color") ||
        "#094a82"
      );
    }
    return "#094a82";
  });

  const handleSelectThemeColor = useCallback((colorHex: string) => {
    setActivePrimaryColor(colorHex);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_primary_theme_color", colorHex);
      localStorage.setItem("business_primary_theme_color", colorHex);
      document.documentElement.style.setProperty("--color-primary", colorHex);
      window.dispatchEvent(new Event("vendor_theme_color_changed"));
    }
    setThemeConfig("colors.custom.light.primary", colorHex);
    setThemeConfig("colors.custom.dark.primary", colorHex);
  }, [setThemeConfig]);
  const {
    isOpen: isWishlistOpen,
    onOpen: onWishlistOpen,
    onClose: onWishlistClose,
  } = useDisclosure();
  const {
    isOpen: isCartOpen,
    onOpen: onCartOpen,
    onClose: onCartClose,
  } = useDisclosure();

  const handleLogout = useCallback(() => {
    logout();
    router.push("/");
  }, [logout, router]);

  const isSuperAdmin =
    user?.type === "superAdmin" ||
    user?.role === "superAdmin" ||
    (Array.isArray(user?.role) && user.role.includes("superAdmin"));
  const isSeller = user?.type === "seller";
  const roleLabel = isSuperAdmin ? "Admin" : isSeller ? "Seller" : null;

  // Single ColorMode subscription across menu & rows
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const bg = isDark ? "var(--color-surface)" : "rgba(255,255,255,0.96)";
  const border = isDark ? "var(--color-border)" : "gray.200";
  const text = isDark ? "var(--color-text)" : "gray.800";
  const muted = isDark ? "var(--color-text-muted)" : "gray.500";
  const headerBg = isDark
    ? "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(139,92,246,0.18))"
    : "linear-gradient(135deg, rgba(59,130,246,0.10), rgba(139,92,246,0.10))";
  const ringColor = isDark ? "var(--color-surface)" : "white";
  const shadow = isDark
    ? "0 18px 40px rgba(0,0,0,0.55)"
    : "0 18px 40px rgba(15,23,42,0.18)";
  const tileBg = isDark ? "whiteAlpha.100" : "gray.50";

  // Running index so the stagger order matches what is rendered
  let i = 0;
  const next = () => i++;

  return (
    <>
      <Menu placement="bottom-end" gutter={8} isLazy>
        <MenuButton
          as={Button}
          variant="unstyled"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          minW={0}
          h="auto"
          rounded="full"
          transition="transform 0.2s ease"
          _hover={{ transform: "scale(1.06)" }}
          _active={{ transform: "scale(0.95)" }}
        >
          <Avatar
            size="sm"
            name={user?.name || "User"}
            src={user?.avatar}
            bg="brand.500"
            color="white"
            boxShadow={`0 0 0 2px ${ringColor}, 0 0 0 4px rgba(59,130,246,0.55)`}
          />
        </MenuButton>

        <MenuList
          w={{ base: "250px", md: "270px" }}
          maxW="calc(100vw - 16px)"
          bg={bg}
          backdropFilter="blur(14px)"
          border="1px solid"
          borderColor={border}
          rounded="2xl"
          boxShadow={shadow}
          overflow="hidden"
          p={0}
          zIndex={1500}
        >
          {/* Profile header */}
          <Box
            animation={anim(slideIn, next())}
            px={3.5}
            py={3}
            bg={headerBg}
            borderBottom="1px solid"
            borderColor={border}
          >
            <Flex align="center" gap={3}>
              <Avatar
                size="sm"
                name={user?.name || "User"}
                src={user?.avatar}
                bg="brand.500"
                color="white"
              />
              <Box minW={0} flex={1}>
                <Flex align="center" gap={2}>
                  <Text fontWeight="700" fontSize="sm" color={text} noOfLines={1}>
                    {user?.name || "User"}
                  </Text>
                  {roleLabel && (
                    <Badge
                      colorScheme={isSuperAdmin ? "red" : "orange"}
                      fontSize="9px"
                      rounded="md"
                      px={1.5}
                      flexShrink={0}
                    >
                      {roleLabel}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color={muted} noOfLines={1}>
                  {user?.email}
                </Text>
              </Box>
            </Flex>
          </Box>

          <Box p={1.5}>
            {/* Quick actions */}
            {!isSuperAdmin && (
              <Flex gap={1.5} mb={1.5}>
                <QuickTile
                  index={next()}
                  label="Cart"
                  icon={FiShoppingCart}
                  color="blue"
                  onClick={onCartOpen}
                  isDark={isDark}
                />
                <QuickTile
                  index={next()}
                  label="Wishlist"
                  icon={FiHeart}
                  color="red"
                  onClick={onWishlistOpen}
                  isDark={isDark}
                />
              </Flex>
            )}

            {/* Main links */}
            {!isSuperAdmin && (
              <>
                <MenuRow
                  index={next()}
                  label="Personal Details"
                  icon={FiUser}
                  color="teal"
                  onClick={() => router.push("/account?tab=details")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Your Orders"
                  icon={FiShoppingBag}
                  color="purple"
                  onClick={() => router.push("/account?tab=orders")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Address Book"
                  icon={FiMapPin}
                  color="green"
                  onClick={() => router.push("/account?tab=addresses")}
                  isDark={isDark}
                />
              </>
            )}

            {/* Role based links */}
            {isSuperAdmin ? (
              <>
                <MenuRow
                  index={next()}
                  label="Admin Dashboard"
                  icon={FiGrid}
                  color="orange"
                  onClick={() => router.push("/dashboard/super-admin/index")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Account Settings"
                  icon={FiUser}
                  color="teal"
                  onClick={() => router.push("/account?tab=details")}
                  isDark={isDark}
                />
              </>
            ) : isSeller ? (
              <>
                <MenuRow
                  index={next()}
                  label="Seller Dashboard"
                  icon={FiGrid}
                  color="orange"
                  onClick={() => router.push("/dashboard")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Account Settings"
                  icon={FiUser}
                  color="teal"
                  onClick={() => router.push("/account?tab=details")}
                  isDark={isDark}
                />
              </>
            ) : (
              <>
                <MenuRow
                  index={next()}
                  label="Dashboard"
                  icon={FiGrid}
                  color="blue"
                  onClick={() => router.push("/dashboard")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Account Settings"
                  icon={FiUser}
                  color="teal"
                  onClick={() => router.push("/account?tab=details")}
                  isDark={isDark}
                />
                <MenuRow
                  index={next()}
                  label="Become a Seller"
                  icon={FiShoppingBag}
                  color="green"
                  onClick={() => router.push("/become-seller")}
                  isDark={isDark}
                />
              </>
            )}
          </Box>

          <MenuDivider m={0} borderColor={border} />

          {/* Appearance & Theme Color Palette */}
          <Box animation={anim(slideIn, next())} px={3.5} py={2.5}>
            <Flex align="center" justify="space-between" gap={3} mb={2}>
              <Text
                fontSize="10px"
                fontWeight="700"
                color={muted}
                textTransform="uppercase"
                letterSpacing="wider"
              >
                Appearance
              </Text>
              <ThemeModeSwitcher size="sm" />
            </Flex>

            <Box px={2} py={2} borderRadius="xl" bg={tileBg}>
              <Text
                fontSize="9px"
                fontWeight="700"
                color={muted}
                textTransform="uppercase"
                letterSpacing="wider"
                mb={1.5}
              >
                Theme Color
              </Text>
              <SimpleGrid columns={4} spacing={1.5}>
                {PRESET_THEME_COLORS.map((item) => {
                  const isSelected =
                    activePrimaryColor.toLowerCase() === item.code.toLowerCase();
                  return (
                    <Tooltip key={item.code} label={item.name} fontSize="10px" hasArrow>
                      <Box
                        as="button"
                        onClick={() => handleSelectThemeColor(item.code)}
                        w="100%"
                        h="24px"
                        borderRadius="md"
                        bg={item.code}
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        cursor="pointer"
                        border={isSelected ? "2px solid white" : "1px solid rgba(0,0,0,0.15)"}
                        boxShadow={
                          isSelected
                            ? `0 0 0 2px ${item.code}, 0 2px 6px rgba(0,0,0,0.25)`
                            : "none"
                        }
                        transition="all 0.15s ease"
                        _hover={{ transform: "scale(1.06)" }}
                      >
                        {isSelected && <FaCheck size={9} color="white" />}
                      </Box>
                    </Tooltip>
                  );
                })}
              </SimpleGrid>
            </Box>
          </Box>

          <MenuDivider m={0} borderColor={border} />

          {/* Logout */}
          <Box p={1.5}>
            <MenuRow
              index={next()}
              label="Logout"
              icon={FiLogOut}
              color="red"
              danger
              onClick={handleLogout}
              isDark={isDark}
            />
          </Box>
        </MenuList>
      </Menu>

      {isWishlistOpen && (
        <WishlistDrawer isOpen={isWishlistOpen} onClose={onWishlistClose} />
      )}
      {isCartOpen && (
        <CartDrawer isOpen={isCartOpen} onClose={onCartClose} />
      )}
    </>
  );
});

export default UserMenu;
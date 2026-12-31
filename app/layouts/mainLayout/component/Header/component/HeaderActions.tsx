"use client";

import {
  Avatar,
  Badge,
  Box,
  HStack,
  IconButton,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import dynamic from "next/dynamic";
import React, { memo } from "react";
import { FiHeart, FiShoppingCart, FiUser } from "react-icons/fi";
import { ThemeModeSwitcher } from "../../../../../theme/ThemeModeSwitcher";
import HeroNavButton from "./HeroNavButton";
import UserMenu from "./UserMenu";

const HeaderNotification = dynamic(
  () => import("../../../../dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderNotification/HeaderNotification"),
  { ssr: false }
);

const cartBounceKeyframes = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
`;

interface HeaderActionsProps {
  isAuthenticated: boolean;
  user: any;
  userAvatar: string;
  cartTotalItems: number;
  cartBounce: boolean;
  onCartOpen: () => void;
  onWishlistOpen: () => void;
  onMobileMenuOpen: () => void;
}

export const HeaderActions: React.FC<HeaderActionsProps> = ({
  isAuthenticated,
  user,
  userAvatar,
  cartTotalItems,
  cartBounce,
  onCartOpen,
  onWishlistOpen,
  onMobileMenuOpen,
}) => {
  const iconColor = useColorModeValue("gray.700", "var(--color-text-primary)");

  return (
    <HStack spacing={{ base: 2, md: 2 }} flexShrink={0} align="center">
      {/* Theme Switcher (desktop only; available inside MobileNavDrawer on mobile) */}
      <Box display={{ base: "none", md: "block" }}>
        <ThemeModeSwitcher size="sm" />
      </Box>

      {/* Notifications (shared Dashboard HeaderNotification) */}
      {isAuthenticated && <HeaderNotification buttonVariant="headerGhost" />}

      {/* Wishlist Icon (desktop only; available inside MobileNavDrawer on mobile) */}
      <Box display={{ base: "none", md: "block" }}>
        <Tooltip label="Wishlist" hasArrow openDelay={300}>
          <IconButton
            icon={<FiHeart size={18} />}
            aria-label="Wishlist"
            variant="ghost"
            color={iconColor}
            size="sm"
            borderRadius="full"
            onClick={onWishlistOpen}
            _hover={{ bg: "red.50", color: "red.500" }}
          />
        </Tooltip>
      </Box>

      {/* Cart Icon with Counter Badge (hidden on mobile since BottomNav already has Cart) */}
      <Box display={{ base: "none", md: "block" }}>
        <Tooltip label="Cart" hasArrow openDelay={300}>
          <Box position="relative">
            <Box animation={cartBounce ? `${cartBounceKeyframes} 0.25s ease` : undefined}>
              <IconButton
                icon={<FiShoppingCart size={18} />}
                aria-label="Shopping Cart"
                variant="ghost"
                color={iconColor}
                size="sm"
                borderRadius="full"
                onClick={onCartOpen}
                _hover={{ bg: "var(--color-primary-soft)", color: "var(--color-primary)" }}
              />
            </Box>
            {cartTotalItems > 0 && (
              <Badge
                position="absolute"
                top="-2px"
                right="-2px"
                bg="var(--color-primary)"
                color="white"
                borderRadius="full"
                fontSize="10px"
                fontWeight="bold"
                px={1.5}
                minW="18px"
                h="18px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                border="2px solid white"
                pointerEvents="none"
              >
                {cartTotalItems > 9 ? "9+" : cartTotalItems}
              </Badge>
            )}
          </Box>
        </Tooltip>
      </Box>

      {/* Desktop Auth / User Menu */}
      <Box display={{ base: "none", md: "block" }} pl={1}>
        {isAuthenticated ? <UserMenu /> : <HeroNavButton />}
      </Box>

      {/* Mobile Profile Avatar Shortcut */}
      <Box display={{ base: "block", md: "none" }}>
        {isAuthenticated ? (
          <Avatar
            boxSize="38px"
            minW="38px"
            fontSize="13px"
            fontWeight="800"
            name={user?.name}
            src={userAvatar}
            as="button"
            type="button"
            aria-label="Open menu"
            onClick={onMobileMenuOpen}
            cursor="pointer"
            border="1.5px solid"
            borderColor="purple.400"
          />
        ) : (
          <IconButton
            icon={<FiUser size={18} />}
            aria-label="Open menu"
            variant="ghost"
            color={iconColor}
            boxSize="38px"
            minW="38px"
            borderRadius="full"
            onClick={onMobileMenuOpen}
          />
        )}
      </Box>
    </HStack>
  );
};

export default memo(HeaderActions);


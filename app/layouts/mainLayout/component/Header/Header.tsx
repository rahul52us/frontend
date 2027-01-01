"use client";

import {
  Box,
  Flex,
  HStack,
  useDisclosure,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import useRegisterOverlay from "../../../../hooks/useRegisterOverlay";
import stores from "../../../../store/stores";

// Extracted Sub-Components
import DeliveryLocationButton from "./component/DeliveryLocationButton";
import DesktopSubNav from "./component/DesktopSubNav";
import HeaderActions from "./component/HeaderActions";
import HeaderBrand from "./component/HeaderBrand";
import HeaderModals from "./component/HeaderModals";
import SearchInput from "./element/SearchInput";

// Drawers & mobile nav drawer lazy-loaded on demand
const MobileNavDrawer = dynamic(
  () => import("./component/MobileNavDrawer"),
  { ssr: false }
);

const CartDrawer = dynamic(
  () => import("../../../../component/Cart/component/CartDrawer/CartDrawer"),
  { ssr: false }
);

const WishlistDrawer = dynamic(
  () => import("../../../../component/Wishlist/component/WishlistDrawer/WishlistDrawer"),
  { ssr: false }
);

export const Header = observer(() => {
  const router = useRouter();
  const pathname = usePathname();
  const isSingleShopPage =
    pathname === "/shop" ||
    pathname === "/shop-details" ||
    pathname?.startsWith("/shop/") ||
    pathname?.startsWith("/shop-details/");
  const isAccountPage =
    pathname === "/account" || pathname?.startsWith("/account/");
  const isServicesPage =
    pathname === "/services" || pathname?.startsWith("/services/");
  const {
    auth: { user, logout, guestLocation, setGuestLocation },
    cartStore,
  } = stores;

  const [isMounted, setIsMounted] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileNavMounted, setMobileNavMounted] = useState(false);
  const [cartBounce, setCartBounce] = useState(false);
  const prevTotalItems = useRef(cartStore.totalItems);
  const isScrolledRef = useRef(false);

  // Mount effect
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Threshold-guarded passive scroll listener with rAF
  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const next = window.scrollY > 12;
        if (next !== isScrolledRef.current) {
          isScrolledRef.current = next;
          setIsScrolled(next);
        }
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Micro-interaction bounce on cart count change
  useEffect(() => {
    const prevCount = prevTotalItems.current;
    prevTotalItems.current = cartStore.totalItems;
    if (prevCount !== cartStore.totalItems && cartStore.totalItems > 0) {
      setCartBounce(true);
      const timer = setTimeout(() => setCartBounce(false), 400);
      return () => clearTimeout(timer);
    }
  }, [cartStore.totalItems]);

  // Sync cart data on authenticated mount
  useEffect(() => {
    if (isMounted && user) {
      cartStore.fetchCart();
    }
  }, [isMounted, user, cartStore]);

  // Modal / Drawer Disclosures
  const { isOpen: isMobileNavOpen, onOpen: onMobileNavOpen, onClose: onMobileNavClose } = useDisclosure();
  const { isOpen: isWishlistOpen, onOpen: onWishlistOpen, onClose: onWishlistClose } = useDisclosure();
  const { isOpen: isLocationModalOpen, onOpen: onLocationModalOpen, onClose: onLocationModalClose } = useDisclosure();
  const { isOpen: isAddAddressOpen, onOpen: onAddAddressOpen, onClose: onAddAddressClose } = useDisclosure();

  // Register mobile overlays for native browser back-button dismissal
  useRegisterOverlay(isMobileNavOpen, onMobileNavClose, "header_nav_drawer");
  useRegisterOverlay(isWishlistOpen, onWishlistClose, "wishlist_drawer");
  useRegisterOverlay(isLocationModalOpen, onLocationModalClose, "location_modal");

  const isAuthenticated = isMounted && Boolean(user);

  const handleMobileMenuOpen = useCallback(() => {
    setMobileNavMounted(true);
    onMobileNavOpen();
  }, [onMobileNavOpen]);

  const handleLogout = useCallback(() => {
    logout();
    onMobileNavClose();
    router.push("/login");
  }, [logout, onMobileNavClose, router]);

  // Auto-detect current location for guest users (or restore from localStorage)
  useEffect(() => {
    if (!isMounted || user?.location || guestLocation) return;

    try {
      const saved = localStorage.getItem("guest_delivery_location");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.city || parsed?.area || parsed?.address) {
          setGuestLocation(parsed);
          return;
        }
      }
    } catch {
      // ignore invalid storage
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=14`
          );
          if (!res.ok) return;
          const data = await res.json();
          const addr = data?.address || {};
          const city =
            addr.city || addr.town || addr.village || addr.state_district || "";
          const area =
            addr.suburb || addr.neighbourhood || addr.road || city || "";
          const state = addr.state || "";
          if (city || area) {
            setGuestLocation({
              coordinates: [longitude, latitude],
              area,
              city: city || state,
              state,
              postalCode: addr.postcode || "",
              address: data?.display_name || `${area}, ${city}`,
            });
          }
        } catch {
          // ignore reverse-geocode failure
        }
      },
      () => {
        // user declined or unavailable — fallback shows "Select Location"
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  }, [isMounted, user?.location, guestLocation, setGuestLocation]);

  // Memoized delivery location (gated on isMounted to prevent SSR hydration mismatch)
  const userLocation = isMounted ? (user?.location || guestLocation) : null;
  const userAddresses = isMounted ? (user?.addresses || stores.auth.addresses || []) : [];
  const defaultAddress = userAddresses.find((a: any) => a.isDefault) || userAddresses[0];

  const cleanLocality = useMemo(() => {
    if (userLocation?.area && userLocation?.city) {
      return userLocation.area === userLocation.city
        ? `${userLocation.city}${userLocation.state ? `, ${userLocation.state}` : ""}`
        : `${userLocation.area}, ${userLocation.city}`;
    }
    if (userLocation?.city) {
      return `${userLocation.city}${userLocation.state ? `, ${userLocation.state}` : ""}`;
    }
    if (defaultAddress?.city) {
      const landmarkOrArea = defaultAddress.addressLine2 || defaultAddress.name || defaultAddress.city;
      return `${landmarkOrArea}, ${defaultAddress.city}`;
    }
    return "Select Location";
  }, [userLocation, defaultAddress]);

  const fullDisplayAddress = useMemo(() => {
    if (userLocation?.address) {
      return userLocation.address.replace(/^[A-Z0-9\+]{4,10},\s*/i, "").trim();
    }
    if (defaultAddress) {
      return [
        defaultAddress.line1 || defaultAddress.addressLine1,
        defaultAddress.city,
        defaultAddress.state,
        defaultAddress.postalCode,
      ]
        .filter(Boolean)
        .join(", ");
    }
    return "Click to select or detect your delivery location";
  }, [userLocation, defaultAddress]);

  const userAvatar =
    user?.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      user?.name || "User"
    )}&background=2563EB&color=fff&rounded=true&bold=true`;

  // CSS-first tokens so SSR/first-paint matches data-theme="dark" immediately
  const headerBorder = "var(--color-border)";

  return (
    <Box
      as="header"
      position="sticky"
      top="0"
      zIndex="1000"
      pt="env(safe-area-inset-top, 0px)"
      bg={isScrolled ? "rgba(255, 255, 255, 0.95)" : "var(--color-bg)"}
      _dark={{
        bg: isScrolled ? "rgba(11, 17, 32, 0.95)" : "var(--color-bg)",
      }}
      backdropFilter={isScrolled ? "blur(10px)" : "none"}
      boxShadow={isScrolled ? "sm" : "none"}
      borderBottom="1px solid"
      borderColor={headerBorder}
      transition="all 0.2s ease"
    >
      {/* Primary Header Row */}
      <Box w="full" px={{ base: 3, md: 6 }} py={{ base: 2, md: 2.5 }}>
        <Flex w="full" align="center" justify="space-between" gap={{ base: 1.5, md: 6 }}>
          {/* Brand + Delivery Location */}
          <HStack spacing={{ base: 1.5, sm: 2.5, md: 4 }} minW={0} flex={{ base: "1", md: "0 0 auto" }}>
            <HeaderBrand />

            <Box
              display={{ base: "none", md: "block" }}
              h="28px"
              w="1px"
              bg={headerBorder}
            />

            <DeliveryLocationButton
              locality={cleanLocality}
              fullAddress={fullDisplayAddress}
              onClick={onLocationModalOpen}
            />
          </HStack>

          {/* Desktop Search Bar */}
          {!isSingleShopPage && !isServicesPage && (
            <Box display={{ base: "none", md: "block" }} flex="1" maxW="680px">
              <Suspense fallback={null}>
                <SearchInput />
              </Suspense>
            </Box>
          )}

          {/* User Actions */}
          <HeaderActions
            isAuthenticated={isAuthenticated}
            user={user}
            userAvatar={userAvatar}
            cartTotalItems={isMounted ? cartStore.totalItems : 0}
            cartBounce={cartBounce}
            onCartOpen={cartStore.openCart}
            onWishlistOpen={onWishlistOpen}
            onMobileMenuOpen={handleMobileMenuOpen}
          />
        </Flex>

        {/* Mobile Search Bar */}
        {!isSingleShopPage && !isAccountPage && !isServicesPage && (
          <Box display={{ base: "block", md: "none" }} mt={2}>
            <Suspense fallback={null}>
              <SearchInput />
            </Suspense>
          </Box>
        )}
      </Box>

      {/* Desktop Sub Navigation Bar */}
      <DesktopSubNav />

      {/* Mobile Slide-in Drawer (only downloads & mounts once opened) */}
      {(mobileNavMounted || isMobileNavOpen) && (
        <MobileNavDrawer
          isOpen={isMobileNavOpen}
          onClose={onMobileNavClose}
          isAuthenticated={isAuthenticated}
          user={user}
          userAvatar={userAvatar}
          cartTotalItems={isMounted ? cartStore.totalItems : 0}
          onCartOpen={cartStore.openCart}
          onWishlistOpen={onWishlistOpen}
          onLogout={handleLogout}
        />
      )}

      {/* Cart Drawer */}
      {cartStore.isCartOpen && (
        <CartDrawer isOpen={cartStore.isCartOpen} onClose={cartStore.closeCart} />
      )}

      {/* Wishlist Drawer */}
      {isWishlistOpen && (
        <WishlistDrawer isOpen={isWishlistOpen} onClose={onWishlistClose} />
      )}

      {/* Location Selector & Add Address Modals */}
      <HeaderModals
        isLocationModalOpen={isLocationModalOpen}
        onLocationModalClose={onLocationModalClose}
        isAddAddressOpen={isAddAddressOpen}
        onAddAddressOpen={onAddAddressOpen}
        onAddAddressClose={onAddAddressClose}
      />
    </Box>
  );
});

export default Header;

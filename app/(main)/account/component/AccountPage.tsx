"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Divider,
  Flex,
  Grid,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useBreakpointValue,
  VStack,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import axios from "axios";
import { motion } from "framer-motion";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  FaBox,
  FaHeart,
  FaHome,
  FaShoppingCart,
  FaSignOutAlt,
  FaStore,
  FaUser,
  FaWallet,
} from "react-icons/fa";
import { FiArrowLeft, FiBell, FiChevronRight, FiEdit2, FiRefreshCw, FiShield } from "react-icons/fi";
import { notifyError, notifySuccess } from "../../../config/utils/notification";
import ConfirmationModal from "../../../component/common/ConfirmationModal/ConfirmationModal";
import { SUPPORT_CHAT_URL } from "../../../component/common/whatsApp/whatsAppButton";
import RoleSwitch from "../../../component/mobile/RoleSwitch";
import stores from "../../../store/stores";
import { ThemeModeSwitcher } from "../../../theme/ThemeModeSwitcher";
import useRegisterOverlay from "../../../hooks/useRegisterOverlay";
import { AddressesSection } from "./AddressSection/AddressSection";
import CartSection from "./CartSection/CartSection";
import OrdersSection from "./OrderSection/OrderSection";
import { ProfileSection } from "./ProfileSection/ProfileSection";
import SidebarButton from "./SidebarButton/SidebarButton";
import { WalletSection } from "./WalletSection/WalletSection";

const MotionBox = motion(Box);

const VALID_TABS = ["details", "cart", "orders", "addresses", "following", "wallet"] as const;
type TabType = (typeof VALID_TABS)[number];

const SECTION_TITLES: Record<string, string> = {
  details: "Personal Details",
  cart: "My Cart",
  orders: "My Orders",
  addresses: "Saved Addresses",
  following: "Following Shops",
  wallet: "Wallet",
};

const AccountPage = observer(() => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialUrlTab = searchParams?.get("tab");
  const [activeTab, setActiveTab] = useState<string>(
    initialUrlTab && VALID_TABS.includes(initialUrlTab as TabType)
      ? initialUrlTab
      : "details"
  );

  const [mobileSelectedTab, setMobileSelectedTab] = useState<string | null>(
    initialUrlTab && VALID_TABS.includes(initialUrlTab as TabType)
      ? initialUrlTab
      : null
  );

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    let tab = searchParams?.get("tab");
    if (tab === "dashboard") {
      router.replace("/dashboard");
      return;
    }
    if (tab === "profile") {
      tab = "details";
    }

    if (tab && VALID_TABS.includes(tab as TabType)) {
      setActiveTab(tab);
      setMobileSelectedTab(tab);
    } else {
      setActiveTab("details");
      setMobileSelectedTab(null);
    }
  }, [router, searchParams]);

  // Theme tokens
  const pageBg = useColorModeValue("var(--color-bg)", "var(--color-bg)");
  const mobileCanvasBg = useColorModeValue("#F5F6FA", "transparent");
  const cardBg = useColorModeValue("white", "var(--color-surface)");
  const softTileBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const headerBg = useColorModeValue("rgba(255, 255, 255, 0.95)", "rgba(18, 26, 33, 0.95)");
  const borderColor = useColorModeValue("gray.200", "var(--color-border)");
  const textColor = useColorModeValue("gray.900", "var(--color-text-primary)");
  const mutedText = useColorModeValue("gray.500", "var(--color-text-muted)");
  const accentColor = "var(--color-primary)";

  const menuHoverBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const menuActiveBg = useColorModeValue("purple.50", "whiteAlpha.100");
  const iconTileBg = useColorModeValue("purple.50", "rgba(167, 139, 250, 0.16)");
  const iconColorPurple = useColorModeValue("purple.600", "purple.300");
  const iconTileBlueBg = useColorModeValue("blue.50", "rgba(96, 165, 250, 0.16)");
  const iconColorBlue = useColorModeValue("blue.600", "blue.300");
  const iconTileTealBg = useColorModeValue("teal.50", "rgba(45, 212, 191, 0.16)");
  const iconColorTeal = useColorModeValue("teal.600", "teal.300");
  const iconTileOrangeBg = useColorModeValue("orange.50", "rgba(251, 146, 60, 0.16)");
  const iconColorOrange = useColorModeValue("orange.500", "orange.300");
  const iconTilePinkBg = useColorModeValue("pink.50", "rgba(244, 114, 182, 0.16)");
  const iconColorPink = useColorModeValue("pink.500", "pink.300");
  const iconTileIndigoBg = useColorModeValue("indigo.50", "rgba(129, 140, 248, 0.16)");
  const iconColorIndigo = useColorModeValue("indigo.600", "indigo.300");
  const spotlightBg = useColorModeValue(
    "linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 100%)",
    "linear-gradient(135deg, rgba(109, 40, 217, 0.22) 0%, rgba(79, 70, 229, 0.16) 100%)"
  );
  const spotlightBorder = useColorModeValue("purple.200", "purple.700");
  const cardShadow = useColorModeValue(
    "0 2px 12px rgba(15, 23, 42, 0.05)",
    "0 4px 16px rgba(0, 0, 0, 0.24)"
  );
  const logoutBorderColor = useColorModeValue("red.200", "red.800");
  const logoutCardBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.10)");
  const logoutIconTileBg = useColorModeValue("red.100", "rgba(239, 68, 68, 0.20)");
  const logoutMutedText = useColorModeValue("red.600", "red.300");

  const {
    isOpen: isLogoutOpen,
    onOpen: onLogoutOpen,
    onClose: onLogoutClose,
  } = useDisclosure();

  const { user: authUser, logout, addresses } = stores.auth;
  const { cartStore, shopStore } = stores;
  const [followedShops, setFollowedShops] = useState<any[]>([]);
  const [followedLoading, setFollowedLoading] = useState(false);
  const [unfollowingShopId, setUnfollowingShopId] = useState<string | null>(null);

  const handleUnfollowShop = useCallback(
    async (shopId: string) => {
      if (!shopId || unfollowingShopId === shopId) return;
      setUnfollowingShopId(shopId);
      try {
        await shopStore.toggleFollowShop(shopId);
        setFollowedShops((prev) =>
          prev.filter((s) => String(s._id) !== shopId)
        );
      } finally {
        setUnfollowingShopId(null);
      }
    },
    [shopStore, unfollowingShopId]
  );

  useEffect(() => {
    if (!authUser) return;
    setFollowedLoading(true);
    shopStore
      .getFollowedShops(1, 30)
      .then((res) => {
        setFollowedShops(Array.isArray(res?.companies) ? res.companies : []);
      })
      .finally(() => setFollowedLoading(false));
  }, [authUser, shopStore]);

  // The address count shows on every tab, not only on "Saved Addresses"
  useEffect(() => {
    if (authUser) void stores.auth.fetchAddresses().catch(() => {});
  }, [authUser?._id]);

  const [notifPrefs, setNotifPrefs] = useState({ pushEnabled: true, offersEnabled: true });
  const [notifPrefSaving, setNotifPrefSaving] = useState(false);
  const [kycInvites, setKycInvites] = useState<any[]>([]);

  useEffect(() => {
    if (!authUser?._id) return;
    axios.get("/services/my-kyc").then(({ data }) => {
      setKycInvites(Array.isArray(data?.data) ? data.data : []);
    }).catch(() => {});
  }, [authUser?._id]);

  const needsTechnicianKyc = kycInvites.some(
    (k) => k.verificationStatus === "unverified" || k.verificationStatus === "rejected"
  );
  const hasVerifiedTechnician = kycInvites.some((k) => k.verificationStatus === "verified");

  useEffect(() => {
    if (!authUser) return;
    axios
      .get("/notifications/preferences")
      .then((res) => {
        if (res?.data?.data) {
          setNotifPrefs({
            pushEnabled: res.data.data.pushEnabled !== false,
            offersEnabled: res.data.data.offersEnabled !== false,
          });
        }
      })
      .catch(() => {});
  }, [authUser]);

  const handleToggleNotifPref = useCallback(
    async (field: "pushEnabled" | "offersEnabled", nextVal: boolean) => {
      const prev = { ...notifPrefs };
      setNotifPrefs((curr) => ({ ...curr, [field]: nextVal }));
      try {
        setNotifPrefSaving(true);
        await axios.patch("/notifications/preferences", { [field]: nextVal });
        notifySuccess(
          field === "pushEnabled"
            ? nextVal
              ? "Push notifications turned ON"
              : "Push notifications muted"
            : nextVal
            ? "Offer & deal alerts turned ON"
            : "Offer & deal alerts muted",
          { duration: 2500 }
        );
      } catch {
        setNotifPrefs(prev);
        notifyError("Failed to update notification preference.");
      } finally {
        setNotifPrefSaving(false);
      }
    },
    [notifPrefs]
  );

  const handleLogout = useCallback(() => {
    logout();
    window.location.href = "/login";
  }, [logout]);

  const user = useMemo(
    () => ({
      ...authUser,
      name: authUser?.name || "Guest User",
      email: authUser?.email || "",
      phone: authUser?.phone || "",
      avatar:
        authUser?.avatar ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          authUser?.name || "User"
        )}&background=6B46C1&color=fff&size=128`,
    }),
    [authUser]
  );

  const isSellerOrAdmin =
    authUser?.type === "seller" || authUser?.type === "superAdmin";

  const handleDesktopTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      router.push(`/account?tab=${tab}`);
    },
    [router]
  );

  const handleMobileSelectTab = useCallback(
    (tab: string) => {
      setMobileSelectedTab(tab);
      router.push(`/account?tab=${tab}`);
    },
    [router]
  );

  const handleMobileBack = useCallback(() => {
    setMobileSelectedTab(null);
    router.push("/account");
  }, [router]);

  const isMobileViewport = useBreakpointValue({ base: true, lg: false }) ?? false;
  // Both layouts stay in the page, so only the visible one may hold the forms and dialogs
  const isPhoneLayout = useBreakpointValue({ base: true, md: false }) ?? true;
  const desktopTab = isPhoneLayout ? null : activeTab;
  const phoneTab = isPhoneLayout ? mobileSelectedTab : null;

  useRegisterOverlay(
    Boolean(isMobileViewport && mobileSelectedTab),
    handleMobileBack,
    "account_mobile_section",
    2
  );

  const menuItems = useMemo(
    () => [
      {
        tab: "details",
        label: "Personal Details",
        subtitle: "Profile info, phone & contact details",
        icon: FaUser,
        iconColor: "purple.600",
        iconBg: iconTileBg,
      },
      {
        tab: "orders",
        label: "My Orders",
        subtitle: "Track, rate & view order history",
        icon: FaBox,
        iconColor: "orange.500",
        iconBg: iconTileOrangeBg,
      },
      {
        tab: "cart",
        label: "My Cart",
        subtitle:
          isMounted && cartStore.totalItems > 0
            ? `${cartStore.totalItems} items ready for checkout`
            : "View items & checkout",
        icon: FaShoppingCart,
        iconColor: "blue.600",
        iconBg: iconTileBlueBg,
        badge:
          isMounted && cartStore.totalItems > 0 ? (
            <Badge
              colorScheme="purple"
              variant="solid"
              fontSize="2xs"
              rounded="full"
              px={2}
              py={0.5}
            >
              {cartStore.totalItems}
            </Badge>
          ) : null,
      },
      {
        tab: "addresses",
        label: "Saved Addresses",
        subtitle:
          addresses?.length > 0
            ? `${addresses.length} saved delivery addresses`
            : "Add or manage delivery addresses",
        icon: FaHome,
        iconColor: "teal.600",
        iconBg: iconTileTealBg,
      },
      {
        tab: "following",
        label: "Following Shops",
        subtitle: "Manage shops you follow for deal alerts",
        icon: FaHeart,
        iconColor: "pink.500",
        iconBg: iconTilePinkBg,
      },
      {
        tab: "wallet",
        label: "Wallet & Referrals",
        subtitle: "Cashback points & invite friends for ₹50",
        icon: FaWallet,
        iconColor: "purple.600",
        iconBg: iconTileBg,
      },
    ],
    [
      addresses?.length,
      cartStore.totalItems,
      iconTileBg,
      iconTileBlueBg,
      iconTileOrangeBg,
      iconTilePinkBg,
      iconTileTealBg,
      isMounted,
    ]
  );

  // The server does not know who is logged in, so the first render is the same loader on both sides
  if (!isMounted || (!authUser && (stores.auth.token || stores.auth.isLoading))) {
    return (
      <Box py={16} px={4} bg={pageBg} minH="65vh" display="flex" alignItems="center" justifyContent="center">
        <Spinner size="lg" color="purple.500" />
      </Box>
    );
  }

  if (!authUser) {
    return (
      <Box
        py={16}
        px={4}
        bg={pageBg}
        minH="65vh"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Card
          maxW="420px"
          w="full"
          borderRadius="2xl"
          boxShadow="lg"
          bg={cardBg}
          border="1px solid"
          borderColor={borderColor}
        >
          <CardBody p={8} textAlign="center">
            <Flex
              w="56px"
              h="56px"
              mx="auto"
              mb={4}
              borderRadius="2xl"
              bg={iconTileBg}
              color="purple.600"
              align="center"
              justify="center"
            >
              <Icon as={FaUser} boxSize={6} />
            </Flex>
            <Text fontSize="xl" fontWeight="800" color={textColor} mb={2}>
              Sign in to your account
            </Text>
            <Text fontSize="sm" color={mutedText} mb={6}>
              View your orders, track deliveries, manage saved addresses, and follow favorite local shops.
            </Text>
            <Button
              colorScheme="purple"
              w="full"
              h="44px"
              borderRadius="xl"
              fontWeight="700"
              onClick={() => router.push("/login")}
            >
              Sign In
            </Button>
          </CardBody>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      pt={{ base: mobileSelectedTab ? 0 : 3, sm: 6, md: 6 }}
      pb={{ base: 3, sm: 6, md: 8 }}
      px={{ base: 3.5, sm: 6, md: 6 }}
      bg={pageBg}
      minH={{ md: "100vh" }}
    >
      {/* ===================================================================
          1. DESKTOP VIEW
         =================================================================== */}
      <Box display={{ base: "none", md: "block" }}>
        <Grid templateColumns="320px 1fr" gap={8} alignItems="start">
          <VStack
            spacing={5}
            align="stretch"
            position="sticky"
            top="136px"
            h="fit-content"
          >
            {/* Gradient Profile Card */}
            <Card
              borderRadius="2xl"
              boxShadow="0 10px 30px -10px rgba(91, 33, 182, 0.22)"
              bg={cardBg}
              border="1px solid"
              borderColor={borderColor}
              overflow="hidden"
            >
              <Box
                h="72px"
                position="relative"
                bgGradient="linear(135deg, #311068 0%, #5B21B6 55%, #7C3AED 100%)"
                overflow="hidden"
              >
                <Box
                  position="absolute"
                  right="-20px"
                  top="-25px"
                  w="100px"
                  h="100px"
                  rounded="full"
                  bg="whiteAlpha.200"
                />
              </Box>
              <CardBody pt={0} px={5} pb={5}>
                <Flex align="flex-end" justify="space-between" mt="-32px" mb={3} position="relative" zIndex={1}>
                  <Avatar
                    name={user.name}
                    src={user.avatar || "/placeholder.svg"}
                    size="lg"
                    border="3px solid white"
                    bg="white"
                    boxShadow="0 4px 12px rgba(0,0,0,0.15)"
                  />
                  <Button
                    size="xs"
                    variant="solid"
                    bg={softTileBg}
                    color={textColor}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="full"
                    px={3}
                    leftIcon={<FiEdit2 size={11} />}
                    _hover={{ borderColor: "purple.400", color: "purple.600" }}
                    onClick={() => handleDesktopTabChange("details")}
                  >
                    Edit Profile
                  </Button>
                </Flex>
                <HStack spacing={2} align="center">
                  <Text fontWeight="800" fontSize="lg" color={textColor} noOfLines={1}>
                    {user.name}
                  </Text>
                  <Badge colorScheme="purple" variant="subtle" borderRadius="full" fontSize="2xs" px={2}>
                    Member
                  </Badge>
                </HStack>
                <Text fontSize="xs" color={mutedText} mt={0.5} noOfLines={1}>
                  {user.phone || user.email}
                </Text>

                <SimpleGrid columns={2} spacing={2.5} mt={4}>
                  <Box
                    p={3}
                    borderRadius="xl"
                    bg={softTileBg}
                    border="1px solid"
                    borderColor={borderColor}
                    cursor="pointer"
                    transition="all 0.15s ease"
                    _hover={{ borderColor: "purple.300", transform: "translateY(-1px)" }}
                    onClick={() => handleDesktopTabChange("cart")}
                  >
                    <Text fontSize="2xs" color={mutedText} fontWeight="700" textTransform="uppercase">
                      Cart Items
                    </Text>
                    <Text fontSize="lg" fontWeight="900" color={textColor}>
                      {isMounted ? cartStore.totalItems : 0}
                    </Text>
                  </Box>
                  <Box
                    p={3}
                    borderRadius="xl"
                    bg={softTileBg}
                    border="1px solid"
                    borderColor={borderColor}
                    cursor="pointer"
                    transition="all 0.15s ease"
                    _hover={{ borderColor: "purple.300", transform: "translateY(-1px)" }}
                    onClick={() => handleDesktopTabChange("addresses")}
                  >
                    <Text fontSize="2xs" color={mutedText} fontWeight="700" textTransform="uppercase">
                      Addresses
                    </Text>
                    <Text fontSize="lg" fontWeight="900" color={textColor}>
                      {addresses?.length || 0}
                    </Text>
                  </Box>
                </SimpleGrid>
              </CardBody>
            </Card>

            <Card
              borderRadius="2xl"
              boxShadow="sm"
              py={2}
              bg={cardBg}
              border="1px solid"
              borderColor={borderColor}
            >
              <VStack spacing={1} align="stretch" p={2}>
                {menuItems.map(({ label, icon: IconComponent, tab, badge }) => (
                  <SidebarButton
                    key={tab}
                    label={label}
                    icon={<IconComponent size="17px" />}
                    isActive={activeTab === tab}
                    onClick={() => handleDesktopTabChange(tab)}
                    color={accentColor}
                    badge={badge}
                  />
                ))}

                {kycInvites.length > 0 && (
                  <Button
                    variant="ghost"
                    justifyContent="flex-start"
                    h={12}
                    borderRadius="xl"
                    color={needsTechnicianKyc ? "orange.500" : "teal.500"}
                    _hover={{ bg: menuActiveBg }}
                    leftIcon={<FiShield size="17px" />}
                    fontWeight={600}
                    onClick={() => router.push(needsTechnicianKyc || !hasVerifiedTechnician ? "/services/kyc" : "/services/jobs")}
                  >
                    <Flex w="full" justify="space-between" align="center">
                      <Text>{needsTechnicianKyc ? "Technician KYC" : "Service Jobs"}</Text>
                      <Badge colorScheme={needsTechnicianKyc ? "orange" : hasVerifiedTechnician ? "green" : "purple"} borderRadius="full" fontSize="2xs" px={2}>
                        {needsTechnicianKyc ? "Action Needed" : hasVerifiedTechnician ? "Verified" : "Pending"}
                      </Badge>
                    </Flex>
                  </Button>
                )}

                {isSellerOrAdmin && (
                  <Button
                    variant="ghost"
                    justifyContent="flex-start"
                    h={12}
                    borderRadius="xl"
                    color="purple.600"
                    _hover={{ bg: menuActiveBg }}
                    leftIcon={<FaStore size="17px" />}
                    fontWeight={600}
                    onClick={() => router.push("/dashboard")}
                  >
                    Seller Dashboard
                  </Button>
                )}

                <Divider my={1} borderColor={borderColor} />

                <Button
                  variant="ghost"
                  justifyContent="flex-start"
                  h={12}
                  borderRadius="xl"
                  color="red.500"
                  _hover={{ color: "red.600", bg: logoutCardBg }}
                  leftIcon={<FaSignOutAlt size="17px" />}
                  fontWeight={600}
                  onClick={onLogoutOpen}
                >
                  Logout
                </Button>
              </VStack>
            </Card>

            <Card
              borderRadius="2xl"
              boxShadow="sm"
              p={4}
              bg={cardBg}
              border="1px solid"
              borderColor={borderColor}
            >
              <Text
                fontSize="xs"
                fontWeight="700"
                color={mutedText}
                textTransform="uppercase"
                letterSpacing="wider"
                mb={2.5}
              >
                Appearance
              </Text>
              <ThemeModeSwitcher size="sm" />
            </Card>

            <Card
              bg={cardBg}
              borderRadius="2xl"
              p={4}
              boxShadow={cardShadow}
              border="1px solid"
              borderColor={borderColor}
            >
              <Text
                fontSize="xs"
                fontWeight="700"
                color={mutedText}
                textTransform="uppercase"
                letterSpacing="wider"
                mb={3}
              >
                Notifications
              </Text>
              <VStack spacing={3} align="stretch">
                <Flex align="center" justify="space-between" gap={2}>
                  <Text fontSize="xs" fontWeight="600" color={textColor}>
                    Push Notifications
                  </Text>
                  <Switch
                    size="sm"
                    colorScheme="purple"
                    isChecked={notifPrefs.pushEnabled}
                    isDisabled={notifPrefSaving}
                    onChange={(e) => handleToggleNotifPref("pushEnabled", e.target.checked)}
                  />
                </Flex>
                <Flex align="center" justify="space-between" gap={2}>
                  <Text fontSize="xs" fontWeight="600" color={textColor}>
                    Offers & Deals
                  </Text>
                  <Switch
                    size="sm"
                    colorScheme="purple"
                    isChecked={notifPrefs.offersEnabled}
                    isDisabled={notifPrefSaving || !notifPrefs.pushEnabled}
                    onChange={(e) => handleToggleNotifPref("offersEnabled", e.target.checked)}
                  />
                </Flex>
              </VStack>
            </Card>
          </VStack>

          <Box minW={0}>
            {/* Desktop Contextual Header Bar */}
            <Flex
              align="center"
              justify="space-between"
              mb={4}
              px={5}
              py={3.5}
              borderRadius="2xl"
              bg={cardBg}
              border="1px solid"
              borderColor={borderColor}
              boxShadow="2xs"
              wrap="wrap"
              gap={3}
            >
              <Box>
                <Text fontSize="lg" fontWeight="800" color={textColor} lineHeight="1.2">
                  {SECTION_TITLES[activeTab] || "My Account"}
                </Text>
                <Text fontSize="xs" color={mutedText}>
                  Manage your account, orders, addresses & followed local stores
                </Text>
              </Box>
              <HStack spacing={2}>
                <Badge colorScheme="purple" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs">
                  {followedShops.length} Following
                </Badge>
                <Badge colorScheme="blue" variant="subtle" borderRadius="full" px={3} py={1} fontSize="xs">
                  {isMounted ? cartStore.totalItems : 0} In Cart
                </Badge>
              </HStack>
            </Flex>

            {desktopTab === "cart" ? (
              <CartSection />
            ) : (
              <Card
                borderRadius="2xl"
                boxShadow="sm"
                bg={cardBg}
                border="1px solid"
                borderColor={borderColor}
              >
                <CardBody p={{ base: 3.5, sm: 5, md: 5 }}>
                  {desktopTab === "details" && <ProfileSection user={user} />}
                  {desktopTab === "orders" && <OrdersSection />}
                  {desktopTab === "addresses" && <AddressesSection />}
                  {desktopTab === "wallet" && <WalletSection />}
                  {activeTab === "following" && (
                    <VStack align="stretch" spacing={3.5}>
                      <Flex
                        justify="space-between"
                        align="center"
                        pb={3}
                        borderBottom="1px solid"
                        borderColor={borderColor}
                      >
                        <Box>
                          <Text
                            fontSize={{ base: "md", md: "lg" }}
                            fontWeight="700"
                            lineHeight="1.25"
                            letterSpacing="-0.01em"
                            color={textColor}
                          >
                            Following Shops
                          </Text>
                          <Text fontSize="xs" color={mutedText}>
                            Shops you follow appear first in Explore Deals & Offers
                          </Text>
                        </Box>
                        <Button size="sm" colorScheme="purple" variant="outline" borderRadius="xl" onClick={() => router.push("/shops")}>
                          Discover Shops
                        </Button>
                      </Flex>
                      {followedLoading ? (
                        <Text fontSize="sm" color={mutedText}>Loading followed shops...</Text>
                      ) : followedShops.length === 0 ? (
                        <Box p={8} textAlign="center" borderRadius="2xl" bg={softTileBg} border="1px dashed" borderColor={borderColor}>
                          <Text fontWeight="700" color={textColor} mb={1}>No followed shops yet</Text>
                          <Text fontSize="xs" color={mutedText} mb={4}>Follow local shops to see their latest deals and get new arrival alerts.</Text>
                          <Button size="sm" colorScheme="purple" borderRadius="xl" onClick={() => router.push("/shops")}>
                            Browse Shops
                          </Button>
                        </Box>
                      ) : (
                        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={3}>
                          {followedShops.map((shop: any) => (
                            <Flex
                              key={shop._id}
                              p={3.5}
                              borderRadius="xl"
                              bg={softTileBg}
                              border="1px solid"
                              borderColor={borderColor}
                              align="center"
                              justify="space-between"
                              gap={3}
                            >
                              <HStack spacing={3} minW={0} flex={1} cursor="pointer" onClick={() => router.push(`/shop?id=${shop._id}`)}>
                                <Avatar size="sm" name={shop.name} src={shop.logo?.url} />
                                <Box minW={0}>
                                  <Text fontSize="sm" fontWeight="700" color={textColor} noOfLines={1}>{shop.name}</Text>
                                  <Text fontSize="xs" color={mutedText} noOfLines={1}>{[shop.city, shop.state].filter(Boolean).join(", ") || "Local Store"}</Text>
                                </Box>
                              </HStack>
                              <Button
                                size="xs"
                                variant="outline"
                                colorScheme="purple"
                                borderRadius="lg"
                                isLoading={unfollowingShopId === String(shop._id)}
                                isDisabled={unfollowingShopId === String(shop._id)}
                                onClick={() => void handleUnfollowShop(String(shop._id))}
                              >
                                Unfollow
                              </Button>
                            </Flex>
                          ))}
                        </SimpleGrid>
                      )}
                    </VStack>
                  )}
                </CardBody>
              </Card>
            )}
          </Box>
        </Grid>
      </Box>

      {/* ===================================================================
          2. MOBILE NATIVE APP VIEW (Flipkart / Amazon / Swiggy Rich Style)
         =================================================================== */}
      <Box display={{ base: "block", md: "none" }} bg={mobileCanvasBg} mx={-3.5} px={3.5} pt={mobileSelectedTab ? 0 : 1} pb={6}>
        {mobileSelectedTab === null ? (
          <MotionBox
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            {/* 1. Rich Branded Identity Card */}
            <Box
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              boxShadow={cardShadow}
              overflow="hidden"
              mb={4}
            >
              <Box
                h="6px"
                bgGradient="linear(to-r, #5B21B6, #7C3AED, #4F46E5)"
              />
              <Flex align="center" justify="space-between" gap={3} p={4}>
                <HStack spacing={3.5} minW={0} flex="1">
                  <Box position="relative" flexShrink={0}>
                    <Avatar
                      name={user.name}
                      src={user.avatar || "/placeholder.svg"}
                      size="md"
                      border="2px solid"
                      borderColor="purple.400"
                      bg="purple.50"
                    />
                    <Box
                      position="absolute"
                      bottom="0"
                      right="0"
                      w="12px"
                      h="12px"
                      rounded="full"
                      bg="green.400"
                      border="2px solid"
                      borderColor={cardBg}
                    />
                  </Box>
                  <Box minW={0} flex="1">
                    <HStack spacing={1.5} align="center">
                      <Text
                        fontSize="md"
                        fontWeight="800"
                        color={textColor}
                        letterSpacing="-0.01em"
                        textTransform="capitalize"
                        noOfLines={1}
                      >
                        Hey, {user.name.split(" ")[0]}
                      </Text>
                      <Badge
                        colorScheme="green"
                        variant="subtle"
                        borderRadius="full"
                        px={2}
                        py={0.5}
                        fontSize="9px"
                        fontWeight="800"
                        flexShrink={0}
                      >
                        Verified
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" color={mutedText} fontWeight="500" noOfLines={1} mt={0.5}>
                      {user.phone || user.email || "Manage your account"}
                    </Text>
                  </Box>
                </HStack>

                <Button
                  size="xs"
                  variant="outline"
                  borderColor={borderColor}
                  bg={softTileBg}
                  color={textColor}
                  borderRadius="full"
                  px={3}
                  h="30px"
                  leftIcon={<FiEdit2 size={11} />}
                  fontWeight="700"
                  flexShrink={0}
                  onClick={() => handleMobileSelectTab("details")}
                >
                  Edit
                </Button>
              </Flex>
            </Box>

            <RoleSwitch mb={4} />

            {/* 2. Flipkart-Style 2x2 Tactile Quick Action Grid */}
            <SimpleGrid columns={2} spacing={2.5} mb={4}>
              <Flex
                as="button"
                type="button"
                bg={cardBg}
                borderRadius="2xl"
                border="1px solid"
                borderColor={borderColor}
                boxShadow={cardShadow}
                px={3}
                py={3}
                align="center"
                textAlign="left"
                _active={{ transform: "scale(0.98)", bg: menuActiveBg }}
                transition="all 0.14s ease"
                onClick={() => handleMobileSelectTab("orders")}
              >
                <HStack spacing={2.5} minW={0} w="full">
                  <Flex
                    w="36px"
                    h="36px"
                    rounded="xl"
                    bg={iconTileOrangeBg}
                    color={iconColorOrange}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FaBox} boxSize={4} />
                  </Flex>
                  <Box minW={0} flex="1">
                    <Text fontSize="13px" fontWeight="800" color={textColor} lineHeight="1.25" noOfLines={1} whiteSpace="nowrap">
                      Orders
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      Track & rate
                    </Text>
                  </Box>
                </HStack>
              </Flex>

              <Flex
                as="button"
                type="button"
                bg={cardBg}
                borderRadius="2xl"
                border="1px solid"
                borderColor={borderColor}
                boxShadow={cardShadow}
                px={3}
                py={3}
                align="center"
                textAlign="left"
                _active={{ transform: "scale(0.98)", bg: menuActiveBg }}
                transition="all 0.14s ease"
                onClick={() => handleMobileSelectTab("following")}
              >
                <HStack spacing={2.5} minW={0} w="full">
                  <Flex
                    w="36px"
                    h="36px"
                    rounded="xl"
                    bg={iconTilePinkBg}
                    color={iconColorPink}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FaHeart} boxSize={4} />
                  </Flex>
                  <Box minW={0} flex="1">
                    <Text fontSize="13px" fontWeight="800" color={textColor} lineHeight="1.25" noOfLines={1} whiteSpace="nowrap">
                      Following
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      {followedShops.length} {followedShops.length === 1 ? "shop" : "shops"}
                    </Text>
                  </Box>
                </HStack>
              </Flex>

              <Flex
                as="button"
                type="button"
                bg={cardBg}
                borderRadius="2xl"
                border="1px solid"
                borderColor={borderColor}
                boxShadow={cardShadow}
                px={3}
                py={3}
                align="center"
                textAlign="left"
                _active={{ transform: "scale(0.98)", bg: menuActiveBg }}
                transition="all 0.14s ease"
                onClick={() => handleMobileSelectTab("cart")}
              >
                <HStack spacing={2.5} minW={0} w="full">
                  <Flex
                    w="36px"
                    h="36px"
                    rounded="xl"
                    bg={iconTileBlueBg}
                    color={iconColorBlue}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FaShoppingCart} boxSize={4} />
                  </Flex>
                  <Box minW={0} flex="1">
                    <Text fontSize="13px" fontWeight="800" color={textColor} lineHeight="1.25" noOfLines={1} whiteSpace="nowrap">
                      My Cart
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      {isMounted ? cartStore.totalItems : 0} items
                    </Text>
                  </Box>
                </HStack>
              </Flex>

              <Flex
                as="button"
                type="button"
                bg={cardBg}
                borderRadius="2xl"
                border="1px solid"
                borderColor={borderColor}
                boxShadow={cardShadow}
                px={3}
                py={3}
                align="center"
                textAlign="left"
                _active={{ transform: "scale(0.98)", bg: menuActiveBg }}
                transition="all 0.14s ease"
                onClick={() => handleMobileSelectTab("addresses")}
              >
                <HStack spacing={2.5} minW={0} w="full">
                  <Flex
                    w="36px"
                    h="36px"
                    rounded="xl"
                    bg={iconTileTealBg}
                    color={iconColorTeal}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={FaHome} boxSize={4} />
                  </Flex>
                  <Box minW={0} flex="1">
                    <Text fontSize="13px" fontWeight="800" color={textColor} lineHeight="1.25" noOfLines={1} whiteSpace="nowrap">
                      Addresses
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      {addresses?.length || 0} saved
                    </Text>
                  </Box>
                </HStack>
              </Flex>
            </SimpleGrid>

            {/* 3. Featured Seller Studio / Local Shops Spotlight Banner */}
            {isSellerOrAdmin ? (
              <Flex
                as="button"
                type="button"
                w="full"
                background={spotlightBg}
                border="1px solid"
                borderColor={spotlightBorder}
                borderRadius="2xl"
                p={4}
                mb={5}
                align="center"
                justify="space-between"
                textAlign="left"
                _active={{ transform: "scale(0.99)" }}
                transition="all 0.14s ease"
                onClick={() => router.push("/dashboard")}
              >
                <HStack spacing={3.5} minW={0}>
                  <Flex
                    w="42px"
                    h="42px"
                    rounded="xl"
                    bgGradient="linear(135deg, #6D28D9, #4F46E5)"
                    color="white"
                    align="center"
                    justify="center"
                    flexShrink={0}
                    boxShadow="0 4px 12px rgba(109, 40, 217, 0.28)"
                  >
                    <Icon as={FaStore} boxSize={4} />
                  </Flex>
                  <Box minW={0}>
                    <Text fontWeight="800" fontSize="sm" color={textColor}>
                      Seller Dashboard
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      Manage products, orders & ledger
                    </Text>
                  </Box>
                </HStack>
                <Badge
                  colorScheme="purple"
                  variant="solid"
                  borderRadius="full"
                  px={3}
                  py={1}
                  fontSize="10px"
                  fontWeight="700"
                  flexShrink={0}
                >
                  Open
                </Badge>
              </Flex>
            ) : (
              <Flex
                as="button"
                type="button"
                w="full"
                background={spotlightBg}
                border="1px solid"
                borderColor={spotlightBorder}
                borderRadius="2xl"
                p={4}
                mb={5}
                align="center"
                justify="space-between"
                textAlign="left"
                _active={{ transform: "scale(0.99)" }}
                transition="all 0.14s ease"
                onClick={() => router.push("/shops")}
              >
                <HStack spacing={3.5} minW={0}>
                  <Flex
                    w="42px"
                    h="42px"
                    rounded="xl"
                    bgGradient="linear(135deg, #6D28D9, #4F46E5)"
                    color="white"
                    align="center"
                    justify="center"
                    flexShrink={0}
                    boxShadow="0 4px 12px rgba(109, 40, 217, 0.28)"
                  >
                    <Icon as={FaStore} boxSize={4} />
                  </Flex>
                  <Box minW={0}>
                    <Text fontWeight="800" fontSize="sm" color={textColor}>
                      Explore Local Shops
                    </Text>
                    <Text fontSize="11px" color={mutedText} fontWeight="500" noOfLines={1}>
                      Follow neighborhood stores for fresh deals
                    </Text>
                  </Box>
                </HStack>
                <Badge
                  colorScheme="purple"
                  variant="solid"
                  borderRadius="full"
                  px={3}
                  py={1}
                  fontSize="10px"
                  fontWeight="700"
                  flexShrink={0}
                >
                  Browse
                </Badge>
              </Flex>
            )}

            {/* 4. Account Settings */}
            <Text
              fontSize="11px"
              fontWeight="800"
              color={mutedText}
              textTransform="uppercase"
              letterSpacing="wider"
              px={1.5}
              mb={2}
            >
              Account Settings
            </Text>

            <Box
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              boxShadow={cardShadow}
              overflow="hidden"
              mb={5}
            >
              <VStack
                spacing={0}
                align="stretch"
                divider={<Divider borderColor={borderColor} />}
              >
                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => handleMobileSelectTab("wallet")}
                  textAlign="left"
                >
                  <HStack spacing={3}>
                    <Flex w="34px" h="34px" rounded="xl" bg={iconTileBg} color={iconColorPurple} align="center" justify="center">
                      <Icon as={FaWallet} boxSize={3.5} />
                    </Flex>
                    <Box>
                      <HStack spacing={2}>
                        <Text fontWeight="700" fontSize="sm" color={textColor}>
                          Wallet &amp; Referrals
                        </Text>
                        <Badge colorScheme="purple" borderRadius="full" px={2} fontSize="10px">
                          ₹{Number((authUser as any)?.wallet || 0).toLocaleString("en-IN")}
                        </Badge>
                      </HStack>
                      <Text fontSize="11px" color={mutedText}>
                        Cashback points &amp; invite friends for ₹50
                      </Text>
                    </Box>
                  </HStack>
                  <Icon as={FiChevronRight} color={mutedText} />
                </Flex>

                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => handleMobileSelectTab("details")}
                  textAlign="left"
                >
                  <HStack spacing={3}>
                    <Flex w="34px" h="34px" rounded="xl" bg={iconTileBg} color={iconColorPurple} align="center" justify="center">
                      <Icon as={FaUser} boxSize={3.5} />
                    </Flex>
                    <Box>
                      <Text fontWeight="700" fontSize="sm" color={textColor}>
                        Profile & Contact Details
                      </Text>
                      <Text fontSize="11px" color={mutedText}>
                        Update name, phone & email
                      </Text>
                    </Box>
                  </HStack>
                  <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                </Flex>

                {kycInvites.length > 0 && (
                  <Flex
                    as="button"
                    type="button"
                    w="full"
                    align="center"
                    justify="space-between"
                    px={4}
                    py={3.5}
                    _active={{ bg: menuActiveBg }}
                    onClick={() => router.push(needsTechnicianKyc || !hasVerifiedTechnician ? "/services/kyc" : "/services/jobs")}
                    textAlign="left"
                  >
                    <HStack spacing={3}>
                      <Flex
                        w="34px"
                        h="34px"
                        rounded="xl"
                        bg={needsTechnicianKyc ? iconTileOrangeBg : iconTileTealBg}
                        color={needsTechnicianKyc ? "orange.500" : "teal.500"}
                        align="center"
                        justify="center"
                      >
                        <Icon as={FiShield} boxSize={4} />
                      </Flex>
                      <Box>
                        <HStack spacing={2}>
                          <Text fontWeight="700" fontSize="sm" color={textColor}>
                            {needsTechnicianKyc ? "Technician KYC" : "Technician & Jobs"}
                          </Text>
                          <Badge colorScheme={needsTechnicianKyc ? "orange" : hasVerifiedTechnician ? "green" : "purple"} borderRadius="full" fontSize="2xs" px={2}>
                            {needsTechnicianKyc ? "Action Needed" : hasVerifiedTechnician ? "Verified" : "Pending"}
                          </Badge>
                        </HStack>
                        <Text fontSize="11px" color={mutedText}>
                          {needsTechnicianKyc ? "Upload live selfie & ID to start getting jobs" : "View verification status & assigned jobs"}
                        </Text>
                      </Box>
                    </HStack>
                    <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                  </Flex>
                )}

                {isSellerOrAdmin && (
                  <Flex
                    as="button"
                    type="button"
                    w="full"
                    align="center"
                    justify="space-between"
                    px={4}
                    py={3.5}
                    _active={{ bg: menuActiveBg }}
                    onClick={() => router.push("/shops")}
                    textAlign="left"
                  >
                    <HStack spacing={3}>
                      <Flex w="34px" h="34px" rounded="xl" bg={iconTileIndigoBg} color={iconColorIndigo} align="center" justify="center">
                        <Icon as={FaStore} boxSize={3.5} />
                      </Flex>
                      <Box>
                        <Text fontWeight="700" fontSize="sm" color={textColor}>
                          Explore Local Shops
                        </Text>
                        <Text fontSize="11px" color={mutedText}>
                          Discover & follow neighborhood stores
                        </Text>
                      </Box>
                    </HStack>
                    <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                  </Flex>
                )}

                <Flex align="center" justify="space-between" px={4} py={3.5} wrap="wrap" gap={2}>
                  <HStack spacing={3}>
                    <Flex
                      w="34px"
                      h="34px"
                      rounded="xl"
                      bg={iconTileIndigoBg}
                      color={iconColorIndigo}
                      align="center"
                      justify="center"
                    >
                      <Icon as={FiBell} boxSize={3.5} />
                    </Flex>
                    <Box>
                      <Text fontWeight="700" fontSize="sm" color={textColor}>
                        Push Notifications
                      </Text>
                      <Text fontSize="11px" color={mutedText}>
                        {notifPrefs.pushEnabled
                          ? "Receive order, wallet & alert pushes"
                          : "Mobile push notifications muted"}
                      </Text>
                    </Box>
                  </HStack>
                  <Switch
                    size="md"
                    colorScheme="purple"
                    isChecked={notifPrefs.pushEnabled}
                    isDisabled={notifPrefSaving}
                    onChange={(e) => handleToggleNotifPref("pushEnabled", e.target.checked)}
                  />
                </Flex>

                {notifPrefs.pushEnabled && (
                  <Flex align="center" justify="space-between" px={4} py={3} wrap="wrap" gap={2}>
                    <Box pl={11}>
                      <Text fontWeight="600" fontSize="xs" color={textColor}>
                        Offers & Deals Alerts
                      </Text>
                      <Text fontSize="11px" color={mutedText}>
                        Promotional broadcasts & cashback deals
                      </Text>
                    </Box>
                    <Switch
                      size="sm"
                      colorScheme="purple"
                      isChecked={notifPrefs.offersEnabled}
                      isDisabled={notifPrefSaving}
                      onChange={(e) => handleToggleNotifPref("offersEnabled", e.target.checked)}
                    />
                  </Flex>
                )}

                <Flex align="center" justify="space-between" px={4} py={3.5} wrap="wrap" gap={2}>
                  <Box>
                    <Text fontWeight="700" fontSize="sm" color={textColor}>
                      Appearance
                    </Text>
                    <Text fontSize="11px" color={mutedText}>
                      Switch light or dark theme
                    </Text>
                  </Box>
                  <ThemeModeSwitcher size="sm" />
                </Flex>
              </VStack>
            </Box>

            {/* 5. Information & Legal */}
            <Text
              fontSize="11px"
              fontWeight="800"
              color={mutedText}
              textTransform="uppercase"
              letterSpacing="wider"
              px={1.5}
              mb={2}
            >
              More Information
            </Text>

            <Box
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              boxShadow={cardShadow}
              overflow="hidden"
              mb={5}
            >
              <VStack
                spacing={0}
                align="stretch"
                divider={<Divider borderColor={borderColor} />}
              >
                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => window.open(SUPPORT_CHAT_URL, "_blank", "noopener")}
                  textAlign="left"
                >
                  <Text fontWeight="600" fontSize="sm" color={textColor}>
                    Chat on WhatsApp
                  </Text>
                  <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                </Flex>

                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => router.push("/about")}
                  textAlign="left"
                >
                  <Text fontWeight="600" fontSize="sm" color={textColor}>
                    About Business Sahayata
                  </Text>
                  <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                </Flex>

                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => router.push("/privacy")}
                  textAlign="left"
                >
                  <Text fontWeight="600" fontSize="sm" color={textColor}>
                    Privacy Policy
                  </Text>
                  <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                </Flex>

                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3.5}
                  _active={{ bg: menuActiveBg }}
                  onClick={() => router.push("/terms")}
                  textAlign="left"
                >
                  <Text fontWeight="600" fontSize="sm" color={textColor}>
                    Terms & Conditions
                  </Text>
                  <Icon as={FiChevronRight} color={mutedText} boxSize={4} />
                </Flex>
              </VStack>
            </Box>

            {/* 6. High-Contrast Sign Out Card */}
            <Box
              as="button"
              type="button"
              w="full"
              bg={cardBg}
              borderRadius="2xl"
              border="1px solid"
              borderColor={logoutBorderColor}
              boxShadow={cardShadow}
              px={4}
              py={3.5}
              mb={4}
              _active={{ bg: logoutCardBg, transform: "scale(0.99)" }}
              transition="all 0.14s ease"
              onClick={onLogoutOpen}
            >
              <Flex align="center" justify="space-between">
                <HStack spacing={3}>
                  <Flex w="34px" h="34px" rounded="xl" bg={logoutIconTileBg} color={logoutMutedText} align="center" justify="center">
                    <Icon as={FaSignOutAlt} boxSize={3.5} />
                  </Flex>
                  <Text fontWeight="800" fontSize="sm" color={logoutMutedText}>
                    Log out
                  </Text>
                </HStack>
                <Icon as={FiChevronRight} color={logoutMutedText} boxSize={4} />
              </Flex>
            </Box>

            <Text textAlign="center" fontSize="11px" color={mutedText} fontWeight="600">
              Business Sahayata • Local Marketplace
            </Text>
          </MotionBox>
        ) : (
          <Box>
            <Flex
              position="sticky"
              top={0}
              zIndex={20}
              bg={headerBg}
              backdropFilter="blur(12px)"
              borderBottom="1px solid"
              borderColor={borderColor}
              mx={-3.5}
              px={3.5}
              py={2.5}
              align="center"
              justify="space-between"
              mb={4}
            >
              <HStack spacing={2} align="center">
                <IconButton
                  aria-label="Back to Account Options"
                  icon={<Icon as={FiArrowLeft} boxSize={5} />}
                  variant="ghost"
                  rounded="full"
                  size="sm"
                  onClick={handleMobileBack}
                  color={textColor}
                />
                <Text fontSize="md" fontWeight="800" color={textColor}>
                  {SECTION_TITLES[mobileSelectedTab] || "Account"}
                </Text>
              </HStack>

              {mobileSelectedTab === "cart" && isMounted && cartStore.totalItems > 0 && (
                <Badge
                  colorScheme="purple"
                  variant="subtle"
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  fontSize="2xs"
                >
                  {cartStore.totalItems} items
                </Badge>
              )}

              {mobileSelectedTab === "orders" && (
                <Button
                  size="xs"
                  variant="outline"
                  borderColor={borderColor}
                  borderRadius="full"
                  px={3}
                  h="28px"
                  leftIcon={<Icon as={FiRefreshCw} boxSize={3} />}
                  fontWeight="700"
                  color={textColor}
                  onClick={() => window.dispatchEvent(new CustomEvent("bs:refresh-orders"))}
                >
                  Refresh
                </Button>
              )}

              {mobileSelectedTab === "addresses" && (
                <Button
                  size="xs"
                  colorScheme="purple"
                  borderRadius="full"
                  px={3}
                  h="28px"
                  fontWeight="700"
                  onClick={() => window.dispatchEvent(new CustomEvent("bs:add-address"))}
                >
                  + Add new
                </Button>
              )}
            </Flex>

            <MotionBox
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              pb={4}
            >
              {phoneTab === "details" && <ProfileSection user={user} />}
              {phoneTab === "cart" && <CartSection />}
              {phoneTab === "orders" && <OrdersSection />}
              {phoneTab === "addresses" && <AddressesSection />}
              {mobileSelectedTab === "following" && (
                <VStack align="stretch" spacing={3}>
                  {followedLoading ? (
                    <Text fontSize="sm" color={mutedText} p={2}>Loading followed shops...</Text>
                  ) : followedShops.length === 0 ? (
                    <Card borderRadius="2xl" bg={cardBg} border="1px solid" borderColor={borderColor} p={6} textAlign="center">
                      <Text fontWeight="700" color={textColor} mb={1}>No followed shops yet</Text>
                      <Text fontSize="xs" color={mutedText} mb={4}>Follow local shops to get deal alerts and new arrival updates.</Text>
                      <Button size="sm" colorScheme="purple" borderRadius="xl" onClick={() => router.push("/shops")}>
                        Explore Shops
                      </Button>
                    </Card>
                  ) : (
                    followedShops.map((shop: any) => (
                      <Flex
                        key={shop._id}
                        p={3.5}
                        borderRadius="2xl"
                        bg={cardBg}
                        border="1px solid"
                        borderColor={borderColor}
                        align="center"
                        justify="space-between"
                        gap={3}
                      >
                        <HStack spacing={3} minW={0} flex={1} onClick={() => router.push(`/shop?id=${shop._id}`)}>
                          <Avatar size="sm" name={shop.name} src={shop.logo?.url} />
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="700" color={textColor} noOfLines={1}>{shop.name}</Text>
                            <Text fontSize="2xs" color={mutedText} noOfLines={1}>{[shop.city, shop.state].filter(Boolean).join(", ") || "Local Store"}</Text>
                          </Box>
                        </HStack>
                        <Button
                          size="xs"
                          variant="outline"
                          colorScheme="purple"
                          borderRadius="lg"
                          isLoading={unfollowingShopId === String(shop._id)}
                          isDisabled={unfollowingShopId === String(shop._id)}
                          onClick={() => void handleUnfollowShop(String(shop._id))}
                        >
                          Unfollow
                        </Button>
                      </Flex>
                    ))
                  )}
                </VStack>
              )}
              {mobileSelectedTab === "wallet" && <WalletSection />}
            </MotionBox>
          </Box>
        )}
      </Box>

      <ConfirmationModal
        isOpen={isLogoutOpen}
        onClose={onLogoutClose}
        onConfirm={handleLogout}
        title="Logout Confirmation"
        message="Are you sure you want to logout?"
        confirmText="Logout"
        cancelText="Cancel"
        confirmButtonProps={{ colorScheme: "red" }}
      />
    </Box>
  );
});

export default memo(AccountPage);

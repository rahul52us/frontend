"use client";

import {
  Badge,
  Box,
  Button,
  Circle,
  Divider,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useCallback, useEffect, useState } from "react";
import {
  FiArrowRight,
  FiClock,
  FiEdit2,
  FiExternalLink,
  FiMousePointer,
  FiPlusCircle,
  FiRefreshCw,
  FiSend,
  FiTrash2,
  FiZap,
} from "react-icons/fi";
import ConfirmationModal from "../../../component/common/ConfirmationModal/ConfirmationModal";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import CustomInput from "../../../component/config/component/customInput/CustomInput";
import { notifyError, notifySuccess } from "../../../config/utils/notification";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import {
  MerchantBadge,
  merchantGhostButtonProps,
  MerchantStatCard,
} from "../../components/common/merchantDashboardUI";

export type FlashDealTheme = "purple" | "teal" | "sunset" | "midnight";

export interface FlashDealItem {
  id: string;
  _id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  discountLabel?: string;
  bannerImageUrl?: string;
  targetUrl: string;
  ctaText: string;
  themeGradient: FlashDealTheme;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: number;
  clickCount: number;
  lastBroadcastAt?: string;
  computedStatus?: "live" | "upcoming" | "expired" | "paused";
}

const THEME_GRADIENTS: Record<FlashDealTheme, string> = {
  purple: "linear-gradient(135deg, #4c1d95 0%, #6d28d9 50%, #7c3aed 100%)",
  teal: "linear-gradient(135deg, #042f2e 0%, #065f68 55%, #0d9488 100%)",
  sunset: "linear-gradient(135deg, #9a3412 0%, #ea580c 55%, #f59e0b 100%)",
  midnight: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)",
};

const TARGET_PRESETS = [
  { label: "Shops", url: "/shops" },
  { label: "Products", url: "/products" },
  { label: "Categories", url: "/categories" },
  { label: "Wallet & Referrals", url: "/account?tab=wallet" },
];

const toLocalInputValue = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

export default function FlashDealsAdminPanel({
  openCreateTrigger = 0,
}: {
  openCreateTrigger?: number;
}) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [broadcastingId, setBroadcastingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "live" | "upcoming" | "paused" | "expired"
  >("all");
  const [deals, setDeals] = useState<FlashDealItem[]>([]);
  const [stats, setStats] = useState({ total: 0, live: 0, upcoming: 0, totalClicks: 0 });
  const [editingDeal, setEditingDeal] = useState<FlashDealItem | null>(null);
  const [dealToDelete, setDealToDelete] = useState<FlashDealItem | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [badgeText, setBadgeText] = useState("FLASH DEAL");
  const [discountLabel, setDiscountLabel] = useState("UP TO 30% OFF");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("/shops");
  const [ctaText, setCtaText] = useState("Shop Now");
  const [themeGradient, setThemeGradient] = useState<FlashDealTheme>("purple");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const surfaceBg = dashboardPalette.surface;
  const shellBg = dashboardPalette.surfaceSoft;
  const borderCol = dashboardPalette.border;
  const textCol = dashboardPalette.text;
  const textMuted = dashboardPalette.textMuted;

  const loadDeals = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axios.get("/flash-deals/admin", {
        params: { page: 1, limit: 30, status: statusFilter },
      });
      const resData = data?.data;
      setDeals(Array.isArray(resData?.items) ? resData.items : []);
      if (resData?.stats) setStats(resData.stats);
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to load flash deals.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  useEffect(() => {
    if (openCreateTrigger > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateTrigger]);

  const openCreate = () => {
    const now = new Date();
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    setEditingDeal(null);
    setTitle("");
    setSubtitle("");
    setBadgeText("FLASH DEAL");
    setDiscountLabel("UP TO 30% OFF");
    setBannerImageUrl("");
    setTargetUrl("/shops");
    setCtaText("Shop Now");
    setThemeGradient("purple");
    setStartsAt(toLocalInputValue(now));
    setEndsAt(toLocalInputValue(end));
    setSortOrder("0");
    onOpen();
  };

  const openEdit = (deal: FlashDealItem) => {
    setEditingDeal(deal);
    setTitle(deal.title || "");
    setSubtitle(deal.subtitle || "");
    setBadgeText(deal.badgeText || "FLASH DEAL");
    setDiscountLabel(deal.discountLabel || "");
    setBannerImageUrl(deal.bannerImageUrl || "");
    setTargetUrl(deal.targetUrl || "/shops");
    setCtaText(deal.ctaText || "Shop Now");
    setThemeGradient(deal.themeGradient || "purple");
    setStartsAt(toLocalInputValue(new Date(deal.startsAt)));
    setEndsAt(toLocalInputValue(new Date(deal.endsAt)));
    setSortOrder(String(deal.sortOrder ?? 0));
    onOpen();
  };

  const applyDurationPreset = (hours: number) => {
    const base = startsAt ? new Date(startsAt) : new Date();
    const end = new Date(base.getTime() + hours * 60 * 60 * 1000);
    setEndsAt(toLocalInputValue(end));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      notifyError("Please enter a Flash Deal title.");
      return;
    }
    if (!endsAt) {
      notifyError("Please select an end date & time.");
      return;
    }
    const parsedStartMs = startsAt ? new Date(startsAt).getTime() : Date.now();
    const parsedEndMs = new Date(endsAt).getTime();
    if (Number.isNaN(parsedStartMs) || Number.isNaN(parsedEndMs) || parsedEndMs <= parsedStartMs) {
      notifyError("End date & time must be after the start date & time.");
      return;
    }

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      badgeText: badgeText.trim() || "FLASH DEAL",
      discountLabel: discountLabel.trim(),
      bannerImageUrl: bannerImageUrl.trim(),
      targetUrl: targetUrl.trim() || "/shops",
      ctaText: ctaText.trim() || "Shop Now",
      themeGradient,
      startsAt: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      setSaving(true);
      if (editingDeal) {
        await axios.put(`/flash-deals/admin/${editingDeal.id}`, payload);
        notifySuccess("Flash deal updated.");
      } else {
        await axios.post("/flash-deals/admin", payload);
        notifySuccess("Flash deal launched.");
      }
      onClose();
      loadDeals();
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to save flash deal.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (deal: FlashDealItem) => {
    try {
      await axios.patch(`/flash-deals/admin/${deal.id}/toggle`);
      setDeals((prev) =>
        prev.map((d) => (d.id === deal.id ? { ...d, isActive: !d.isActive } : d))
      );
      notifySuccess(deal.isActive ? "Flash deal paused." : "Flash deal resumed.");
      loadDeals();
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to update status.");
    }
  };

  const handleBroadcastDeal = async (deal: FlashDealItem) => {
    try {
      setBroadcastingId(deal.id);
      await axios.post(`/flash-deals/admin/${deal.id}/broadcast`);
      notifySuccess(`"${deal.title}" promoted to users via Broadcast Center!`);
      loadDeals();
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to broadcast deal.");
    } finally {
      setBroadcastingId(null);
    }
  };

  const handleDelete = async () => {
    if (!dealToDelete) return;
    try {
      await axios.delete(`/flash-deals/admin/${dealToDelete.id}`);
      notifySuccess("Flash deal deleted.");
      setDealToDelete(null);
      loadDeals();
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to delete flash deal.");
    }
  };

  return (
    <Box>
      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 3, md: 4 }} mb={5}>
        <MerchantStatCard
          label="Total Flash Deals"
          value={stats.total}
          icon={FiZap}
          variant="panel"
          iconColor={dashboardPalette.accentStrong}
          iconBg="rgba(99, 102, 241, 0.12)"
        />
        <MerchantStatCard
          label="Live on Home"
          value={stats.live}
          icon={FiClock}
          variant="panel"
          iconColor={dashboardPalette.success}
          iconBg="rgba(70, 201, 139, 0.14)"
          valueColor={dashboardPalette.success}
        />
        <MerchantStatCard
          label="Upcoming"
          value={stats.upcoming}
          icon={FiClock}
          variant="panel"
          iconColor="#7c3aed"
          iconBg="rgba(124, 58, 237, 0.12)"
        />
        <MerchantStatCard
          label="Banner Clicks"
          value={stats.totalClicks}
          icon={FiMousePointer}
          variant="panel"
          iconColor="#ea580c"
          iconBg="rgba(234, 88, 12, 0.12)"
        />
      </SimpleGrid>

      <Flex justify="space-between" align="center" mb={4} flexWrap="wrap" gap={3}>
        <HStack spacing={2} flexWrap="wrap">
          {[
            { key: "all", label: "All Deals" },
            { key: "live", label: "Live Now" },
            { key: "upcoming", label: "Upcoming" },
            { key: "paused", label: "Paused" },
            { key: "expired", label: "Expired" },
          ].map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <Button
                key={tab.key}
                size="xs"
                onClick={() => setStatusFilter(tab.key as any)}
                bg={active ? "var(--color-primary, #065F68)" : surfaceBg}
                color={active ? "white" : textMuted}
                border="1px solid"
                borderColor={active ? "var(--color-primary, #065F68)" : borderCol}
                borderRadius="10px"
                px={3.5}
                py={4}
                fontWeight="700"
              >
                {tab.label}
              </Button>
            );
          })}
        </HStack>

        <HStack spacing={2}>
          <Button
            size="sm"
            leftIcon={<FiRefreshCw />}
            {...merchantGhostButtonProps}
            borderRadius="12px"
            onClick={loadDeals}
            isLoading={loading}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            leftIcon={<FiPlusCircle />}
            bg="var(--color-primary, #065F68)"
            _hover={{ bg: "var(--color-primary-hover, #044249)" }}
            color="white"
            borderRadius="12px"
            px={4}
            onClick={openCreate}
          >
            New Flash Deal
          </Button>
        </HStack>
      </Flex>

      {loading ? (
        <Flex py={12} justify="center" align="center" gap={3}>
          <Spinner size="md" color={dashboardPalette.accent} />
          <Text fontSize="sm" color={textMuted}>
            Loading flash deals...
          </Text>
        </Flex>
      ) : deals.length === 0 ? (
        <VStack
          py={12}
          px={4}
          spacing={3}
          borderRadius="18px"
          border="1px dashed"
          borderColor={borderCol}
          bg={surfaceBg}
          textAlign="center"
        >
          <Circle size="48px" bg={shellBg} border="1px solid" borderColor={borderCol}>
            <Icon as={FiZap} boxSize={5} color={dashboardPalette.accentStrong} />
          </Circle>
          <Text fontWeight="800" fontSize="md" color={textCol}>
            No Flash Deals yet
          </Text>
          <Text fontSize="sm" color={textMuted} maxW="420px">
            Create limited-time festival or weekend deals with live countdown timers on the Home
            page, and promote them in 1 click!
          </Text>
          <Button
            leftIcon={<FiPlusCircle />}
            bg="var(--color-primary, #065F68)"
            _hover={{ bg: "var(--color-primary-hover, #044249)" }}
            color="white"
            borderRadius="12px"
            onClick={openCreate}
          >
            Create First Flash Deal
          </Button>
        </VStack>
      ) : (
        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
          {deals.map((deal) => {
            const st = deal.computedStatus || "live";
            const badgeScheme =
              st === "live"
                ? "green"
                : st === "upcoming"
                ? "purple"
                : st === "paused"
                ? "orange"
                : "gray";

            return (
              <Box
                key={deal.id}
                borderRadius="18px"
                border="1px solid"
                borderColor={borderCol}
                bg={surfaceBg}
                overflow="hidden"
              >
                {/* Mini Banner Header matching Home */}
                <Box
                  bg={THEME_GRADIENTS[deal.themeGradient || "purple"]}
                  color="white"
                  p={4}
                  minH="112px"
                  position="relative"
                  overflow="hidden"
                  display="flex"
                  flexDirection="column"
                  justifyContent="center"
                >
                  <Box
                    position="relative"
                    zIndex={2}
                    maxW={deal.bannerImageUrl ? "62%" : "full"}
                    minW={0}
                  >
                    <HStack spacing={2} mb={1}>
                      <Badge bg="whiteAlpha.300" color="white" borderRadius="full" fontSize="10px">
                        {deal.badgeText || "FLASH DEAL"}
                      </Badge>
                      {deal.discountLabel && (
                        <Badge bg="yellow.400" color="gray.900" borderRadius="full" fontSize="10px">
                          {deal.discountLabel}
                        </Badge>
                      )}
                    </HStack>
                    <Text fontWeight="800" fontSize="md" noOfLines={1} textTransform="capitalize">
                      {deal.title}
                    </Text>
                    {deal.subtitle && (
                      <Text fontSize="xs" color="whiteAlpha.900" noOfLines={1}>
                        {deal.subtitle}
                      </Text>
                    )}
                  </Box>
                  {deal.bannerImageUrl && (
                    <Box
                      position="absolute"
                      top={0}
                      right={0}
                      bottom={0}
                      w="48%"
                      zIndex={1}
                      pointerEvents="none"
                      sx={{
                        maskImage:
                          "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
                        WebkitMaskImage:
                          "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
                      }}
                    >
                      <Image
                        src={deal.bannerImageUrl}
                        alt={deal.title}
                        w="full"
                        h="full"
                        objectFit="cover"
                        objectPosition="center 25%"
                      />
                    </Box>
                  )}
                </Box>

                {/* Meta & Controls */}
                <Box p={4}>
                  <Flex justify="space-between" align="center" mb={3} flexWrap="wrap" gap={2}>
                    <HStack spacing={2}>
                      <Badge colorScheme={badgeScheme} borderRadius="full" px={2.5} fontSize="10px">
                        {st.toUpperCase()}
                      </Badge>
                      <MerchantBadge tone="soft">{deal.clickCount || 0} clicks</MerchantBadge>
                    </HStack>
                    <HStack spacing={2}>
                      <Text fontSize="xs" color={textMuted} fontWeight="600">
                        {deal.isActive ? "Active" : "Paused"}
                      </Text>
                      <Switch
                        size="sm"
                        colorScheme="teal"
                        isChecked={deal.isActive}
                        onChange={() => handleToggle(deal)}
                      />
                    </HStack>
                  </Flex>

                  <Text fontSize="xs" color={textMuted} mb={3}>
                    Ends: <strong>{new Date(deal.endsAt).toLocaleString("en-IN")}</strong> · Opens:{" "}
                    <strong>{deal.targetUrl}</strong>
                  </Text>

                  <Divider borderColor={borderCol} mb={3} />

                  <Flex justify="space-between" align="center" gap={2} flexWrap="wrap">
                    <Button
                      size="xs"
                      leftIcon={<FiSend />}
                      colorScheme="purple"
                      variant="outline"
                      borderRadius="10px"
                      isLoading={broadcastingId === deal.id}
                      loadingText="Promoting..."
                      onClick={() => handleBroadcastDeal(deal)}
                    >
                      Promote via Broadcast
                    </Button>
                    <HStack spacing={1}>
                      <IconButton
                        aria-label="Edit deal"
                        icon={<Icon as={FiEdit2} />}
                        size="sm"
                        variant="ghost"
                        borderRadius="10px"
                        onClick={() => openEdit(deal)}
                      />
                      <IconButton
                        aria-label="Delete deal"
                        icon={<Icon as={FiTrash2} />}
                        size="sm"
                        variant="ghost"
                        colorScheme="red"
                        borderRadius="10px"
                        onClick={() => setDealToDelete(deal)}
                      />
                    </HStack>
                  </Flex>
                </Box>
              </Box>
            );
          })}
        </SimpleGrid>
      )}

      {/* Create / Edit Flash Deal Drawer */}
      <CustomDrawer
        open={isOpen}
        close={onClose}
        title={editingDeal ? "Edit Flash Deal" : "New Home Flash Deal"}
        width="540px"
      >
        <VStack spacing={4} align="stretch" pb={6}>
          {/* Exact Home Banner Preview */}
          <Box
            position="relative"
            bg={THEME_GRADIENTS[themeGradient]}
            color="white"
            p={5}
            minH="158px"
            borderRadius="18px"
            overflow="hidden"
            display="flex"
            flexDirection="column"
            justifyContent="center"
            boxShadow="0 12px 28px rgba(15, 23, 42, 0.18)"
          >
            <Box
              position="relative"
              zIndex={2}
              maxW={
                bannerImageUrl.trim() && /^https?:\/\//i.test(bannerImageUrl.trim())
                  ? "62%"
                  : "full"
              }
            >
              <HStack spacing={2} mb={1.5} flexWrap="wrap">
                <Badge
                  bg="whiteAlpha.300"
                  color="white"
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="9px"
                  fontWeight="800"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                >
                  <Icon as={FiZap} boxSize={2.5} />
                  {badgeText || "FLASH DEAL"}
                </Badge>
                {discountLabel && (
                  <Badge
                    bg="yellow.400"
                    color="gray.900"
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="9px"
                    fontWeight="900"
                  >
                    {discountLabel}
                  </Badge>
                )}
              </HStack>
              <Text
                fontWeight="900"
                fontSize="lg"
                lineHeight="1.15"
                noOfLines={1}
                textTransform="capitalize"
              >
                {title.trim() || "Weekend Flash Sale Preview"}
              </Text>
              <Text fontSize="xs" color="whiteAlpha.900" noOfLines={2} mt={1}>
                {subtitle.trim() || "Limited-time offers from verified local stores"}
              </Text>

              {(() => {
                const targetMs = endsAt ? new Date(endsAt).getTime() : Date.now() + 21000000;
                const diffSec = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
                const hrs = String(Math.floor(diffSec / 3600)).padStart(2, "0");
                const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
                const secs = String(diffSec % 60).padStart(2, "0");
                return (
                  <HStack spacing={2} mt={3} flexWrap="wrap">
                    <HStack spacing={1}>
                      {[
                        { val: hrs, unit: "HRS" },
                        { val: mins, unit: "MIN" },
                        { val: secs, unit: "SEC" },
                      ].map((slot) => (
                        <Box
                          key={slot.unit}
                          bg="blackAlpha.400"
                          border="1px solid"
                          borderColor="whiteAlpha.300"
                          borderRadius="8px"
                          px={2}
                          py={0.5}
                          minW="38px"
                          textAlign="center"
                        >
                          <Text fontSize="11px" fontWeight="900" lineHeight="1.1">
                            {slot.val}
                          </Text>
                          <Text fontSize="8px" fontWeight="700" color="whiteAlpha.800">
                            {slot.unit}
                          </Text>
                        </Box>
                      ))}
                    </HStack>
                    <Button
                      size="xs"
                      bg="white"
                      color="gray.900"
                      borderRadius="full"
                      px={3.5}
                      fontWeight="800"
                      rightIcon={<FiArrowRight />}
                    >
                      {ctaText || "Shop Now"}
                    </Button>
                  </HStack>
                );
              })()}
            </Box>

            {bannerImageUrl.trim() && /^https?:\/\//i.test(bannerImageUrl.trim()) && (
              <Box
                position="absolute"
                top={0}
                right={0}
                bottom={0}
                w="52%"
                zIndex={1}
                pointerEvents="none"
                sx={{
                  maskImage: "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
                }}
              >
                <Image
                  src={bannerImageUrl.trim()}
                  alt="Preview"
                  w="full"
                  h="full"
                  objectFit="cover"
                  objectPosition="center 25%"
                />
              </Box>
            )}
          </Box>

          <CustomInput
            type="text"
            name="dealTitle"
            label="Deal Headline"
            placeholder="e.g. Super Saver Electronics & Grocery Fest"
            required
            value={title}
            onChange={(e: any) => setTitle(e.target.value)}
          />

          <CustomInput
            type="text"
            name="dealSubtitle"
            label="Subtitle (Optional)"
            placeholder="e.g. Extra 2% wallet cashback on selected local stores"
            value={subtitle}
            onChange={(e: any) => setSubtitle(e.target.value)}
          />

          <SimpleGrid columns={2} spacing={3}>
            <CustomInput
              type="text"
              name="badgeText"
              label="Badge Text"
              placeholder="FLASH DEAL"
              value={badgeText}
              onChange={(e: any) => setBadgeText(e.target.value)}
            />
            <CustomInput
              type="text"
              name="discountLabel"
              label="Discount Highlight"
              placeholder="UP TO 40% OFF"
              value={discountLabel}
              onChange={(e: any) => setDiscountLabel(e.target.value)}
            />
          </SimpleGrid>

          <SimpleGrid columns={2} spacing={3}>
            <CustomInput
              type="text"
              name="ctaText"
              label="Button Text"
              placeholder="Shop Now"
              value={ctaText}
              onChange={(e: any) => setCtaText(e.target.value)}
            />
            <CustomInput
              type="number"
              name="sortOrder"
              label="Display Order"
              placeholder="0"
              value={sortOrder}
              onChange={(e: any) => setSortOrder(e.target.value)}
            />
          </SimpleGrid>

          <Box>
            <Text fontSize="xs" fontWeight="700" color={textMuted} mb={2}>
              Banner Theme
            </Text>
            <HStack spacing={2}>
              {(["purple", "teal", "sunset", "midnight"] as FlashDealTheme[]).map((t) => (
                <Button
                  key={t}
                  size="xs"
                  bg={THEME_GRADIENTS[t]}
                  color="white"
                  borderRadius="full"
                  border={themeGradient === t ? "2px solid #111827" : "none"}
                  onClick={() => setThemeGradient(t)}
                  textTransform="capitalize"
                  px={3.5}
                >
                  {t}
                </Button>
              ))}
            </HStack>
          </Box>

          <Box>
            <CustomInput
              type="text"
              name="targetUrl"
              label="Redirect URL on Click"
              placeholder="/shops or /products"
              value={targetUrl}
              onChange={(e: any) => setTargetUrl(e.target.value)}
            />
            <HStack spacing={1.5} mt={2} flexWrap="wrap">
              {TARGET_PRESETS.map((p) => (
                <Button
                  key={p.url}
                  size="xs"
                  variant={targetUrl === p.url ? "solid" : "outline"}
                  borderRadius="full"
                  onClick={() => setTargetUrl(p.url)}
                  leftIcon={<FiExternalLink />}
                >
                  {p.label}
                </Button>
              ))}
            </HStack>
          </Box>

          <CustomInput
            type="text"
            name="bannerImageUrl"
            label="Banner Image URL (Optional)"
            placeholder="https://..."
            value={bannerImageUrl}
            onChange={(e: any) => setBannerImageUrl(e.target.value)}
          />

          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            <Box>
              <Text fontSize="xs" fontWeight="700" color={textMuted} mb={1}>
                Starts At
              </Text>
              <Input
                type="datetime-local"
                size="sm"
                borderRadius="10px"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </Box>
            <Box>
              <Text fontSize="xs" fontWeight="700" color={textMuted} mb={1}>
                Ends At *
              </Text>
              <Input
                type="datetime-local"
                size="sm"
                borderRadius="10px"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </Box>
          </SimpleGrid>

          <HStack spacing={1.5} flexWrap="wrap">
            {[
              { label: "+6 Hours", hrs: 6 },
              { label: "+24 Hours", hrs: 24 },
              { label: "+3 Days", hrs: 72 },
              { label: "+7 Days", hrs: 168 },
            ].map((d) => (
              <Button
                key={d.label}
                size="xs"
                variant="outline"
                borderRadius="full"
                onClick={() => applyDurationPreset(d.hrs)}
              >
                {d.label}
              </Button>
            ))}
          </HStack>

          <Divider borderColor={borderCol} />

          <Flex justify="flex-end" gap={2.5}>
            <Button {...merchantGhostButtonProps} borderRadius="12px" onClick={onClose}>
              Cancel
            </Button>
            <Button
              bg="var(--color-primary, #065F68)"
              _hover={{ bg: "var(--color-primary-hover, #044249)" }}
              color="white"
              borderRadius="12px"
              px={6}
              isLoading={saving}
              onClick={handleSave}
            >
              {editingDeal ? "Save Changes" : "Launch Flash Deal"}
            </Button>
          </Flex>
        </VStack>
      </CustomDrawer>

      <ConfirmationModal
        isOpen={Boolean(dealToDelete)}
        onClose={() => setDealToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Flash Deal"
        message={dealToDelete ? `Delete "${dealToDelete.title}"?` : ""}
        confirmText="Delete"
      />
    </Box>
  );
}

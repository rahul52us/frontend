"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Icon,
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  SimpleGrid,
  Skeleton,
  Switch,
  Text,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useCallback, useEffect, useState } from "react";
import { FiAward, FiGift, FiRefreshCw, FiSave, FiShield, FiShoppingBag, FiUsers } from "react-icons/fi";
import { FaWallet } from "react-icons/fa";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import {
  MerchantBadge,
  merchantGhostButtonProps,
  MerchantPageHeader,
  MerchantPageShell,
  MerchantPanel,
  MerchantStatCard,
} from "../../components/common/merchantDashboardUI";
import CashbackShopsDrawer from "./components/CashbackShopsDrawer";
import ReferralTrackingPanel from "./components/ReferralTrackingPanel";
import DeliveryConfigPanel from "./components/DeliveryConfigPanel";
import {
  CashbackShopItem,
  DEFAULT_WALLET_CONFIG,
  ReferralAuditRow,
  WalletConfigState,
} from "./types";

export default function SuperAdminWalletConfigPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"rules" | "tracking">("rules");
  const [config, setConfig] = useState<WalletConfigState>(DEFAULT_WALLET_CONFIG);
  const [savedConfig, setSavedConfig] = useState<WalletConfigState>(DEFAULT_WALLET_CONFIG);
  const { isOpen: isShopDrawerOpen, onOpen: onShopDrawerOpen, onClose: onShopDrawerClose } = useDisclosure();
  const [shops, setShops] = useState<CashbackShopItem[]>([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [shopSearch, setShopSearch] = useState("");
  const [shopFilter, setShopFilter] = useState<"all" | "selected">("all");
  const [shopPage, setShopPage] = useState(1);
  const [shopSummary, setShopSummary] = useState({ totalShops: 0, selectedCount: 0 });
  const [shopPagination, setShopPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [togglingShopId, setTogglingShopId] = useState<string | null>(null);
  const [bulkUpdatingShops, setBulkUpdatingShops] = useState(false);

  const [auditLoading, setAuditLoading] = useState(true);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditStatus, setAuditStatus] = useState<"all" | "rewarded" | "pending">("all");
  const [auditPage, setAuditPage] = useState(1);
  const [auditRows, setAuditRows] = useState<ReferralAuditRow[]>([]);
  const [auditSummary, setAuditSummary] = useState({
    totalReferrals: 0,
    rewardedCount: 0,
    pendingCount: 0,
    totalBonusPaid: 0,
  });
  const [auditPagination, setAuditPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const cardBg = dashboardPalette.surface;
  const subBg = dashboardPalette.surfaceSoft;
  const titleCol = dashboardPalette.text;
  const mutedCol = dashboardPalette.textMuted;

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/wallet/config");
      if (res.data?.data) {
        const loaded: WalletConfigState = {
          referralEnabled: res.data.data.referralEnabled !== false,
          referralRewardRupees: Number(res.data.data.referralRewardRupees ?? 50),
          minOrderForReferral: Number(res.data.data.minOrderForReferral ?? 300),
          cashbackEnabled: res.data.data.cashbackEnabled !== false,
          cashbackRatePercent: Number(res.data.data.cashbackRatePercent ?? 2),
          maxCashbackPerOrder: Number(res.data.data.maxCashbackPerOrder ?? 100),
          minOrderForCashback: Number(res.data.data.minOrderForCashback ?? 50),
          cashbackScope: res.data.data.cashbackScope === "selected" ? "selected" : "all",
          walletRedemptionEnabled: res.data.data.walletRedemptionEnabled !== false,
        };
        setConfig(loaded);
        setSavedConfig(loaded);
        if (res.data.data.cashbackEligibleShopsCount !== undefined) {
          setShopSummary((prev) => ({
            ...prev,
            selectedCount: Number(res.data.data.cashbackEligibleShopsCount || 0),
          }));
        }
      }
    } catch (err: any) {
      toast({
        title: "Failed to load wallet settings",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  const fetchCashbackShops = useCallback(async () => {
    setShopsLoading(true);
    try {
      const res = await axios.get("/wallet/admin/cashback-shops", {
        params: {
          page: shopPage,
          limit: 12,
          filter: shopFilter,
          ...(shopSearch.trim() ? { search: shopSearch.trim() } : {}),
        },
      });
      const d = res.data?.data;
      if (d) {
        setShops(Array.isArray(d.shops) ? d.shops : []);
        if (d.summary) setShopSummary(d.summary);
        if (d.pagination) {
          setShopPagination({
            page: Number(d.pagination.page || 1),
            totalPages: Number(d.pagination.totalPages || 1),
            total: Number(d.pagination.total || 0),
          });
        }
      }
    } catch {
      setShops([]);
    } finally {
      setShopsLoading(false);
    }
  }, [shopFilter, shopPage, shopSearch]);

  useEffect(() => {
    if (!config.cashbackEnabled || config.cashbackScope !== "selected") return;
    const timer = setTimeout(() => {
      void fetchCashbackShops();
    }, 200);
    return () => clearTimeout(timer);
  }, [config.cashbackEnabled, config.cashbackScope, fetchCashbackShops]);

  const handleToggleShopCashback = async (shopId: string, nextEnabled: boolean) => {
    setTogglingShopId(shopId);
    try {
      const res = await axios.patch(`/wallet/admin/cashback-shops/${shopId}`, {
        enabled: nextEnabled,
      });
      setShops((prev) =>
        prev.map((s) => (s._id === shopId ? { ...s, enabled: nextEnabled } : s))
      );
      if (res.data?.data?.selectedCount !== undefined) {
        setShopSummary((prev) => ({ ...prev, selectedCount: Number(res.data.data.selectedCount) }));
      }
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err?.response?.data?.message || "Could not update shop.",
        status: "error",
        duration: 2500,
      });
    } finally {
      setTogglingShopId(null);
    }
  };

  const handleBulkShopCashback = async (action: "enable_all" | "disable_all") => {
    setBulkUpdatingShops(true);
    try {
      const res = await axios.post("/wallet/admin/cashback-shops/bulk", {
        action,
        ...(shopSearch.trim() ? { search: shopSearch.trim() } : {}),
      });
      toast({
        title: action === "enable_all" ? "Shops Enabled" : "Shops Disabled",
        description: res.data?.message || "Updated cashback shops.",
        status: "success",
        duration: 2500,
      });
      await fetchCashbackShops();
    } catch (err: any) {
      toast({
        title: "Bulk update failed",
        description: err?.response?.data?.message || "Could not update shops.",
        status: "error",
        duration: 2500,
      });
    } finally {
      setBulkUpdatingShops(false);
    }
  };

  const fetchReferralAudit = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await axios.get("/wallet/admin/referrals", {
        params: {
          page: auditPage,
          limit: 12,
          status: auditStatus,
          ...(auditSearch.trim() ? { search: auditSearch.trim() } : {}),
        },
      });
      const d = res.data?.data;
      if (d) {
        setAuditRows(Array.isArray(d.referrals) ? d.referrals : []);
        if (d.summary) setAuditSummary(d.summary);
        if (d.pagination) {
          setAuditPagination({
            page: Number(d.pagination.page || 1),
            totalPages: Number(d.pagination.totalPages || 1),
            total: Number(d.pagination.total || 0),
          });
        }
      }
    } catch {
      setAuditRows([]);
    } finally {
      setAuditLoading(false);
    }
  }, [auditPage, auditSearch, auditStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReferralAudit();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchReferralAudit]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axios.put("/wallet/config", config);
      if (res.data?.data) {
        const nextSaved: WalletConfigState = {
          referralEnabled: res.data.data.referralEnabled !== false,
          referralRewardRupees: Number(res.data.data.referralRewardRupees ?? 50),
          minOrderForReferral: Number(res.data.data.minOrderForReferral ?? 300),
          cashbackEnabled: res.data.data.cashbackEnabled !== false,
          cashbackRatePercent: Number(res.data.data.cashbackRatePercent ?? 2),
          maxCashbackPerOrder: Number(res.data.data.maxCashbackPerOrder ?? 100),
          minOrderForCashback: Number(res.data.data.minOrderForCashback ?? 50),
          cashbackScope: res.data.data.cashbackScope === "selected" ? "selected" : "all",
          walletRedemptionEnabled: res.data.data.walletRedemptionEnabled !== false,
        };
        setConfig(nextSaved);
        setSavedConfig(nextSaved);
      }
      toast({
        title: "Settings saved",
        description: "Wallet & referral rules are now live across checkout and accounts.",
        status: "success",
        duration: 3000,
      });
    } catch (err: any) {
      toast({
        title: "Could not save settings",
        description: err?.response?.data?.message || "Validation failed.",
        status: "error",
        duration: 3500,
      });
    } finally {
      setSaving(false);
    }
  };

  const activeProgramsCount = [
    config.referralEnabled,
    config.cashbackEnabled,
    config.walletRedemptionEnabled,
  ].filter(Boolean).length;

  const hasUnsavedChanges = JSON.stringify(config) !== JSON.stringify(savedConfig);

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FaWallet}
        title="Wallet & Referral Rules"
        description="Control referral bonuses, loyalty cashback & checkout wallet."
        badges={
          <HStack spacing={2} flexWrap="wrap">
            <MerchantBadge tone={activeProgramsCount > 0 ? "success" : "soft"}>
              {activeProgramsCount}/3 Active
            </MerchantBadge>
            <MerchantBadge tone={config.referralEnabled ? "accent" : "soft"}>
              {config.referralEnabled ? `₹${config.referralRewardRupees} Invite` : "Referral Paused"}
            </MerchantBadge>
            {hasUnsavedChanges && (
              <Badge colorScheme="orange" borderRadius="full" px={2.5} py={0.5} fontSize="10px">
                Unsaved Changes
              </Badge>
            )}
          </HStack>
        }
        actions={
          <HStack spacing={2.5}>
            {hasUnsavedChanges && (
              <Button
                {...merchantGhostButtonProps}
                onClick={() => setConfig(savedConfig)}
                isDisabled={loading || saving}
              >
                Discard
              </Button>
            )}
            <Button
              {...merchantGhostButtonProps}
              leftIcon={<FiRefreshCw />}
              onClick={() => void fetchConfig()}
              isDisabled={loading || saving}
            >
              Refresh
            </Button>
            <Button
              leftIcon={<FiSave />}
              onClick={() => void handleSave()}
              isLoading={saving}
              isDisabled={loading}
              bg="var(--color-primary)"
              _hover={{
                bg: "var(--color-primary-hover)",
                transform: "translateY(-1px)",
                boxShadow: "0 4px 12px var(--color-primary-glow)",
              }}
              _active={{ bg: "var(--color-primary-dark)" }}
              color="white"
              borderRadius="12px"
              fontSize="sm"
              fontWeight={600}
              h="40px"
              px={4}
              boxShadow="0 2px 6px var(--color-primary-glow)"
              transition="all 0.15s ease"
            >
              Save Changes
            </Button>
          </HStack>
        }
        mobileActions={
          <Button
            size="sm"
            bg="var(--color-primary)"
            _hover={{ bg: "var(--color-primary-hover)" }}
            _active={{ bg: "var(--color-primary-dark)" }}
            color="white"
            borderRadius="full"
            leftIcon={<FiSave />}
            onClick={() => void handleSave()}
            isLoading={saving}
            isDisabled={loading}
          >
            Save
          </Button>
        }
      />

      {/* Top Stats Grid matching Offers, Shops & Notifications */}
      <SimpleGrid
        columns={{ base: 2, lg: 4 }}
        spacing={{ base: 2.5, md: 4 }}
        mb={{ base: 4, md: 6 }}
      >
        <MerchantStatCard
          label="Referral"
          value={config.referralEnabled ? `₹${config.referralRewardRupees}` : "Paused"}
          icon={FiGift}
          variant="panel"
          iconColor={dashboardPalette.accent}
          iconBg={dashboardPalette.accentSoft}
          valueColor={config.referralEnabled ? undefined : dashboardPalette.textMuted}
        />
        <MerchantStatCard
          label="Cashback"
          value={config.cashbackEnabled ? `${config.cashbackRatePercent}%` : "Paused"}
          icon={FiAward}
          variant="panel"
          iconColor={dashboardPalette.success}
          iconBg={dashboardPalette.successSoft}
          valueColor={config.cashbackEnabled ? dashboardPalette.success : dashboardPalette.textMuted}
        />
        <MerchantStatCard
          label="Max Cap"
          value={`₹${config.maxCashbackPerOrder}`}
          icon={FiShield}
          variant="panel"
          iconColor={dashboardPalette.accentStrong}
          iconBg={dashboardPalette.accentSoft}
        />
        <MerchantStatCard
          label="Checkout"
          value={config.walletRedemptionEnabled ? "Enabled" : "Paused"}
          icon={FaWallet}
          variant="panel"
          iconColor={config.walletRedemptionEnabled ? dashboardPalette.success : dashboardPalette.textMuted}
          iconBg={config.walletRedemptionEnabled ? dashboardPalette.successSoft : dashboardPalette.surfaceSoft}
          valueColor={config.walletRedemptionEnabled ? dashboardPalette.success : dashboardPalette.textMuted}
        />
      </SimpleGrid>

      {/* Segmented Section Tabs */}
      <Flex mb={{ base: 4, md: 5 }}>
        <HStack
          spacing={1}
          p={1}
          w={{ base: "full", sm: "auto" }}
          borderRadius="14px"
          bg={subBg}
          border="1px solid"
          borderColor={dashboardPalette.border}
        >
          <Button
            size="sm"
            flex={{ base: 1, sm: "initial" }}
            borderRadius="10px"
            px={{ base: 2.5, sm: 4 }}
            fontSize={{ base: "xs", sm: "sm" }}
            leftIcon={<Icon as={FiShield} boxSize={{ base: 3.5, sm: 4 }} />}
            bg={activeTab === "rules" ? "var(--color-primary)" : "transparent"}
            color={activeTab === "rules" ? "white" : mutedCol}
            _hover={activeTab === "rules" ? { bg: "var(--color-primary-hover)" } : { color: titleCol, bg: cardBg }}
            onClick={() => setActiveTab("rules")}
          >
            Program Rules
          </Button>
          <Button
            size="sm"
            flex={{ base: 1, sm: "initial" }}
            borderRadius="10px"
            px={{ base: 2.5, sm: 4 }}
            fontSize={{ base: "xs", sm: "sm" }}
            leftIcon={<Icon as={FiUsers} boxSize={{ base: 3.5, sm: 4 }} />}
            bg={activeTab === "tracking" ? "var(--color-primary)" : "transparent"}
            color={activeTab === "tracking" ? "white" : mutedCol}
            _hover={activeTab === "tracking" ? { bg: "var(--color-primary-hover)" } : { color: titleCol, bg: cardBg }}
            onClick={() => setActiveTab("tracking")}
          >
            Referrals
            <Badge
              ml={1.5}
              borderRadius="full"
              px={1.5}
              fontSize="10px"
              colorScheme={activeTab === "tracking" ? "whiteAlpha" : "brand"}
            >
              {auditSummary.totalReferrals}
            </Badge>
          </Button>
        </HStack>
      </Flex>

      {activeTab === "rules" && (loading ? (
        <VStack spacing={4}>
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 4, md: 5 }} w="full">
            <Skeleton h="220px" w="full" borderRadius="18px" />
            <Skeleton h="220px" w="full" borderRadius="18px" />
          </SimpleGrid>
          <Skeleton h="240px" w="full" borderRadius="18px" />
        </VStack>
      ) : (
        <VStack spacing={{ base: 4, md: 5 }} align="stretch">
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 4, md: 5 }} alignItems="stretch">
            {/* Referral Program Panel */}
            <MerchantPanel display="flex" flexDirection="column" justifyContent="space-between">
              <Flex justify="space-between" align="flex-start" gap={3} mb={3.5}>
                <HStack spacing={2.5} align="flex-start" minW={0}>
                  <Flex
                    w="38px"
                    h="38px"
                    borderRadius="12px"
                    bg={dashboardPalette.accentSoft}
                    color={dashboardPalette.accent}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    mt={0.5}
                  >
                    <Icon as={FiGift} boxSize={4} />
                  </Flex>
                  <Box minW={0}>
                    <HStack spacing={2} flexWrap="wrap">
                      <Text fontSize="sm" fontWeight="800" color={titleCol}>
                        Referral Program
                      </Text>
                      <MerchantBadge tone={config.referralEnabled ? "success" : "soft"}>
                        {config.referralEnabled ? "Active" : "Paused"}
                      </MerchantBadge>
                    </HStack>
                    <Text fontSize="xs" color={mutedCol} mt={0.5}>
                      Reward both inviter &amp; friend on 1st delivery.
                    </Text>
                  </Box>
                </HStack>
                <Switch
                  size="md"
                  colorScheme="brand"
                  flexShrink={0}
                  isChecked={config.referralEnabled}
                  onChange={(e) => setConfig((prev) => ({ ...prev, referralEnabled: e.target.checked }))}
                />
              </Flex>

              <Box p={3.5} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
                <FormControl isDisabled={!config.referralEnabled}>
                  <FormLabel fontSize="xs" fontWeight="700" color={titleCol}>
                    Reward Amount (₹ per user)
                  </FormLabel>
                  <NumberInput
                    min={0}
                    max={5000}
                    size="sm"
                    focusBorderColor="var(--color-primary)"
                    value={config.referralRewardRupees}
                    onChange={(_, val) =>
                      setConfig((prev) => ({
                        ...prev,
                        referralRewardRupees: Number.isFinite(val) ? val : 0,
                      }))
                    }
                  >
                    <NumberInputField borderRadius="10px" bg={cardBg} borderColor={dashboardPalette.border} />
                    <NumberInputStepper>
                      <NumberIncrementStepper />
                      <NumberDecrementStepper />
                    </NumberInputStepper>
                  </NumberInput>
                  <FormHelperText fontSize="11px" color={mutedCol}>
                    Credited to both inviter &amp; new buyer on 1st delivery.
                  </FormHelperText>
                </FormControl>
                <HStack spacing={1.5} mt={2.5} flexWrap="wrap">
                  {[25, 50, 100, 200].map((amt) => (
                    <Button
                      key={amt}
                      size="xs"
                      borderRadius="full"
                      isDisabled={!config.referralEnabled}
                      variant={config.referralRewardRupees === amt ? "solid" : "outline"}
                      colorScheme={config.referralRewardRupees === amt ? "brand" : "gray"}
                      onClick={() => setConfig((prev) => ({ ...prev, referralRewardRupees: amt }))}
                    >
                      ₹{amt}
                    </Button>
                  ))}
                </HStack>
              </Box>

              <FormControl mt={3} isDisabled={!config.referralEnabled}>
                <FormLabel fontSize="11px" fontWeight="700" color={titleCol}>
                  Minimum first order for the bonus (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={100000}
                  size="sm"
                  focusBorderColor="var(--color-primary)"
                  value={config.minOrderForReferral}
                  onChange={(_, val) =>
                    setConfig((prev) => ({ ...prev, minOrderForReferral: Number.isFinite(val) ? val : 0 }))
                  }
                >
                  <NumberInputField borderRadius="10px" bg={cardBg} borderColor={dashboardPalette.border} px={2} />
                </NumberInput>
              </FormControl>

              <Flex mt={3} pt={3} borderTop="1px dashed" borderColor={dashboardPalette.border} justify="space-between" align="center" fontSize="11px">
                <Text color={mutedCol} fontWeight="600">Total Payout / Invite</Text>
                <Text color={titleCol} fontWeight="800">₹{config.referralRewardRupees * 2} (₹{config.referralRewardRupees} × 2)</Text>
              </Flex>
            </MerchantPanel>

            {/* Checkout Wallet Redemption Panel */}
            <MerchantPanel display="flex" flexDirection="column" justifyContent="space-between">
              <Flex justify="space-between" align="flex-start" gap={3} mb={3.5}>
                <HStack spacing={2.5} align="flex-start" minW={0}>
                  <Flex
                    w="38px"
                    h="38px"
                    borderRadius="12px"
                    bg={dashboardPalette.accentSoft}
                    color={dashboardPalette.accent}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    mt={0.5}
                  >
                    <Icon as={FaWallet} boxSize={4} />
                  </Flex>
                  <Box minW={0}>
                    <HStack spacing={2} flexWrap="wrap">
                      <Text fontSize="sm" fontWeight="800" color={titleCol}>
                        Checkout Wallet
                      </Text>
                      <MerchantBadge tone={config.walletRedemptionEnabled ? "success" : "soft"}>
                        {config.walletRedemptionEnabled ? "Enabled" : "Paused"}
                      </MerchantBadge>
                    </HStack>
                    <Text fontSize="xs" color={mutedCol} mt={0.5}>
                      Allow buyers to redeem points at checkout.
                    </Text>
                  </Box>
                </HStack>
                <Switch
                  size="md"
                  colorScheme="brand"
                  flexShrink={0}
                  isChecked={config.walletRedemptionEnabled}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, walletRedemptionEnabled: e.target.checked }))
                  }
                />
              </Flex>

              <Box p={3.5} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
                <Text fontSize="xs" fontWeight="700" color={titleCol} mb={1}>
                  1 Point = ₹1 (Combines with Coupons)
                </Text>
                <Text fontSize="11px" color={mutedCol} lineHeight="1.5">
                  Buyers see a &ldquo;Use Wallet Balance&rdquo; toggle at checkout. When paused, existing balances remain safe.
                </Text>
              </Box>

              <Flex mt={3} pt={3} borderTop="1px dashed" borderColor={dashboardPalette.border} justify="space-between" align="center" fontSize="11px">
                <Text color={mutedCol} fontWeight="600">Cancel / Return Policy</Text>
                <Text color={titleCol} fontWeight="800">Auto-refunded to wallet</Text>
              </Flex>
            </MerchantPanel>
          </SimpleGrid>

          {/* Loyalty Cashback Panel (Full Width) */}
          <MerchantPanel>
            <Flex justify="space-between" align="flex-start" gap={3} mb={3.5}>
              <HStack spacing={2.5} align="flex-start" minW={0}>
                <Flex
                  w="38px"
                  h="38px"
                  borderRadius="12px"
                  bg={dashboardPalette.successSoft}
                  color={dashboardPalette.success}
                  align="center"
                  justify="center"
                  flexShrink={0}
                  mt={0.5}
                >
                  <Icon as={FiAward} boxSize={4} />
                </Flex>
                <Box minW={0}>
                  <HStack spacing={2} flexWrap="wrap">
                    <Text fontSize="sm" fontWeight="800" color={titleCol}>
                      Loyalty Cashback
                    </Text>
                    <MerchantBadge tone={config.cashbackEnabled ? "success" : "soft"}>
                      {config.cashbackEnabled ? "Active" : "Paused"}
                    </MerchantBadge>
                  </HStack>
                  <Text fontSize="xs" color={mutedCol} mt={0.5}>
                    Auto-credit points on every delivered order.
                  </Text>
                </Box>
              </HStack>
              <Switch
                size="md"
                colorScheme="brand"
                flexShrink={0}
                isChecked={config.cashbackEnabled}
                onChange={(e) => setConfig((prev) => ({ ...prev, cashbackEnabled: e.target.checked }))}
              />
            </Flex>

            <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3} p={3.5} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="11px" fontWeight="700" color={titleCol} noOfLines={1}>
                  Cashback Rate (%)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={50}
                  step={0.5}
                  precision={1}
                  size="sm"
                  focusBorderColor="var(--color-primary)"
                  value={config.cashbackRatePercent}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      cashbackRatePercent: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="10px" bg={cardBg} borderColor={dashboardPalette.border} px={2} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
              </FormControl>

              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="11px" fontWeight="700" color={titleCol} noOfLines={1}>
                  Max Cap / Order (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={5000}
                  size="sm"
                  focusBorderColor="var(--color-primary)"
                  value={config.maxCashbackPerOrder}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxCashbackPerOrder: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="10px" bg={cardBg} borderColor={dashboardPalette.border} px={2} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
              </FormControl>

              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="11px" fontWeight="700" color={titleCol} noOfLines={1}>
                  Minimum Order Value (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={100000}
                  size="sm"
                  focusBorderColor="var(--color-primary)"
                  value={config.minOrderForCashback}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      minOrderForCashback: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="10px" bg={cardBg} borderColor={dashboardPalette.border} px={2} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
              </FormControl>
            </SimpleGrid>

            <Box mt={3} pt={3} borderTop="1px dashed" borderColor={dashboardPalette.border}>
              <Flex justify="space-between" align="center" gap={2} flexWrap="wrap" mb={2.5}>
                <HStack spacing={1.5} flexWrap="wrap">
                  <Text fontSize="11px" fontWeight="700" color={mutedCol}>
                    Quick Rate:
                  </Text>
                  {[1, 2, 5, 10].map((pct) => (
                    <Button
                      key={pct}
                      size="xs"
                      borderRadius="full"
                      isDisabled={!config.cashbackEnabled}
                      variant={config.cashbackRatePercent === pct ? "solid" : "outline"}
                      colorScheme={config.cashbackRatePercent === pct ? "brand" : "gray"}
                      onClick={() => setConfig((prev) => ({ ...prev, cashbackRatePercent: pct }))}
                    >
                      {pct}%
                    </Button>
                  ))}
                </HStack>
                <Text fontSize="11px" fontWeight="700" color={config.cashbackEnabled ? dashboardPalette.success : mutedCol}>
                  {config.cashbackEnabled
                    ? `Preview: ₹1,000 order → +₹${
                        config.cashbackRatePercent > 0 && 1000 >= config.minOrderForCashback
                          ? Math.min(config.maxCashbackPerOrder, Math.max(1, Math.round(1000 * (config.cashbackRatePercent / 100))))
                          : 0
                      } cashback`
                    : "Cashback currently paused"}
                </Text>
              </Flex>

              <Flex justify="space-between" align="center" gap={2} flexWrap="wrap">
                <Text fontSize="xs" fontWeight="700" color={titleCol}>
                  Eligible Sellers
                </Text>
                <HStack
                  spacing={1}
                  p={0.5}
                  borderRadius="10px"
                  bg={subBg}
                  border="1px solid"
                  borderColor={dashboardPalette.border}
                >
                  <Button
                    size="xs"
                    borderRadius="8px"
                    px={3}
                    isDisabled={!config.cashbackEnabled}
                    variant={config.cashbackScope === "all" ? "solid" : "ghost"}
                    colorScheme={config.cashbackScope === "all" ? "brand" : "gray"}
                    onClick={() => setConfig((prev) => ({ ...prev, cashbackScope: "all" }))}
                  >
                    All Shops
                  </Button>
                  <Button
                    size="xs"
                    borderRadius="8px"
                    px={3}
                    isDisabled={!config.cashbackEnabled}
                    variant={config.cashbackScope === "selected" ? "solid" : "ghost"}
                    colorScheme={config.cashbackScope === "selected" ? "brand" : "gray"}
                    onClick={() => setConfig((prev) => ({ ...prev, cashbackScope: "selected" }))}
                  >
                    Selected Shops
                  </Button>
                </HStack>
              </Flex>

              {config.cashbackEnabled && config.cashbackScope === "selected" && (
                <Flex
                  mt={3}
                  p={3}
                  borderRadius="12px"
                  bg={subBg}
                  border="1px solid"
                  borderColor={dashboardPalette.border}
                  justify="space-between"
                  align="center"
                  gap={3}
                >
                  <HStack spacing={2.5} minW={0}>
                    <Flex
                      w="34px"
                      h="34px"
                      borderRadius="10px"
                      bg={dashboardPalette.successSoft}
                      color={dashboardPalette.success}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={FiShoppingBag} boxSize={4} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="xs" fontWeight="800" color={titleCol} noOfLines={1}>
                        {shopSummary.selectedCount} Shop{shopSummary.selectedCount === 1 ? "" : "s"} Enabled
                      </Text>
                      <Text fontSize="11px" color={mutedCol} noOfLines={1}>
                        {shopSummary.selectedCount === 0
                          ? "Pick eligible sellers"
                          : "Selected shops earn cashback"}
                      </Text>
                    </Box>
                  </HStack>
                  <Button
                    size="xs"
                    h="32px"
                    px={3}
                    flexShrink={0}
                    borderRadius="10px"
                    bg="var(--color-primary)"
                    _hover={{ bg: "var(--color-primary-hover)" }}
                    color="white"
                    onClick={onShopDrawerOpen}
                  >
                    Manage
                  </Button>
                </Flex>
              )}
            </Box>
          </MerchantPanel>

          {/* Mobile Bottom Save CTA */}
          <Box display={{ base: "block", md: "none" }} pb={2}>
            <Button
              w="full"
              h="44px"
              leftIcon={<FiSave />}
              onClick={() => void handleSave()}
              isLoading={saving}
              isDisabled={loading}
              bg="var(--color-primary)"
              _hover={{ bg: "var(--color-primary-hover)" }}
              _active={{ bg: "var(--color-primary-dark)" }}
              color="white"
              borderRadius="14px"
              fontSize="sm"
              fontWeight="700"
              boxShadow="0 4px 12px var(--color-primary-glow)"
            >
              Save Wallet &amp; Referral Settings
            </Button>
          </Box>
        </VStack>
      ))}

      {activeTab === "tracking" && (
        <ReferralTrackingPanel
          loading={auditLoading}
          rows={auditRows}
          summary={auditSummary}
          pagination={auditPagination}
          search={auditSearch}
          onSearchChange={(val) => {
            setAuditSearch(val);
            setAuditPage(1);
          }}
          status={auditStatus}
          onStatusChange={(nextStatus) => {
            setAuditStatus(nextStatus);
            setAuditPage(1);
          }}
          onPageChange={setAuditPage}
          onRefresh={() => void fetchReferralAudit()}
        />
      )}

      {hasUnsavedChanges && (
        <Box
          position="sticky"
          bottom={{ base: 20, md: 4 }}
          zIndex={20}
          mt={5}
        >
          <Flex
            align="center"
            justify="space-between"
            gap={3}
            px={4}
            py={3}
            borderRadius="16px"
            bg={cardBg}
            border="1.5px solid"
            borderColor="var(--color-primary)"
            boxShadow="0 10px 30px rgba(0, 0, 0, 0.14)"
            flexWrap="wrap"
          >
            <HStack spacing={2.5}>
              <Badge colorScheme="orange" borderRadius="full" px={2.5} py={0.5} fontSize="10px">
                Unsaved
              </Badge>
              <Text fontSize="xs" fontWeight="700" color={titleCol}>
                You have unsaved Wallet &amp; Referral rule changes.
              </Text>
            </HStack>
            <HStack spacing={2}>
              <Button
                size="sm"
                variant="ghost"
                borderRadius="10px"
                onClick={() => setConfig(savedConfig)}
                isDisabled={saving}
              >
                Discard
              </Button>
              <Button
                size="sm"
                leftIcon={<FiSave />}
                bg="var(--color-primary)"
                _hover={{ bg: "var(--color-primary-hover)" }}
                color="white"
                borderRadius="10px"
                isLoading={saving}
                onClick={() => void handleSave()}
              >
                Save Changes
              </Button>
            </HStack>
          </Flex>
        </Box>
      )}

      <Box mt={6}>
        <DeliveryConfigPanel />
      </Box>

      <CashbackShopsDrawer
        isOpen={isShopDrawerOpen}
        onClose={onShopDrawerClose}
        cashbackRatePercent={config.cashbackRatePercent}
        shops={shops}
        shopsLoading={shopsLoading}
        shopSearch={shopSearch}
        onShopSearchChange={(val) => {
          setShopSearch(val);
          setShopPage(1);
        }}
        shopFilter={shopFilter}
        onShopFilterChange={(nextFilter) => {
          setShopFilter(nextFilter);
          setShopPage(1);
        }}
        shopSummary={shopSummary}
        shopPagination={shopPagination}
        onPageChange={setShopPage}
        togglingShopId={togglingShopId}
        onToggleShop={(shopId, enabled) => void handleToggleShopCashback(shopId, enabled)}
        bulkUpdating={bulkUpdatingShops}
        onBulkUpdate={(action) => void handleBulkShopCashback(action)}
      />
    </MerchantPageShell>
  );
}

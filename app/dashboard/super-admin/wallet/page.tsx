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
  Input,
  InputGroup,
  InputLeftElement,
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  Select,
  SimpleGrid,
  Skeleton,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useCallback, useEffect, useState } from "react";
import { FiAward, FiGift, FiRefreshCw, FiSave, FiSearch, FiShield, FiUsers } from "react-icons/fi";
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

interface WalletConfigState {
  referralEnabled: boolean;
  referralRewardRupees: number;
  cashbackEnabled: boolean;
  cashbackRatePercent: number;
  maxCashbackPerOrder: number;
  minOrderForCashback: number;
  walletRedemptionEnabled: boolean;
}

const DEFAULT_CONFIG: WalletConfigState = {
  referralEnabled: true,
  referralRewardRupees: 50,
  cashbackEnabled: true,
  cashbackRatePercent: 2,
  maxCashbackPerOrder: 100,
  minOrderForCashback: 50,
  walletRedemptionEnabled: true,
};

interface ReferralAuditRow {
  id: string;
  friend: {
    id: string;
    name: string;
    phone: string;
    isActive: boolean;
    joinedAt?: string;
  };
  referrer: {
    id: string;
    name: string;
    phone: string;
    referralCode: string;
  } | null;
  status: "rewarded" | "pending" | "unverified";
  buyerBonus: number;
  referrerBonus: number;
  totalBonus: number;
  orderNumber: string | null;
  rewardedAt: string | null;
}

export default function SuperAdminWalletConfigPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<WalletConfigState>(DEFAULT_CONFIG);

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
        setConfig({
          referralEnabled: res.data.data.referralEnabled !== false,
          referralRewardRupees: Number(res.data.data.referralRewardRupees ?? 50),
          cashbackEnabled: res.data.data.cashbackEnabled !== false,
          cashbackRatePercent: Number(res.data.data.cashbackRatePercent ?? 2),
          maxCashbackPerOrder: Number(res.data.data.maxCashbackPerOrder ?? 100),
          minOrderForCashback: Number(res.data.data.minOrderForCashback ?? 50),
          walletRedemptionEnabled: res.data.data.walletRedemptionEnabled !== false,
        });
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
        setConfig({
          referralEnabled: res.data.data.referralEnabled !== false,
          referralRewardRupees: Number(res.data.data.referralRewardRupees ?? 50),
          cashbackEnabled: res.data.data.cashbackEnabled !== false,
          cashbackRatePercent: Number(res.data.data.cashbackRatePercent ?? 2),
          maxCashbackPerOrder: Number(res.data.data.maxCashbackPerOrder ?? 100),
          minOrderForCashback: Number(res.data.data.minOrderForCashback ?? 50),
          walletRedemptionEnabled: res.data.data.walletRedemptionEnabled !== false,
        });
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

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FaWallet}
        title="Wallet & Referral Rules"
        description="Start, pause, or tune referral bonuses, loyalty cashback %, and checkout wallet redemption across the platform."
        badges={
          <HStack spacing={2}>
            <MerchantBadge tone={activeProgramsCount > 0 ? "success" : "soft"}>
              {activeProgramsCount}/3 Active
            </MerchantBadge>
            <MerchantBadge tone={config.referralEnabled ? "accent" : "soft"}>
              {config.referralEnabled ? `₹${config.referralRewardRupees} Invite` : "Referral Paused"}
            </MerchantBadge>
          </HStack>
        }
        actions={
          <HStack spacing={2.5}>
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

      {loading ? (
        <VStack spacing={4}>
          <Skeleton h="180px" w="full" borderRadius="18px" />
          <Skeleton h="220px" w="full" borderRadius="18px" />
        </VStack>
      ) : (
        <VStack spacing={{ base: 4, md: 5 }} align="stretch">
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 4, md: 5 }}>
            {/* Referral Program Panel */}
            <MerchantPanel>
              <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} gap={3} mb={3.5}>
                <HStack spacing={{ base: 2.5, md: 3 }} align="flex-start" minW={0}>
                  <Flex
                    w={{ base: "36px", md: "42px" }}
                    h={{ base: "36px", md: "42px" }}
                    borderRadius="12px"
                    bg={dashboardPalette.accentSoft}
                    color={dashboardPalette.accent}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    mt={0.5}
                  >
                    <Icon as={FiGift} boxSize={{ base: 4, md: 5 }} />
                  </Flex>
                  <Box minW={0}>
                    <HStack spacing={2} flexWrap="wrap">
                      <Text fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={titleCol}>
                        Referral Program
                      </Text>
                      <MerchantBadge tone={config.referralEnabled ? "success" : "soft"}>
                        {config.referralEnabled ? "Active" : "Paused"}
                      </MerchantBadge>
                    </HStack>
                    <Text fontSize="xs" color={mutedCol} mt={0.5}>
                      Reward both inviter &amp; friend on first delivery.
                    </Text>
                  </Box>
                </HStack>
                <Switch
                  size={{ base: "md", md: "lg" }}
                  colorScheme="brand"
                  flexShrink={0}
                  isChecked={config.referralEnabled}
                  onChange={(e) => setConfig((prev) => ({ ...prev, referralEnabled: e.target.checked }))}
                />
              </Flex>

              <Box p={{ base: 3, md: 4 }} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
                <FormControl isDisabled={!config.referralEnabled}>
                  <FormLabel fontSize="xs" fontWeight="700" color={titleCol}>
                    Referral Reward Amount (₹ per user)
                  </FormLabel>
                  <NumberInput
                    min={0}
                    max={5000}
                    size={{ base: "sm", md: "md" }}
                    focusBorderColor="var(--color-primary)"
                    value={config.referralRewardRupees}
                    onChange={(_, val) =>
                      setConfig((prev) => ({
                        ...prev,
                        referralRewardRupees: Number.isFinite(val) ? val : 0,
                      }))
                    }
                  >
                    <NumberInputField borderRadius="12px" bg={cardBg} borderColor={dashboardPalette.border} />
                    <NumberInputStepper>
                      <NumberIncrementStepper />
                      <NumberDecrementStepper />
                    </NumberInputStepper>
                  </NumberInput>
                  <FormHelperText fontSize="11px" color={mutedCol}>
                    Credited to both inviter and new buyer on first delivery.
                  </FormHelperText>
                </FormControl>
              </Box>
            </MerchantPanel>

            {/* Checkout Wallet Redemption Panel */}
            <MerchantPanel>
              <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} gap={3} mb={3.5}>
                <HStack spacing={{ base: 2.5, md: 3 }} align="flex-start" minW={0}>
                  <Flex
                    w={{ base: "36px", md: "42px" }}
                    h={{ base: "36px", md: "42px" }}
                    borderRadius="12px"
                    bg={dashboardPalette.accentSoft}
                    color={dashboardPalette.accent}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    mt={0.5}
                  >
                    <Icon as={FaWallet} boxSize={{ base: 3.5, md: 4 }} />
                  </Flex>
                  <Box minW={0}>
                    <HStack spacing={2} flexWrap="wrap">
                      <Text fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={titleCol}>
                        Checkout Wallet
                      </Text>
                      <MerchantBadge tone={config.walletRedemptionEnabled ? "success" : "soft"}>
                        {config.walletRedemptionEnabled ? "Enabled" : "Paused"}
                      </MerchantBadge>
                    </HStack>
                    <Text fontSize="xs" color={mutedCol} mt={0.5}>
                      Allow buyers to redeem wallet balance at checkout.
                    </Text>
                  </Box>
                </HStack>
                <Switch
                  size={{ base: "md", md: "lg" }}
                  colorScheme="brand"
                  flexShrink={0}
                  isChecked={config.walletRedemptionEnabled}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, walletRedemptionEnabled: e.target.checked }))
                  }
                />
              </Flex>

              <Box p={{ base: 3, md: 4 }} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
                <Text fontSize="xs" fontWeight="700" color={titleCol} mb={1}>
                  How Checkout Redemption Works
                </Text>
                <Text fontSize="xs" color={mutedCol} lineHeight="1.5">
                  When enabled, buyers see a &ldquo;Use Wallet Balance&rdquo; toggle at checkout and can combine points (1 Point = ₹1) with promo coupons.
                </Text>
              </Box>
            </MerchantPanel>
          </SimpleGrid>

          {/* Loyalty Cashback Panel */}
          <MerchantPanel>
            <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} gap={3} mb={3.5}>
              <HStack spacing={{ base: 2.5, md: 3 }} align="flex-start" minW={0}>
                <Flex
                  w={{ base: "36px", md: "42px" }}
                  h={{ base: "36px", md: "42px" }}
                  borderRadius="12px"
                  bg={dashboardPalette.successSoft}
                  color={dashboardPalette.success}
                  align="center"
                  justify="center"
                  flexShrink={0}
                  mt={0.5}
                >
                  <Icon as={FiAward} boxSize={{ base: 4, md: 5 }} />
                </Flex>
                <Box minW={0}>
                  <HStack spacing={2} flexWrap="wrap">
                    <Text fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={titleCol}>
                      Loyalty Cashback
                    </Text>
                    <MerchantBadge tone={config.cashbackEnabled ? "success" : "soft"}>
                      {config.cashbackEnabled ? "Active" : "Paused"}
                    </MerchantBadge>
                  </HStack>
                  <Text fontSize="xs" color={mutedCol} mt={0.5}>
                    Credit cashback points automatically on order delivery.
                  </Text>
                </Box>
              </HStack>
              <Switch
                size={{ base: "md", md: "lg" }}
                colorScheme="brand"
                flexShrink={0}
                isChecked={config.cashbackEnabled}
                onChange={(e) => setConfig((prev) => ({ ...prev, cashbackEnabled: e.target.checked }))}
              />
            </Flex>

            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={{ base: 3, md: 4 }} p={{ base: 3, md: 4 }} borderRadius="14px" bg={subBg} border="1px solid" borderColor={dashboardPalette.border}>
              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="xs" fontWeight="700" color={titleCol}>
                  Cashback Rate (%)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={50}
                  step={0.5}
                  precision={1}
                  size={{ base: "sm", md: "md" }}
                  focusBorderColor="var(--color-primary)"
                  value={config.cashbackRatePercent}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      cashbackRatePercent: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="12px" bg={cardBg} borderColor={dashboardPalette.border} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
                <FormHelperText fontSize="11px" color={mutedCol}>Default: 2%</FormHelperText>
              </FormControl>

              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="xs" fontWeight="700" color={titleCol}>
                  Max Cashback per Order (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={5000}
                  size={{ base: "sm", md: "md" }}
                  focusBorderColor="var(--color-primary)"
                  value={config.maxCashbackPerOrder}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxCashbackPerOrder: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="12px" bg={cardBg} borderColor={dashboardPalette.border} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
                <FormHelperText fontSize="11px" color={mutedCol}>Default: ₹100</FormHelperText>
              </FormControl>

              <FormControl isDisabled={!config.cashbackEnabled}>
                <FormLabel fontSize="xs" fontWeight="700" color={titleCol}>
                  Minimum Order Value (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  max={100000}
                  size={{ base: "sm", md: "md" }}
                  focusBorderColor="var(--color-primary)"
                  value={config.minOrderForCashback}
                  onChange={(_, val) =>
                    setConfig((prev) => ({
                      ...prev,
                      minOrderForCashback: Number.isFinite(val) ? val : 0,
                    }))
                  }
                >
                  <NumberInputField borderRadius="12px" bg={cardBg} borderColor={dashboardPalette.border} />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
                <FormHelperText fontSize="11px" color={mutedCol}>Orders below this earn ₹0 cashback</FormHelperText>
              </FormControl>
            </SimpleGrid>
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

          {/* Referral Activity & Payout Audit */}
          <MerchantPanel>
            <Flex
              direction={{ base: "column", md: "row" }}
              justify="space-between"
              align={{ base: "flex-start", md: "center" }}
              gap={3}
              mb={4}
            >
              <HStack spacing={3}>
                <Flex
                  w={{ base: "36px", md: "42px" }}
                  h={{ base: "36px", md: "42px" }}
                  borderRadius="12px"
                  bg={dashboardPalette.accentSoft}
                  color={dashboardPalette.accent}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={FiUsers} boxSize={{ base: 4, md: 5 }} />
                </Flex>
                <Box>
                  <Text fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={titleCol}>
                    Referral Tracking &amp; Payouts
                  </Text>
                  <Text fontSize="xs" color={mutedCol}>
                    Track who invited whom, referral status, and bonuses credited.
                  </Text>
                </Box>
              </HStack>

              <HStack spacing={2} flexWrap="wrap">
                <MerchantBadge tone="soft">Total: {auditSummary.totalReferrals}</MerchantBadge>
                <MerchantBadge tone="success">Rewarded: {auditSummary.rewardedCount}</MerchantBadge>
                <MerchantBadge tone="accent">Pending: {auditSummary.pendingCount}</MerchantBadge>
                <Badge colorScheme="brand" borderRadius="full" px={2.5} py={0.5} fontSize="11px">
                  Paid: ₹{auditSummary.totalBonusPaid.toLocaleString("en-IN")}
                </Badge>
              </HStack>
            </Flex>

            <Flex direction={{ base: "column", sm: "row" }} gap={2.5} mb={4}>
              <InputGroup size="sm" flex={1}>
                <InputLeftElement pointerEvents="none">
                  <Icon as={FiSearch} color={mutedCol} />
                </InputLeftElement>
                <Input
                  value={auditSearch}
                  onChange={(e) => {
                    setAuditSearch(e.target.value);
                    setAuditPage(1);
                  }}
                  placeholder="Search friend, referrer, phone, or code (e.g. BS...)"
                  borderRadius="12px"
                  bg={subBg}
                  borderColor={dashboardPalette.border}
                  focusBorderColor="var(--color-primary)"
                />
              </InputGroup>

              <HStack spacing={2}>
                <Select
                  size="sm"
                  w={{ base: "full", sm: "150px" }}
                  borderRadius="12px"
                  bg={subBg}
                  borderColor={dashboardPalette.border}
                  focusBorderColor="var(--color-primary)"
                  value={auditStatus}
                  onChange={(e) => {
                    setAuditStatus(e.target.value as "all" | "rewarded" | "pending");
                    setAuditPage(1);
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="rewarded">Rewarded</option>
                  <option value="pending">Pending</option>
                </Select>
                <Button
                  {...merchantGhostButtonProps}
                  size="sm"
                  h="32px"
                  leftIcon={<FiRefreshCw />}
                  onClick={() => void fetchReferralAudit()}
                  isLoading={auditLoading}
                >
                  Refresh
                </Button>
              </HStack>
            </Flex>

            {auditLoading ? (
              <VStack spacing={2.5}>
                <Skeleton h="48px" w="full" borderRadius="12px" />
                <Skeleton h="48px" w="full" borderRadius="12px" />
                <Skeleton h="48px" w="full" borderRadius="12px" />
              </VStack>
            ) : auditRows.length === 0 ? (
              <Box p={6} textAlign="center" borderRadius="14px" bg={subBg} border="1px dashed" borderColor={dashboardPalette.border}>
                <Text fontSize="xs" fontWeight="600" color={mutedCol}>
                  No referral records found matching your filter.
                </Text>
              </Box>
            ) : (
              <>
                {/* Desktop Table */}
                <Box display={{ base: "none", md: "block" }} overflowX="auto" borderRadius="14px" border="1px solid" borderColor={dashboardPalette.border}>
                  <Table size="sm">
                    <Thead bg={subBg}>
                      <Tr>
                        <Th fontSize="11px" color={mutedCol}>Invited Friend</Th>
                        <Th fontSize="11px" color={mutedCol}>Referred By</Th>
                        <Th fontSize="11px" color={mutedCol}>Status</Th>
                        <Th fontSize="11px" color={mutedCol}>Bonus Credited</Th>
                        <Th fontSize="11px" color={mutedCol}>Order / Date</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {auditRows.map((row) => (
                        <Tr key={row.id}>
                          <Td>
                            <Text fontSize="xs" fontWeight="700" color={titleCol}>
                              {row.friend.name}
                            </Text>
                            <Text fontSize="11px" color={mutedCol}>
                              {row.friend.phone}
                            </Text>
                          </Td>
                          <Td>
                            {row.referrer ? (
                              <>
                                <Text fontSize="xs" fontWeight="700" color={titleCol}>
                                  {row.referrer.name}{" "}
                                  {row.referrer.referralCode && (
                                    <Badge colorScheme="brand" ml={1} fontSize="10px">
                                      {row.referrer.referralCode}
                                    </Badge>
                                  )}
                                </Text>
                                <Text fontSize="11px" color={mutedCol}>
                                  {row.referrer.phone}
                                </Text>
                              </>
                            ) : (
                              <Text fontSize="xs" color={mutedCol}>—</Text>
                            )}
                          </Td>
                          <Td>
                            <MerchantBadge
                              tone={
                                row.status === "rewarded"
                                  ? "success"
                                  : row.status === "pending"
                                  ? "accent"
                                  : "soft"
                              }
                            >
                              {row.status === "rewarded"
                                ? "Rewarded"
                                : row.status === "pending"
                                ? "Pending Delivery"
                                : "Unverified"}
                            </MerchantBadge>
                          </Td>
                          <Td>
                            {row.status === "rewarded" ? (
                              <Box>
                                <Text fontSize="xs" fontWeight="800" color={dashboardPalette.success}>
                                  ₹{row.totalBonus} total
                                </Text>
                                <Text fontSize="10px" color={mutedCol}>
                                  Friend ₹{row.buyerBonus} · Referrer ₹{row.referrerBonus}
                                </Text>
                              </Box>
                            ) : (
                              <Text fontSize="xs" color={mutedCol}>₹0</Text>
                            )}
                          </Td>
                          <Td>
                            <Text fontSize="xs" fontWeight="600" color={titleCol}>
                              {row.orderNumber || "Awaiting 1st order"}
                            </Text>
                            <Text fontSize="10px" color={mutedCol}>
                              {new Date(row.rewardedAt || row.friend.joinedAt || "").toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </Text>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </Box>

                {/* Mobile Cards */}
                <VStack display={{ base: "flex", md: "none" }} spacing={2.5} align="stretch">
                  {auditRows.map((row) => (
                    <Box
                      key={row.id}
                      p={3}
                      borderRadius="14px"
                      bg={subBg}
                      border="1px solid"
                      borderColor={dashboardPalette.border}
                    >
                      <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                        <Box minW={0}>
                          <Text fontSize="xs" fontWeight="800" color={titleCol} noOfLines={1}>
                            {row.friend.name} ({row.friend.phone})
                          </Text>
                          <Text fontSize="11px" color={mutedCol} noOfLines={1}>
                            Invited by: {row.referrer ? `${row.referrer.name} (${row.referrer.referralCode})` : "—"}
                          </Text>
                        </Box>
                        <MerchantBadge
                          tone={
                            row.status === "rewarded"
                              ? "success"
                              : row.status === "pending"
                              ? "accent"
                              : "soft"
                          }
                        >
                          {row.status === "rewarded"
                            ? "Rewarded"
                            : row.status === "pending"
                            ? "Pending"
                            : "Unverified"}
                        </MerchantBadge>
                      </Flex>

                      <Flex justify="space-between" align="center" fontSize="11px">
                        <Text fontWeight="700" color={row.status === "rewarded" ? dashboardPalette.success : mutedCol}>
                          {row.status === "rewarded"
                            ? `Paid ₹${row.totalBonus} (₹${row.buyerBonus} + ₹${row.referrerBonus})`
                            : "Awaiting 1st delivery"}
                        </Text>
                        <Text color={mutedCol}>
                          {row.orderNumber ||
                            new Date(row.friend.joinedAt || "").toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                        </Text>
                      </Flex>
                    </Box>
                  ))}
                </VStack>

                {auditPagination.totalPages > 1 && (
                  <Flex justify="space-between" align="center" mt={4}>
                    <Text fontSize="xs" color={mutedCol}>
                      Page {auditPagination.page} of {auditPagination.totalPages} ({auditPagination.total} records)
                    </Text>
                    <HStack spacing={2}>
                      <Button
                        size="xs"
                        variant="outline"
                        borderRadius="10px"
                        isDisabled={auditPagination.page <= 1}
                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                      >
                        Prev
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        borderRadius="10px"
                        isDisabled={auditPagination.page >= auditPagination.totalPages}
                        onClick={() => setAuditPage((p) => Math.min(auditPagination.totalPages, p + 1))}
                      >
                        Next
                      </Button>
                    </HStack>
                  </Flex>
                )}
              </>
            )}
          </MerchantPanel>
        </VStack>
      )}
    </MerchantPageShell>
  );
}

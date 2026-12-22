"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  NumberInput,
  NumberInputField,
  Select,
  SimpleGrid,
  Skeleton,
  Switch,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import {
  FiCalendar,
  FiCheckCircle,
  FiCopy,
  FiEdit3,
  FiHash,
  FiPercent,
  FiPlus,
  FiTag,
  FiTrash2,
  FiTrendingUp,
} from "react-icons/fi";
import CustomDrawer from "../../component/common/Drawer/CustomDrawer";
import { dashboardPalette } from "../../layouts/dashboardLayout/dashboardPalette";
import stores from "../../store/stores";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import {
  MerchantBadge,
  MerchantPageHeader,
  MerchantPageShell,
  MerchantPanel,
  MerchantStatCard,
  merchantPrimaryButtonProps,
} from "../components/common/merchantDashboardUI";
import { getDashboardCapabilities } from "../../utils/dashboardRole";

interface CouponFormState {
  code: string;
  title: string;
  discountType: "percentage" | "flat";
  discountValue: string;
  maxDiscountAmount: string;
  minOrderAmount: string;
  usageLimit: string;
  perUserLimit: string;
  expiresAt: string;
}

const INITIAL_FORM: CouponFormState = {
  code: "",
  title: "",
  discountType: "percentage",
  discountValue: "10",
  maxDiscountAmount: "200",
  minOrderAmount: "0",
  usageLimit: "0",
  perUserLimit: "1",
  expiresAt: "",
};

const SellerCouponsPage = observer(() => {
  const router = useRouter();
  const toast = useToast();
  const { user } = stores.auth;
  const { isSuperAdmin, hasCompany, isBuyerOnly } = getDashboardCapabilities(user);
  const companyId =
    typeof user?.company === "object" ? user?.company?._id : user?.company;

  const { isOpen, onOpen, onClose } = useDisclosure();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<CouponFormState>(INITIAL_FORM);

  const codeBg = useColorModeValue("purple.50", "rgba(139, 92, 246, 0.16)");
  const codeColor = useColorModeValue("purple.700", "purple.200");
  const cancelBorder = useColorModeValue("red.300", "red.500");
  const cancelColor = useColorModeValue("red.500", "red.300");
  const cancelHoverBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.15)");

  useEffect(() => {
    if (user && isBuyerOnly) {
      router.replace("/dashboard/my-sellers");
    }
  }, [user, isBuyerOnly, router]);

  const fetchCoupons = useCallback(async () => {
    if (!companyId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get(`/coupon/company/${companyId}`);
      setCoupons(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err: any) {
      toast({
        title: "Failed to load coupons",
        description: err?.response?.data?.message || "Please try again",
        status: "error",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [companyId, toast]);

  useEffect(() => {
    void fetchCoupons();
  }, [fetchCoupons]);

  const stats = useMemo(() => {
    const now = Date.now();
    const active = coupons.filter(
      (c) => c.isActive && (!c.expiresAt || new Date(c.expiresAt).getTime() >= now)
    ).length;
    const redemptions = coupons.reduce((sum, c) => sum + Number(c.usedCount || 0), 0);
    return { total: coupons.length, active, redemptions };
  }, [coupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || submitting) return;
    const normalizedCode = form.code.trim().toUpperCase();
    const numericDiscount = Number(form.discountValue || 0);
    if (normalizedCode.length < 3) {
      toast({ title: "Code must be at least 3 characters", status: "warning", duration: 2500 });
      return;
    }
    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      toast({ title: "Discount value must be greater than 0", status: "warning", duration: 2500 });
      return;
    }
    if (form.discountType === "percentage" && numericDiscount > 90) {
      toast({ title: "Percentage discount cannot exceed 90%", status: "warning", duration: 2500 });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        companyId,
        code: normalizedCode,
        title: form.title.trim(),
        discountType: form.discountType,
        discountValue: numericDiscount,
        maxDiscountAmount:
          form.discountType === "percentage" ? Number(form.maxDiscountAmount || 0) : 0,
        minOrderAmount: Number(form.minOrderAmount || 0),
        usageLimit: Number(form.usageLimit || 0),
        perUserLimit: Number(form.perUserLimit || 1),
        expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59.999`).toISOString() : null,
      };
      const res = await axios.post("/coupon", payload);
      if (res.data?.data) {
        setCoupons((prev) => [res.data.data, ...prev]);
      }
      toast({ title: `Coupon ${normalizedCode} created`, status: "success", duration: 2500 });
      setForm(INITIAL_FORM);
      onClose();
    } catch (err: any) {
      toast({
        title: "Could not create coupon",
        description: err?.response?.data?.message || "Please check details",
        status: "error",
        duration: 3000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (couponId: string) => {
    if (busyId) return;
    setBusyId(couponId);
    try {
      const res = await axios.patch(`/coupon/${couponId}/toggle`);
      const updated = res.data?.data;
      setCoupons((prev) =>
        prev.map((c) =>
          String(c._id) === couponId ? { ...c, isActive: updated?.isActive ?? !c.isActive } : c
        )
      );
      toast({ title: res.data?.message || "Coupon updated", status: "success", duration: 2000 });
    } catch (err: any) {
      toast({
        title: "Failed to update coupon",
        description: err?.response?.data?.message,
        status: "error",
        duration: 2500,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (couponId: string) => {
    if (busyId) return;
    setBusyId(couponId);
    try {
      await axios.delete(`/coupon/${couponId}`);
      setCoupons((prev) => prev.filter((c) => String(c._id) !== couponId));
      toast({ title: "Coupon deleted", status: "info", duration: 2000 });
    } catch (err: any) {
      toast({
        title: "Failed to delete coupon",
        description: err?.response?.data?.message,
        status: "error",
        duration: 2500,
      });
    } finally {
      setBusyId(null);
    }
  };

  if (user && isBuyerOnly) return null;
  if ((!isSuperAdmin && !hasCompany) || !companyId) return <CompanyRequiredState />;

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FiTag}
        title="Coupons & Promo Codes"
        description="Create discount codes that buyers can apply directly at checkout"
        actions={
          <Button
            {...merchantPrimaryButtonProps}
            size="sm"
            h="40px"
            px={4}
            leftIcon={<Icon as={FiPlus} />}
            onClick={onOpen}
          >
            Create Coupon
          </Button>
        }
        mobileActions={
          <IconButton
            aria-label="Create Coupon"
            icon={<FiPlus />}
            size="sm"
            rounded="xl"
            colorScheme="brand"
            onClick={onOpen}
          />
        }
      />

      {/* Merchant KPI Summary Strip (Uses common MerchantStatCard variant="panel" like Products/Orders) */}
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 4 }} mb={{ base: 4, md: 6 }}>
        <MerchantStatCard
          label="Total Coupons"
          value={stats.total}
          variant="panel"
          icon={FiTag}
          iconColor={dashboardPalette.accentStrong}
          iconBg="rgba(59, 130, 246, 0.12)"
          isLoading={loading}
        />
        <MerchantStatCard
          label="Active Now"
          value={stats.active}
          valueColor={dashboardPalette.success}
          variant="panel"
          icon={FiCheckCircle}
          iconColor={dashboardPalette.success}
          iconBg="rgba(70, 201, 139, 0.14)"
          isLoading={loading}
        />
        <MerchantStatCard
          label="Redemptions"
          value={stats.redemptions}
          variant="panel"
          icon={FiTrendingUp}
          iconColor={dashboardPalette.warning}
          iconBg="rgba(245, 158, 11, 0.14)"
          isLoading={loading}
        />
      </SimpleGrid>

      <MerchantPanel p={{ base: 3.5, md: 5 }}>

      {loading ? (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height="138px" borderRadius="2xl" />
          ))}
        </SimpleGrid>
      ) : coupons.length === 0 ? (
        <Box
          p={{ base: 8, md: 12 }}
          textAlign="center"
          bg="var(--merchant-surface)"
          borderRadius="2xl"
          border="1px dashed"
          borderColor="var(--merchant-border-strong)"
        >
          <Flex
            w="52px"
            h="52px"
            mx="auto"
            mb={3}
            rounded="2xl"
            bg={codeBg}
            color={codeColor}
            align="center"
            justify="center"
          >
            <Icon as={FiTag} boxSize={5} />
          </Flex>
          <Text fontSize="md" fontWeight="800" color="var(--merchant-text)" mb={1}>
            No coupons created yet
          </Text>
          <Text fontSize="xs" color="var(--merchant-text-muted)" mb={5}>
            Boost orders by creating your first promo code like WELCOME10 or SAVE50.
          </Text>
          <Button
            {...merchantPrimaryButtonProps}
            size="sm"
            h="40px"
            px={5}
            leftIcon={<Icon as={FiPlus} />}
            onClick={onOpen}
          >
            Create First Coupon
          </Button>
        </Box>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>
          {coupons.map((coupon) => {
            const isExpired =
              coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now();
            const isBusy = busyId === String(coupon._id);
            return (
              <Box
                key={coupon._id}
                bg="var(--merchant-surface)"
                borderRadius="2xl"
                border="1px solid"
                borderColor="var(--merchant-border)"
                p={4}
                opacity={coupon.isActive && !isExpired ? 1 : 0.72}
                transition="all 0.2s ease"
                _hover={{ borderColor: "var(--merchant-border-strong)" }}
              >
                <Flex justify="space-between" align="flex-start" gap={2} mb={3}>
                  <HStack spacing={2}>
                    <HStack
                      px={2.5}
                      py={1}
                      borderRadius="lg"
                      bg={codeBg}
                      color={codeColor}
                      border="1px dashed"
                      borderColor="purple.400"
                      cursor="pointer"
                      onClick={() => {
                        navigator.clipboard?.writeText(coupon.code);
                        toast({ title: `Copied ${coupon.code}`, status: "info", duration: 1500 });
                      }}
                    >
                      <Text fontSize="sm" fontWeight="800" letterSpacing="0.06em">
                        {coupon.code}
                      </Text>
                      <Icon as={FiCopy} boxSize={3} />
                    </HStack>
                    <MerchantBadge
                      tone={isExpired ? "danger" : coupon.isActive ? "success" : "soft"}
                      fontSize="10px"
                      py={0.5}
                      px={2.5}
                    >
                      {isExpired ? "Expired" : coupon.isActive ? "Active" : "Paused"}
                    </MerchantBadge>
                  </HStack>

                  <HStack spacing={2}>
                    <Switch
                      size="sm"
                      colorScheme="purple"
                      isChecked={Boolean(coupon.isActive)}
                      isDisabled={isBusy}
                      onChange={() => void handleToggle(String(coupon._id))}
                    />
                    <IconButton
                      aria-label="Delete coupon"
                      icon={<FiTrash2 size={14} />}
                      size="xs"
                      variant="ghost"
                      colorScheme="red"
                      isLoading={isBusy}
                      onClick={() => void handleDelete(String(coupon._id))}
                    />
                  </HStack>
                </Flex>

                <Text fontSize="md" fontWeight="800" color="var(--merchant-text)">
                  {coupon.discountType === "percentage"
                    ? `${coupon.discountValue}% OFF${
                        coupon.maxDiscountAmount > 0 ? ` (up to ₹${coupon.maxDiscountAmount})` : ""
                      }`
                    : `Flat ₹${coupon.discountValue} OFF`}
                </Text>
                {coupon.title && (
                  <Text fontSize="xs" color="var(--merchant-text-muted)" mt={0.5} noOfLines={1}>
                    {coupon.title}
                  </Text>
                )}

                <HStack
                  spacing={3}
                  mt={3.5}
                  pt={2.5}
                  borderTop="1px solid"
                  borderColor="var(--merchant-border)"
                  fontSize="11px"
                  color="var(--merchant-text-muted)"
                  flexWrap="wrap"
                >
                  <Text>
                    Min order: <b>₹{coupon.minOrderAmount || 0}</b>
                  </Text>
                  <Text>•</Text>
                  <Text>
                    Used:{" "}
                    <b>
                      {coupon.usedCount || 0}
                      {coupon.usageLimit > 0 ? ` / ${coupon.usageLimit}` : ""}
                    </b>
                  </Text>
                  {coupon.expiresAt && (
                    <>
                      <Text>•</Text>
                      <Text>
                        Expires: <b>{new Date(coupon.expiresAt).toLocaleDateString("en-IN")}</b>
                      </Text>
                    </>
                  )}
                </HStack>
              </Box>
            );
          })}
        </SimpleGrid>
      )}
      </MerchantPanel>

      {/* Create Coupon Common Drawer (Uses CustomDrawer with Header Icon, Input Icons & Footer) */}
      <CustomDrawer
        isOpen={isOpen}
        onClose={onClose}
        icon={FiTag}
        title="Create Promo Code"
        subtitle="Configure discount rules & limits for checkout"
        width="520px"
        showDivider={true}
        bodyProps={{
          px: { base: 4, md: 6 },
          py: { base: 4, md: 5 },
        }}
        footer={
          <HStack spacing={3} w="full">
            <Button
              variant="outline"
              onClick={onClose}
              flex={1}
              h="42px"
              borderRadius="12px"
              fontWeight="600"
              fontSize="sm"
              borderColor={cancelBorder}
              color={cancelColor}
              bg="transparent"
              _hover={{ bg: cancelHoverBg }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-coupon-form"
              flex={1}
              h="42px"
              {...merchantPrimaryButtonProps}
              borderRadius="12px"
              fontWeight="700"
              fontSize="sm"
              isLoading={submitting}
            >
              Create Coupon
            </Button>
          </HStack>
        }
      >
        <form id="create-coupon-form" onSubmit={handleCreate}>
          <VStack spacing={4}>
            <FormControl isRequired>
              <FormLabel fontSize="xs" fontWeight="700">
                Coupon Code
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" h="42px">
                  <Icon as={FiTag} color="gray.400" boxSize={4} />
                </InputLeftElement>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                    }))
                  }
                  placeholder="e.g. SAVE50, WELCOME10"
                  h="42px"
                  borderRadius="12px"
                  maxLength={32}
                />
              </InputGroup>
            </FormControl>

            <FormControl>
              <FormLabel fontSize="xs" fontWeight="700">
                Short Title (Optional)
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" h="42px">
                  <Icon as={FiEdit3} color="gray.400" boxSize={4} />
                </InputLeftElement>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Weekend Special Discount"
                  h="42px"
                  borderRadius="12px"
                />
              </InputGroup>
            </FormControl>

            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} w="full">
              <FormControl isRequired>
                <FormLabel fontSize="xs" fontWeight="700">
                  Discount Type
                </FormLabel>
                <Select
                  value={form.discountType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      discountType: e.target.value as "percentage" | "flat",
                    }))
                  }
                  h="42px"
                  borderRadius="12px"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </Select>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="xs" fontWeight="700">
                  {form.discountType === "percentage" ? "Percent (%)" : "Amount (₹)"}
                </FormLabel>
                <InputGroup>
                  <InputLeftElement pointerEvents="none" h="42px">
                    <Icon as={FiPercent} color="gray.400" boxSize={3.5} />
                  </InputLeftElement>
                  <NumberInput
                    w="full"
                    min={1}
                    max={form.discountType === "percentage" ? 90 : undefined}
                    value={form.discountValue}
                    onChange={(val) => setForm((prev) => ({ ...prev, discountValue: val }))}
                  >
                    <NumberInputField pl={9} h="42px" borderRadius="12px" />
                  </NumberInput>
                </InputGroup>
              </FormControl>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} w="full">
              {form.discountType === "percentage" && (
                <FormControl>
                  <FormLabel fontSize="xs" fontWeight="700">
                    Max Discount (₹, 0 = no cap)
                  </FormLabel>
                  <NumberInput
                    min={0}
                    value={form.maxDiscountAmount}
                    onChange={(val) => setForm((prev) => ({ ...prev, maxDiscountAmount: val }))}
                  >
                    <NumberInputField h="42px" borderRadius="12px" />
                  </NumberInput>
                </FormControl>
              )}

              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700">
                  Min Order Amount (₹)
                </FormLabel>
                <NumberInput
                  min={0}
                  value={form.minOrderAmount}
                  onChange={(val) => setForm((prev) => ({ ...prev, minOrderAmount: val }))}
                >
                  <NumberInputField h="42px" borderRadius="12px" />
                </NumberInput>
              </FormControl>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} w="full">
              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700">
                  Usage Limit (0 = unlimited)
                </FormLabel>
                <InputGroup>
                  <InputLeftElement pointerEvents="none" h="42px">
                    <Icon as={FiHash} color="gray.400" boxSize={3.5} />
                  </InputLeftElement>
                  <NumberInput
                    w="full"
                    min={0}
                    value={form.usageLimit}
                    onChange={(val) => setForm((prev) => ({ ...prev, usageLimit: val }))}
                  >
                    <NumberInputField pl={9} h="42px" borderRadius="12px" />
                  </NumberInput>
                </InputGroup>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700">
                  Expiry Date (Optional)
                </FormLabel>
                <InputGroup>
                  <InputLeftElement pointerEvents="none" h="42px">
                    <Icon as={FiCalendar} color="gray.400" boxSize={3.5} />
                  </InputLeftElement>
                  <Input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
                    pl={9}
                    h="42px"
                    borderRadius="12px"
                  />
                </InputGroup>
              </FormControl>
            </SimpleGrid>
          </VStack>
        </form>
      </CustomDrawer>
    </MerchantPageShell>
  );
});

export default SellerCouponsPage;

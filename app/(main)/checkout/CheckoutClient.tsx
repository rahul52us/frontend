"use client";

import { getVariantKey } from "../../utils/cartLine";
import { withVariant } from "../../utils/productSkus";
import { Portal } from "@chakra-ui/react";

import { Capacitor } from "@capacitor/core";

import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Icon,
  Image,
  Input,
  Link as ChakraLink,
  Radio,
  RadioGroup,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useDeliveryEstimate } from "../../hooks/useDeliveryEstimate";

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});
const formatINR = (amount: number | string) => {
  const num = Number(amount);
  return Number.isFinite(num) ? INR_FORMATTER.format(num) : "0";
};
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { themeConfig } from "../../theme/themeConfig";
import {
  FaCreditCard,
  FaHouse,
  FaLocationDot,
  FaLock,
  FaMoneyBillWave,
  FaPhone,
  FaPlus,
  FaShieldHalved,
} from "react-icons/fa6";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiHeadphones,
  FiPackage,
  FiRefreshCw,
  FiRotateCcw,
  FiShield,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { IoReceiptOutline } from "react-icons/io5";

import AddressModal from "../../component/Cart/component/DeliveryAddressModal/DelivaryAddressModal";
import { getAddressPoint } from "../../utils/mapAddress";
import stores from "../../store/stores";

const FREE_SHIPPING_THRESHOLD = 500;
const FALLBACK_IMAGE = "/images/no-photo.svg";

/* -------------------------------------------------------------------------- */
/*  House Illustration (Consistent with Cart Design)                         */
/* -------------------------------------------------------------------------- */
const HouseIllustration = memo(() => (
  <Box
    position="absolute"
    right="8px"
    bottom="6px"
    pointerEvents="none"
    userSelect="none"
    opacity={{ base: 0.8, sm: 0.95 }}
  >
    <svg
      width="70"
      height="52"
      viewBox="0 0 72 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M0 48C14 44 38 43 72 48V54H0V48Z" fill="#FCE7E7" />
      <circle cx="11" cy="38" r="8" fill="#0D9488" opacity="0.85" />
      <rect x="10" y="42" width="2.5" height="7" rx="1" fill="#78350F" />
      <circle cx="63" cy="38" r="7" fill="#0D9488" opacity="0.8" />
      <rect x="62" y="42" width="2" height="7" rx="1" fill="#78350F" />
      <rect
        x="21"
        y="26"
        width="34"
        height="23"
        rx="2"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1"
      />
      <path d="M17 27L38 12L59 27H17Z" fill="#EF4444" />
      <rect x="48" y="16" width="4.5" height="8" fill="#B91C1C" rx="1" />
      <rect x="34" y="37" width="8" height="12" rx="1" fill="var(--color-primary)" />
      <rect x="25" y="31" width="6" height="6" rx="1" fill="#38BDF8" />
      <rect x="45" y="31" width="6" height="6" rx="1" fill="#38BDF8" />
    </svg>
  </Box>
));
HouseIllustration.displayName = "HouseIllustration";

/* -------------------------------------------------------------------------- */
/*  Checkout Client Component                                                 */
/* -------------------------------------------------------------------------- */
const CheckoutClient = memo(
  observer(() => {
    const { cartStore, auth, orderStore, shopStore } = stores;
    const router = useRouter();
    const searchParams = useSearchParams();
    const toast = useToast();

    const cBg = useColorModeValue("#F8FAFC", "var(--color-bg)");
    const cSurface = useColorModeValue("#FFFFFF", "var(--color-surface)");
    const cSurfaceElevated = useColorModeValue(
      "#FAFBFD",
      "var(--color-surface-elevated)"
    );
    const cBorder = useColorModeValue("#E2E8F0", "var(--color-border)");
    const cBorderSubtle = useColorModeValue("#E5EAF0", "var(--color-border)");
    const cText = useColorModeValue("#172033", "var(--color-text-primary)");
    const cTextMuted = useColorModeValue("#64748B", "var(--color-text-muted)");
    const cTextSubtle = useColorModeValue(
      "#475569",
      "var(--color-text-secondary)"
    );
    const cPrimary = "var(--color-primary)";
    const cPrimaryHover = "var(--color-primary-hover)";
    const cPrimarySoft = useColorModeValue(
      "#E6F7F3",
      "rgba(6, 95, 104, 0.2)"
    );
    const cBannerBg = useColorModeValue(
      "#FFF0F0",
      "rgba(239, 68, 68, 0.12)"
    );
    const cBannerBorder = useColorModeValue(
      "#FFD5D5",
      "rgba(239, 68, 68, 0.25)"
    );
    const cActiveBg = useColorModeValue(
      "#F0FDFB",
      "rgba(6, 95, 104, 0.15)"
    );

    const buyNowId = searchParams.get("productId");
    const isBuyNow = searchParams.get("buyNow") === "true";
    const buyNowColor = searchParams.get("color") || "";
    const buyNowSize = searchParams.get("size") || "";
    const buyNowOptions = searchParams.get("variant") || "";
    const buyNowVariant = useMemo(() => {
      if (buyNowOptions) {
        try {
          const parsed = JSON.parse(buyNowOptions);
          if (parsed && typeof parsed === "object") return parsed as Record<string, string>;
        } catch {
          // A broken link is treated like one without a choice
        }
      }
      if (!buyNowColor && !buyNowSize) return undefined;
      return {
        ...(buyNowColor ? { color: buyNowColor } : {}),
        ...(buyNowSize ? { size: buyNowSize } : {}),
      };
    }, [buyNowColor, buyNowOptions, buyNowSize]);

    const [buyNowProduct, setBuyNowProduct] = useState<any>(null);
    const [selectedAddress, setSelectedAddress] = useState<string>("");
    const [paymentMethod, setPaymentMethod] = useState<string>("cod");
    const [isProcessing, setIsProcessing] = useState(false);
    const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
    const [isScriptLoaded, setIsScriptLoaded] = useState(false);

    // Initialized Order State
    const [initializedOrder, setInitializedOrder] = useState<any>(null);
    const [isInitializing, setIsInitializing] = useState(false);
    const [initError, setInitError] = useState<string | null>(null);

    // Load Razorpay Checkout Script
    useEffect(() => {
      if (typeof window !== "undefined") {
        if ((window as any).Razorpay) {
          setIsScriptLoaded(true);
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => setIsScriptLoaded(true);
        document.body.appendChild(script);
      }
    }, []);

    // Fetch addresses if logged in
    useEffect(() => {
      if (auth.token && auth.addresses.length === 0) {
        auth.fetchAddresses();
      }
    }, [auth.token, auth]);

    const addresses = useMemo(() => auth.addresses || [], [auth.addresses]);

    // Pre-select default or first address
    useEffect(() => {
      if (addresses.length > 0 && !selectedAddress) {
        const defaultAddr = addresses.find((a: any) => a.isDefault);
        setSelectedAddress(
          defaultAddr
            ? defaultAddr._id || defaultAddr.id
            : addresses[0]._id || addresses[0].id
        );
      }
    }, [addresses, selectedAddress]);

    // Fetch Buy Now product if applicable
    useEffect(() => {
      let isMounted = true;
      if (isBuyNow && buyNowId) {
        shopStore
          .getProductById(buyNowId)
          .then((res: any) => {
            if (isMounted && res?.data) {
              setBuyNowProduct(res.data);
            }
          })
          .catch((err: any) => {
            console.error("Failed to fetch buy now product", err);
          });
      }
      return () => {
        isMounted = false;
      };
    }, [isBuyNow, buyNowId, shopStore]);

    const [couponInput, setCouponInput] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<{
      code: string;
      discountAmount: number;
      message: string;
    } | null>(null);
    const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
    const [couponLoading, setCouponLoading] = useState(false);
    const [walletBalance, setWalletBalance] = useState<number>(0);
    const [walletConfig, setWalletConfig] = useState<{
      walletRedemptionEnabled: boolean;
      cashbackEnabled: boolean;
      cashbackRatePercent: number;
      maxCashbackPerOrder: number;
      minOrderForCashback: number;
      cashbackScope: "all" | "selected";
    }>({
      walletRedemptionEnabled: true,
      cashbackEnabled: true,
      cashbackRatePercent: 2,
      maxCashbackPerOrder: 100,
      minOrderForCashback: 50,
      cashbackScope: "all",
    });
    const [useWallet, setUseWallet] = useState<boolean>(false);
    const useWalletRef = useRef<boolean>(false);
    const pricingTotalRef = useRef<number>(0);
    const DELIVERY_SLOTS = useMemo(
      () => [
        { id: "morning", label: "Morning", window: "9:00 AM - 12:00 PM" },
        { id: "afternoon", label: "Afternoon", window: "12:00 PM - 4:00 PM" },
        { id: "evening", label: "Evening", window: "4:00 PM - 8:00 PM" },
      ],
      []
    );
    const [fulfillmentMode, setFulfillmentMode] = useState<"delivery" | "pickup">("delivery");
    const fulfillmentModeRef = useRef<"delivery" | "pickup">("delivery");
    const [selectedSlotId, setSelectedSlotId] = useState<string>("morning");
    const selectedSlotIdRef = useRef<string>("morning");
    const couponStorageKey = useMemo(
      () => `checkout_coupon_${isBuyNow && buyNowId ? `buynow_${buyNowId}` : "cart"}`,
      [buyNowId, isBuyNow]
    );
    const walletStorageKey = useMemo(
      () => `checkout_wallet_${isBuyNow && buyNowId ? `buynow_${buyNowId}` : "cart"}`,
      [buyNowId, isBuyNow]
    );
    const appliedCouponCodeRef = useRef<string>("");

    useEffect(() => {
      if (typeof window === "undefined") return;
      const savedCode = sessionStorage.getItem(couponStorageKey) || "";
      if (savedCode && !appliedCouponCodeRef.current) {
        appliedCouponCodeRef.current = savedCode;
        setCouponInput(savedCode);
      }
      const savedWallet = sessionStorage.getItem(walletStorageKey) === "true";
      if (savedWallet) {
        useWalletRef.current = true;
        setUseWallet(true);
      }
    }, [couponStorageKey, walletStorageKey]);

    useEffect(() => {
      if (!auth.token) return;
      axios
        .get("/wallet/summary")
        .then((res) => {
          const d = res.data?.data;
          const bal = Number(d?.balance || 0);
          setWalletBalance(Number.isFinite(bal) ? bal : 0);
          if (d) {
            setWalletConfig({
              walletRedemptionEnabled: d.walletRedemptionEnabled !== false,
              cashbackEnabled: d.cashbackEnabled !== false,
              cashbackRatePercent: Number(d.cashbackRatePercent ?? 2),
              maxCashbackPerOrder: Number(d.maxCashbackPerOrder ?? 100),
              minOrderForCashback: Number(d.minOrderForCashback ?? 50),
              cashbackScope: d.cashbackScope === "selected" ? "selected" : "all",
            });
          }
        })
        .catch(() => {});
    }, [auth.token]);

    const selectedAddressRef = useRef(selectedAddress);
    selectedAddressRef.current = selectedAddress;
    const addressesRef = useRef(addresses);
    addressesRef.current = addresses;
    const buyNowProductRef = useRef(buyNowProduct);
    buyNowProductRef.current = buyNowProduct;
    const isInitInFlightRef = useRef(false);
    const didInitWithoutAddressRef = useRef(false);
    // A change made while the server is still pricing the order must not be lost
    const queuedInitRef = useRef<any[] | null>(null);
    const initOrderRef = useRef<(...args: any[]) => Promise<void>>(async () => {});

    // Initialize Order
    const initOrder = useCallback(async (
      couponOverride?: string,
      walletOverride?: boolean,
      modeOverride?: "delivery" | "pickup",
      slotIdOverride?: string
    ) => {
      if (!auth.token) return;
      if (isInitInFlightRef.current) {
        queuedInitRef.current = [couponOverride, walletOverride, modeOverride, slotIdOverride];
        return;
      }

      isInitInFlightRef.current = true;
      setIsInitializing(true);
      setInitError(null);
      try {
        let itemsPayload: any[] = [];

        if (isBuyNow && buyNowId) {
          let product = buyNowProductRef.current;
          if (!product) {
            const res = await shopStore.getProductById(buyNowId);
            if (res?.data) {
              product = res.data;
              setBuyNowProduct(product);
            }
          }
          if (product) {
            const mergedVariant = buyNowVariant || product.variant;
            itemsPayload.push({
              product: product._id || product.id,
              quantity: 1,
              ...(mergedVariant ? { variant: mergedVariant } : {}),
            });
          }
        } else {
          if (cartStore.cartItems.length === 0) {
            await cartStore.fetchCart();
          }
          if (cartStore.cartItems.length === 0) {
            setIsInitializing(false);
            return;
          }
          itemsPayload = cartStore.cartItems.map((item) => ({
            product: item.product?._id || item.product?.id,
            quantity: item.quantity || 1,
            variant: item.product?.variant,
          }));
        }

        if (itemsPayload.length > 0) {
          const currentAddresses: any[] = auth.addresses?.length ? auth.addresses : addressesRef.current;
          const address =
            currentAddresses.find((a: any) => (a._id || a.id) === selectedAddressRef.current) ||
            currentAddresses[0];

          const effectiveCoupon =
            couponOverride !== undefined
              ? couponOverride
              : appliedCouponCodeRef.current;

          const payload: any = {
            items: itemsPayload,
          };
          if (address) {
            payload.shippingAddress = address;
            didInitWithoutAddressRef.current = false;
          } else {
            didInitWithoutAddressRef.current = true;
          }
          if (effectiveCoupon) {
            payload.couponCode = effectiveCoupon;
          }
          payload.useWallet =
            walletOverride !== undefined ? walletOverride : useWalletRef.current;
          const activeMode =
            modeOverride !== undefined ? modeOverride : fulfillmentModeRef.current;
          const activeSlotId =
            slotIdOverride !== undefined ? slotIdOverride : selectedSlotIdRef.current;
          const activeSlot =
            DELIVERY_SLOTS.find((s) => s.id === activeSlotId) || DELIVERY_SLOTS[0];
          payload.fulfillmentMode = activeMode;
          payload.deliverySlot = activeSlot;

          const res = await orderStore.initializeOrder(payload);
          if (res?.success) {
            setInitializedOrder(res.data);
            if (effectiveCoupon) {
              const totalAppliedDiscount = (res.data?.orders || []).reduce(
                (sum: number, o: any) => sum + Number(o?.couponDiscount || 0),
                0
              );
              if (totalAppliedDiscount <= 0) {
                appliedCouponCodeRef.current = "";
                setAppliedCoupon(null);
                if (typeof window !== "undefined") {
                  sessionStorage.removeItem(couponStorageKey);
                }
                if (res.data?.couponWarning) {
                  toast({
                    title: "Coupon removed",
                    description: res.data.couponWarning,
                    status: "warning",
                    duration: 3000,
                    isClosable: true,
                  });
                }
              } else {
                const serverCode =
                  (res.data?.orders || []).find((o: any) => o?.couponCode)?.couponCode ||
                  effectiveCoupon;
                appliedCouponCodeRef.current = serverCode;
                setCouponInput(serverCode);
                setAppliedCoupon({
                  code: serverCode,
                  discountAmount: totalAppliedDiscount,
                  message: `Coupon ${serverCode} applied! You saved ₹${totalAppliedDiscount}`,
                });
              }
            }
            if (res.data?.shippingAddress?._id) {
              setSelectedAddress((prev: string) => prev || res.data.shippingAddress._id);
            }
            const companyIds = Array.from(
              new Set(
                (res.data?.orders || [])
                  .map((o: any) => String(o?.company?._id || o?.company || ""))
                  .filter(Boolean)
              )
            );
            if (companyIds.length > 0) {
              axios
                .get(`/coupon/available?companyIds=${companyIds.join(",")}`)
                .then((cRes) => {
                  setAvailableCoupons(
                    Array.isArray(cRes.data?.data) ? cRes.data.data : []
                  );
                })
                .catch(() => {});
            }
          } else {
            setInitError(res?.message || "Failed to initialize order details.");
          }
        }
      } catch (error: any) {
        console.error("Order initialization error:", error);
        setInitError(
          error?.message || "Could not prepare order with current items."
        );
      } finally {
        isInitInFlightRef.current = false;
        const queued = queuedInitRef.current;
        queuedInitRef.current = null;
        if (queued) {
          await initOrderRef.current(...queued);
        } else {
          setIsInitializing(false);
        }
      }
    }, [
      auth,
      buyNowId,
      buyNowVariant,
      cartStore,
      couponStorageKey,
      isBuyNow,
      orderStore,
      shopStore,
      toast,
    ]);

    initOrderRef.current = initOrder;

    const handleApplyCoupon = useCallback(
      async (codeToApply?: string) => {
        const code = String(codeToApply ?? couponInput).trim().toUpperCase();
        if (!code || couponLoading) return;

        const itemsPayload = isBuyNow && buyNowProduct
          ? [{ product: buyNowProduct._id || buyNowProduct.id, quantity: 1, ...(buyNowVariant ? { variant: buyNowVariant } : {}) }]
          : cartStore.cartItems.map((item) => ({
              product: item.product?._id || item.product?.id,
              quantity: item.quantity || 1,
              ...(item.product?.variant ? { variant: item.product.variant } : {}),
            }));

        if (itemsPayload.length === 0) return;

        setCouponLoading(true);
        try {
          const res = await axios.post("/coupon/validate", {
            code,
            items: itemsPayload,
          });
          const data = res.data?.data;
          if (data) {
            appliedCouponCodeRef.current = data.code;
            if (typeof window !== "undefined") {
              sessionStorage.setItem(couponStorageKey, data.code);
            }
            setCouponInput(data.code);
            setAppliedCoupon({
              code: data.code,
              discountAmount: Number(data.discountAmount || 0),
              message: data.message || `Coupon ${data.code} applied!`,
            });
            await initOrder(data.code);
            if (appliedCouponCodeRef.current === data.code) {
              toast({
                title: data.message || `Coupon ${data.code} applied`,
                status: "success",
                duration: 2500,
                isClosable: true,
              });
            }
          }
        } catch (err: any) {
          toast({
            title: "Coupon not applicable",
            description: err?.response?.data?.message || "Invalid or expired coupon",
            status: "warning",
            duration: 3000,
            isClosable: true,
          });
        } finally {
          setCouponLoading(false);
        }
      },
      [buyNowProduct, buyNowVariant, cartStore.cartItems, couponInput, couponLoading, couponStorageKey, initOrder, isBuyNow, toast]
    );

    const handleRemoveCoupon = useCallback(async () => {
      appliedCouponCodeRef.current = "";
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(couponStorageKey);
      }
      setAppliedCoupon(null);
      setCouponInput("");
      await initOrder("");
      toast({
        title: "Coupon removed",
        status: "info",
        duration: 1800,
      });
    }, [couponStorageKey, initOrder, toast]);

    useEffect(() => {
      if (auth.token) {
        initOrder();
      }
    }, [auth.token, isBuyNow, buyNowId, cartStore.cartItems.length, initOrder]);

    useEffect(() => {
      if (
        auth.token &&
        addresses.length > 0 &&
        didInitWithoutAddressRef.current
      ) {
        didInitWithoutAddressRef.current = false;
        initOrder();
      }
    }, [auth.token, addresses.length, initOrder]);

    // Address modal controls
    const {
      isOpen: isAddressModalOpen,
      onOpen: onAddressModalOpen,
      onClose: onAddressModalClose,
    } = useDisclosure();

    const handleSelectAddress = useCallback(
      async (addressId: string) => {
        setSelectedAddress(addressId);
        const address = (auth.addresses || []).find(
          (a: any) => (a._id || a.id) === addressId
        );
        if (!address || !auth.token) return;

        selectedAddressRef.current = addressId;
        await initOrder();
        toast({
          title: "Delivery address updated",
          status: "success",
          duration: 2000,
        });
      },
      [auth, initOrder, toast]
    );

    const handleAddNewAddress = useCallback(
      async (newAddress: any) => {
        try {
          const res = await auth.addAddress(newAddress);
          await auth.fetchAddresses();
          const newId = res?.data?._id || res?.data?.id;
          if (newId) {
            handleSelectAddress(newId);
          }
          toast({
            title: "Address saved",
            status: "success",
            duration: 2500,
            isClosable: true,
          });
        } catch (err: any) {
          toast({
            title: "Failed to add address",
            description: err?.message,
            status: "error",
            duration: 3000,
            isClosable: true,
          });
          throw err;
        }
      },
      [auth, handleSelectAddress, toast]
    );

    const handleUpdateAddress = useCallback(
      async (id: string, data: any) => {
        try {
          await auth.updateAddress(id, data);
          await auth.fetchAddresses();
          if (selectedAddressRef.current === id) {
            await initOrder();
          }
        } catch (err: any) {
          toast({ title: "Failed to update address", description: err?.message, status: "error" });
          throw err;
        }
      },
      [auth, initOrder, toast]
    );

    const handleDeleteAddress = useCallback(
      async (id: string) => {
        try {
          await auth.deleteAddress(id);
          await auth.fetchAddresses();
          if (selectedAddress === id) {
            setSelectedAddress("");
          }
        } catch {
          toast({ title: "Failed to delete address", status: "error" });
        }
      },
      [auth, selectedAddress, toast]
    );

    // Place Order Handler
    const handlePlaceOrder = useCallback(async () => {
      if (!auth.token) {
        toast({
          title: "Please sign in to place your order",
          status: "info",
          position: "top",
        });
        router.push("/login?redirect=/checkout");
        return;
      }

      if (!selectedAddress && fulfillmentModeRef.current !== "pickup") {
        toast({
          title: "Delivery address required",
          description: "Please select or add a delivery address to proceed.",
          status: "warning",
          position: "top",
        });
        onAddressModalOpen();
        return;
      }

      const chosenAddress = addresses.find((a: any) => (a._id || a.id) === selectedAddress);
      if (chosenAddress && !getAddressPoint(chosenAddress) && fulfillmentModeRef.current !== "pickup") {
        toast({
          title: "Pick your address on the map",
          description: "This saved address has no map location, so delivery cannot be calculated for it.",
          status: "warning",
          position: "top",
        });
        onAddressModalOpen();
        return;
      }

      if (isInitInFlightRef.current || !initializedOrder?.orders?.length) {
        toast({
          title: "Updating your order total",
          description: "Please check the amount and try again in a moment.",
          status: "info",
          duration: 2500,
        });
        if (!isInitInFlightRef.current) void initOrder();
        return;
      }

      setIsProcessing(true);
      let keepProcessing = false;
      try {
        const address = addresses.find(
          (a: any) => (a._id || a.id) === selectedAddress
        );

        if (paymentMethod === "cod" || pricingTotalRef.current <= 0) {
          const initializedOrderIds = Array.isArray(initializedOrder?.orders)
            ? initializedOrder.orders.map((o: any) => o?._id).filter(Boolean)
            : [];
          const payload: any = {
            shippingAddress: address,
            paymentMethod: "cod",
            expectedTotal: pricingTotalRef.current,
            ...(initializedOrderIds.length > 0 ? { orderIds: initializedOrderIds } : {}),
          };

          await stores.orderStore.confirmOrder(payload);

          appliedCouponCodeRef.current = "";
          useWalletRef.current = false;
          if (typeof window !== "undefined") {
            sessionStorage.removeItem(couponStorageKey);
            sessionStorage.removeItem(walletStorageKey);
          }

          toast({
            title: "Order Placed Successfully! 🎉",
            description: "Thank you for your order. We are preparing it for delivery.",
            status: "success",
            duration: 5000,
            isClosable: true,
          });

          if (!isBuyNow) {
            cartStore.clearCart();
          } else {
            void cartStore.fetchCart(true);
          }
          router.push("/account?tab=orders");
        } else if (paymentMethod === "online") {
          if (
            !isScriptLoaded ||
            typeof window === "undefined" ||
            !(window as any).Razorpay
          ) {
            toast({
              title: "Payment SDK not ready",
              description: "Please check your connection and try again.",
              status: "warning",
            });
            return;
          }

          let orderIds: string[] = [];
          if (
            initializedOrder?.orders &&
            Array.isArray(initializedOrder.orders)
          ) {
            orderIds = initializedOrder.orders
              .map((o: any) => o._id || o.id)
              .filter(Boolean);
          } else if (Array.isArray(initializedOrder)) {
            orderIds = initializedOrder
              .map((o: any) => o._id || o.id)
              .filter(Boolean);
          } else if (initializedOrder?._id || initializedOrder?.id) {
            orderIds = [initializedOrder._id || initializedOrder.id];
          }

          // Auto-heal fallback: if orderIds not found, try initializing immediately
          if (orderIds.length === 0) {
            let itemsPayload: any[] = [];
            const activeBuyNowProduct = buyNowProductRef.current;
            if (isBuyNow && activeBuyNowProduct) {
              const mergedVariant = buyNowVariant || activeBuyNowProduct.variant;
              itemsPayload.push({
                product: activeBuyNowProduct._id || activeBuyNowProduct.id,
                quantity: 1,
                ...(mergedVariant ? { variant: mergedVariant } : {}),
              });
            } else if (cartStore.cartItems.length > 0) {
              itemsPayload = cartStore.cartItems.map((item) => ({
                product: item.product?._id || item.product?.id,
                quantity: item.quantity || 1,
                variant: item.product?.variant,
              }));
            }

            if (itemsPayload.length > 0) {
              const activeSlot =
                DELIVERY_SLOTS.find((s) => s.id === selectedSlotIdRef.current) || DELIVERY_SLOTS[0];
              const res = await orderStore.initializeOrder({
                items: itemsPayload,
                shippingAddress: address,
                ...(appliedCouponCodeRef.current ? { couponCode: appliedCouponCodeRef.current } : {}),
                useWallet: useWalletRef.current,
                fulfillmentMode: fulfillmentModeRef.current,
                deliverySlot: activeSlot,
              });
              if (res?.success && res.data) {
                setInitializedOrder(res.data);
                if (res.data.orders && Array.isArray(res.data.orders)) {
                  orderIds = res.data.orders.map((o: any) => o._id || o.id).filter(Boolean);
                } else if (res.data._id || res.data.id) {
                  orderIds = [res.data._id || res.data.id];
                }
              }
            }
          }

          if (orderIds.length === 0) {
            throw new Error("Unable to identify order references for payment. Please refresh the page and try again.");
          }

          const paymentOrder = await stores.orderStore.createPaymentOrder({
            orderIds,
            expectedTotal: pricingTotalRef.current,
          });

          if (!paymentOrder || !paymentOrder.success) {
            throw new Error(
              paymentOrder?.message || "Failed to initiate payment"
            );
          }

          const { data: rzpOrder } = paymentOrder;

          const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
          if (!razorpayKey) {
            throw new Error("Payment gateway key is not configured.");
          }

          const options: any = {
            key: razorpayKey,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency || "INR",
            name: "Business Sahayata",
            description: "Order Payment",
            image: "https://www.businesssahayata.com/images/business-sahayata-logo.svg",
            order_id: rzpOrder.id,
            handler: async (response: any) => {
              setIsVerifyingPayment(true);
              setIsProcessing(true);
              try {
                const verifyRes = await stores.orderStore.verifyPayment({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                });

                if (verifyRes.success) {
                  toast({
                    title: "Payment Successful! 🎉",
                    description: "Your order has been placed successfully.",
                    status: "success",
                    duration: 5000,
                    isClosable: true,
                  });
                  if (!isBuyNow) {
                    cartStore.clearCart();
                  }
                  appliedCouponCodeRef.current = "";
                  useWalletRef.current = false;
                  if (typeof window !== "undefined") {
                    sessionStorage.removeItem(couponStorageKey);
                    sessionStorage.removeItem(walletStorageKey);
                  }
                  router.push("/account?tab=orders");
                } else {
                  setIsVerifyingPayment(false);
                  setIsProcessing(false);
                  toast({
                    title: "Payment Verification Failed",
                    description: verifyRes.message || "Please contact support.",
                    status: "error",
                  });
                }
              } catch (err: any) {
                setIsVerifyingPayment(false);
                setIsProcessing(false);
                const orderChanged = Number(err?.statusCode) === 409;
                toast({
                  title: orderChanged ? "Order not placed" : "Payment Verification Failed",
                  description: err.message || "An unexpected error occurred.",
                  status: orderChanged ? "warning" : "error",
                  duration: 9000,
                  isClosable: true,
                });
                if (orderChanged) void initOrder();
              }
            },
            prefill: {
              name: auth.user?.name || auth.user?.username || "",
              email: auth.user?.email || "",
              contact: auth.user?.phone || "",
            },
            theme: {
              color: themeConfig.colors.primary,
            },
            modal: {
              ondismiss: () => {
                setIsProcessing(false);
                toast({
                  title: "Payment cancelled",
                  description: "You closed the payment window before completing the payment.",
                  status: "info",
                  duration: 3000,
                });
              },
            },
          };

          if (Capacitor.isNativePlatform()) {
            try {
              keepProcessing = true;
              const { Checkout } = await import("capacitor-razorpay");
              const nativeRes: any = await Checkout.open(options);
              const paymentData = nativeRes?.response || nativeRes;
              if (paymentData?.razorpay_payment_id) {
                await new Promise((r) => setTimeout(r, 300));
                await options.handler(paymentData);
              }
            } catch (nativeErr: any) {
              setIsProcessing(false);
              setIsVerifyingPayment(false);
              const msg = nativeErr?.message || nativeErr?.description || "Payment cancelled or failed.";
              toast({
                title: "Payment Failed",
                description: msg,
                status: "error",
              });
            }
            return;
          }

          const rzp = new (window as any).Razorpay(options);
          rzp.on("payment.failed", function (response: any) {
            setIsProcessing(false);
            toast({
              title: "Payment Failed",
              description:
                response.error?.description || "Transaction was declined.",
              status: "error",
            });
          });
          keepProcessing = true;
          rzp.open();
          return;
        }
      } catch (error: any) {
        const needsReview = Number(error?.statusCode) === 409;
        toast({
          title: needsReview ? "Please review your order" : "Order Failed",
          description:
            error.message ||
            "Could not complete your order. Please try again.",
          status: needsReview ? "warning" : "error",
          duration: 6000,
          isClosable: true,
        });
        // Price, stock or shop status moved on: show the fresh total before the buyer retries
        if (needsReview) void initOrder();
      } finally {
        if (!keepProcessing) {
          setIsProcessing(false);
        }
      }
    }, [
      addresses,
      auth.token,
      auth.user?.email,
      auth.user?.name,
      auth.user?.phone,
      auth.user?.username,
      cartStore,
      initOrder,
      initializedOrder,
      isBuyNow,
      isScriptLoaded,
      onAddressModalOpen,
      paymentMethod,
      router,
      selectedAddress,
      toast,
    ]);

    /* -------------------------------------------------------------------------- */
    /*  Robust Normalized Display Items Calculation                              */
    /* -------------------------------------------------------------------------- */
    const displayItems = useMemo(() => {
      // 1. Buy Now Mode
      if (isBuyNow && buyNowProduct) {
        const chosenProduct = withVariant(buyNowProduct, buyNowVariant);
        const rawBase = Number(chosenProduct.price ?? 0);
        const rawDisc = Number(chosenProduct.discountPrice ?? 0);
        const price =
          Number.isFinite(rawDisc) && rawDisc > 0 && (rawBase <= 0 || rawDisc < rawBase)
            ? rawDisc
            : rawBase;
        const img =
          chosenProduct.images?.[0]?.url ||
          chosenProduct.images?.[0] ||
          chosenProduct.image ||
          FALLBACK_IMAGE;

        return [
          {
            id: buyNowProduct._id || buyNowProduct.id || "buy-now",
            name:
              buyNowProduct.title ||
              buyNowProduct.name ||
              buyNowProduct.productName ||
              "Selected Product",
            image: typeof img === "string" ? img : img?.url || FALLBACK_IMAGE,
            quantity: 1,
            unitPrice: price,
            total: price,
            variant: chosenProduct.variant,
          },
        ];
      }

      // 2. From Initialized Order if populated
      const rawItems = initializedOrder?.orders
        ? initializedOrder.orders.flatMap((o: any) => o.items || [])
        : initializedOrder?.items || [];

      if (rawItems.length > 0) {
        return rawItems.map((item: any, idx: number) => {
          const rawId =
            item.product?._id ||
            item.product?.id ||
            item.product ||
            item._id ||
            `item-${idx}`;

          const matchedCart = cartStore.cartItems.find(
            (c) =>
              (c.product?._id || c.product?.id) === rawId &&
              getVariantKey(c.product?.variant) === getVariantKey(item.variant)
          );

          const name =
            item.productName ||
            item.product?.title ||
            item.product?.name ||
            item.title ||
            item.name ||
            matchedCart?.product?.title ||
            matchedCart?.product?.name ||
            "Cart Item";

          const rawImg =
            item.image ||
            item.images?.[0]?.url ||
            item.images?.[0] ||
            item.product?.images?.[0]?.url ||
            item.product?.images?.[0] ||
            item.product?.image ||
            matchedCart?.product?.images?.[0]?.url ||
            matchedCart?.product?.images?.[0] ||
            matchedCart?.product?.image ||
            FALLBACK_IMAGE;

          const quantity = item.quantity || matchedCart?.quantity || 1;
          const unitPrice = Number(
            item.unitPrice ||
              item.price ||
              item.product?.discountPrice ||
              item.product?.price ||
              matchedCart?.product?.discountPrice ||
              matchedCart?.product?.price ||
              0
          );
          const lineTotal = Number(
            item.total ||
              item.itemTotal ||
              unitPrice * quantity ||
              0
          );

          return {
            id: rawId,
            name,
            image:
              typeof rawImg === "string"
                ? rawImg
                : rawImg?.url || FALLBACK_IMAGE,
            quantity,
            unitPrice,
            total: lineTotal,
            variant: item.variant || matchedCart?.product?.variant,
          };
        });
      }

      // 3. Fallback to cartStore items
      return cartStore.cartItems.map((c, idx) => {
        const p = c.product || {};
        const rawBase = Number(p.price ?? 0);
        const rawDisc = Number(p.discountPrice ?? 0);
        const unitPrice =
          Number.isFinite(rawDisc) && rawDisc > 0 && (rawBase <= 0 || rawDisc < rawBase)
            ? rawDisc
            : rawBase;
        const rawImg =
          p.images?.[0]?.url ||
          p.images?.[0] ||
          p.image ||
          FALLBACK_IMAGE;

        return {
          id: p._id || p.id || `cart-${idx}`,
          name: p.title || p.name || "Product Item",
          image:
            typeof rawImg === "string"
              ? rawImg
              : rawImg?.url || FALLBACK_IMAGE,
          quantity: c.quantity || 1,
          unitPrice,
          total: unitPrice * (c.quantity || 1),
          variant: p.variant,
        };
      });
    }, [isBuyNow, buyNowProduct, buyNowVariant, initializedOrder, cartStore.cartItems]);

    const currentAddressForEstimate = useMemo(() => {
      return (
        addresses.find((a: any) => (a._id || a.id) === selectedAddress) ||
        addresses[0]
      );
    }, [addresses, selectedAddress]);

    const deliveryEstimate = useDeliveryEstimate(
      displayItems,
      currentAddressForEstimate,
      fulfillmentMode
    );

    /* -------------------------------------------------------------------------- */
    /*  Robust Pricing Breakdown Calculation                                      */
    /* -------------------------------------------------------------------------- */
    const pricing = useMemo(() => {
      const quote = initializedOrder?.quote;

      // Subtotal
      const quoteSubtotal = quote?.breakup
        ?.filter((b: any) => b.title_type === "item")
        ?.reduce(
          (sum: number, b: any) => sum + parseFloat(b.price?.value || 0),
          0
        );

      const calculatedSubtotal = displayItems.reduce(
        (sum, item) => sum + (item.total || item.unitPrice * item.quantity),
        0
      );

      const subtotal =
        quoteSubtotal && quoteSubtotal > 0
          ? quoteSubtotal
          : calculatedSubtotal;

      // Tax
      const quoteTax = quote?.breakup
        ?.filter((b: any) => b.title_type === "tax")
        ?.reduce(
          (sum: number, b: any) => sum + parseFloat(b.price?.value || 0),
          0
        );
      const tax = quoteTax || 0;

      // Delivery Fee (sum across all vendor quotes in multi-seller cart)
      const deliveryBreakups = (quote?.breakup || []).filter(
        (b: any) => b.title_type === "delivery"
      );
      const quoteDelivery =
        deliveryBreakups.length > 0
          ? deliveryBreakups.reduce(
              (sum: number, b: any) => sum + parseFloat(b.price?.value || 0),
              0
            )
          : undefined;

      const deliveryFee =
        quoteDelivery !== undefined
          ? quoteDelivery
          : deliveryEstimate.deliveryFee;

      // Coupon Discount
      const ordersList = Array.isArray(initializedOrder?.orders)
        ? initializedOrder.orders
        : [];
      const serverCouponDiscount = ordersList.reduce(
        (sum: number, o: any) => sum + Number(o?.couponDiscount || 0),
        0
      );
      const couponDiscount =
        serverCouponDiscount > 0
          ? serverCouponDiscount
          : appliedCoupon?.discountAmount || 0;

      const walletDiscount = ordersList.reduce(
        (sum: number, o: any) => sum + Number(o?.walletDiscount || 0),
        0
      );

      // Total
      const hasQuoteTotal = quote?.price?.value !== undefined && quote?.price?.value !== null;
      const quoteTotal = parseFloat(quote?.price?.value || "0");
      const total = hasQuoteTotal
        ? Math.max(0, quoteTotal)
        : Math.max(0, subtotal + deliveryFee - couponDiscount - walletDiscount);

      return {
        subtotal,
        tax,
        deliveryFee,
        isFreeDelivery: deliveryFee === 0,
        couponDiscount,
        walletDiscount,
        total,
      };
    }, [initializedOrder, displayItems, appliedCoupon?.discountAmount, deliveryEstimate.deliveryFee]);

    pricingTotalRef.current = pricing.total;

    const currentAddress = useMemo(() => {
      return (
        addresses.find((a: any) => (a._id || a.id) === selectedAddress) ||
        addresses[0]
      );
    }, [addresses, selectedAddress]);

    /* -------------------------------------------------------------------------- */
    /*  STATE 1: Not Logged In                                                    */
    /* -------------------------------------------------------------------------- */
    if (!auth.token) {
      return (
        <Box bg={cBg} minH="80vh" py={{ base: 8, md: 16 }} px={4}>
          <Container maxW="md">
            <Box
              bg={cSurface}
              borderRadius="24px"
              p={{ base: 6, sm: 8 }}
              textAlign="center"
              border="1px solid"
              borderColor={cBorder}
              boxShadow="0 4px 20px -2px rgba(15, 23, 42, 0.05)"
            >
              <Flex
                w="64px"
                h="64px"
                borderRadius="full"
                bg={cPrimarySoft}
                color={cPrimary}
                align="center"
                justify="center"
                mx="auto"
                mb={4}
              >
                <Icon as={FaLock} boxSize={6} />
              </Flex>
              <Heading fontSize="xl" fontWeight="800" color={cText} mb={2}>
                Sign In to Complete Checkout
              </Heading>
              <Text fontSize="sm" color={cTextMuted} mb={6} lineHeight="tall">
                Please sign in or create an account to save your delivery address,
                track orders, and complete your purchase securely.
              </Text>
              <VStack spacing={3}>
                <Button
                  as={NextLink}
                  href="/login?redirect=/checkout"
                  w="full"
                  h="46px"
                  bg={cPrimary}
                  color="#FFFFFF"
                  fontWeight="700"
                  borderRadius="14px"
                  _hover={{ bg: cPrimaryHover }}
                >
                  Sign In / Register
                </Button>
                <Button
                  as={NextLink}
                  href="/products"
                  w="full"
                  h="46px"
                  variant="outline"
                  borderColor={cBorder}
                  color={cTextMuted}
                  fontWeight="600"
                  borderRadius="14px"
                  _hover={{ bg: cBg }}
                >
                  Continue Browsing
                </Button>
              </VStack>
            </Box>
          </Container>
        </Box>
      );
    }

    /* -------------------------------------------------------------------------- */
    /*  STATE 2: Loading / Preparing                                              */
    /* -------------------------------------------------------------------------- */
    if (isInitializing && displayItems.length === 0) {
      return (
        <Box bg={cBg} minH="80vh" py={20} px={4} textAlign="center">
          <Spinner size="xl" color={cPrimary} thickness="4px" speed="0.75s" />
          <Heading fontSize="lg" fontWeight="700" color={cText} mt={6} mb={1}>
            Preparing Your Order...
          </Heading>
          <Text fontSize="sm" color={cTextMuted}>
            Validating pricing, inventory, and delivery options
          </Text>
        </Box>
      );
    }

    /* -------------------------------------------------------------------------- */
    /*  STATE 3: Cart is Empty (and not Buy Now)                                 */
    /* -------------------------------------------------------------------------- */
    if (!isBuyNow && displayItems.length === 0) {
      return (
        <Box bg={cBg} minH="80vh" py={{ base: 12, md: 20 }} px={4}>
          <Container maxW="md">
            <Box
              bg={cSurface}
              borderRadius="24px"
              p={{ base: 6, sm: 8 }}
              textAlign="center"
              border="1px solid"
              borderColor={cBorder}
              boxShadow="0 4px 20px -2px rgba(15, 23, 42, 0.05)"
            >
              <Flex
                w="64px"
                h="64px"
                borderRadius="full"
                bg={cBannerBg}
                color="#EF4444"
                align="center"
                justify="center"
                mx="auto"
                mb={4}
              >
                <Icon as={FiShoppingBag} boxSize={7} />
              </Flex>
              <Heading fontSize="xl" fontWeight="800" color={cText} mb={2}>
                Your Cart is Empty
              </Heading>
              <Text fontSize="sm" color={cTextMuted} mb={6}>
                You do not have any items ready for checkout. Add some items to your
                cart and proceed here.
              </Text>
              <Button
                as={NextLink}
                href="/products"
                w="full"
                h="46px"
                bg={cPrimary}
                color="#FFFFFF"
                fontWeight="700"
                borderRadius="14px"
                _hover={{ bg: cPrimaryHover }}
              >
                Explore Products
              </Button>
            </Box>
          </Container>
        </Box>
      );
    }

    /* -------------------------------------------------------------------------- */
    /*  MAIN CHECKOUT INTERFACE                                                   */
    /* -------------------------------------------------------------------------- */
    return (
      <Box bg={cBg} minH="100vh" py={{ base: 4, md: 8 }} px={{ base: 2, sm: 4, lg: 6 }}>
        <Container maxW="container.xl" px={{ base: 2, sm: 4 }}>
          {/* Navigation Breadcrumb / Header */}
          <Flex
            justify="space-between"
            align="center"
            mb={{ base: 4, md: 6 }}
            wrap="wrap"
            gap={2}
          >
            <HStack spacing={3}>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Icon as={FiArrowLeft} />}
                onClick={() => router.back()}
                color={cTextMuted}
                _hover={{ color: cPrimary, bg: cPrimarySoft }}
                borderRadius="10px"
                px={3}
              >
                Back
              </Button>
              <Heading
                fontSize={{ base: "xl", sm: "24px" }}
                fontWeight="800"
                color={cText}
                letterSpacing="-0.02em"
              >
                Secure Checkout
              </Heading>
            </HStack>

            <HStack
              spacing={2}
              bg={cPrimarySoft}
              px={3}
              py={1.5}
              borderRadius="full"
              color={cPrimary}
              fontSize="xs"
              fontWeight="700"
            >
              <Icon as={FaShieldHalved} boxSize={3.5} />
              <Text>256-Bit SSL Encrypted</Text>
            </HStack>
          </Flex>

          {/* Optional Init Error Warning with Retry */}
          {initError && (
            <Box
              mb={6}
              bg="#FFFBEB"
              border="1px solid #FDE68A"
              borderRadius="16px"
              p={4}
            >
              <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
                <HStack spacing={3}>
                  <Icon as={FiAlertCircle} color="#D97706" boxSize={5} />
                  <Box>
                    <Text fontWeight="700" fontSize="sm" color="#92400E">
                      Notice regarding order preview
                    </Text>
                    <Text fontSize="xs" color="#B45309">
                      {initError} Pricing shown below is calculated from current item details.
                    </Text>
                  </Box>
                </HStack>
                <Button
                  size="xs"
                  variant="outline"
                  borderColor="#D97706"
                  color="#D97706"
                  leftIcon={<Icon as={FiRefreshCw} />}
                  onClick={() => void initOrder()}
                  isLoading={isInitializing}
                >
                  Retry Sync
                </Button>
              </Flex>
            </Box>
          )}

          <Grid
            templateColumns={{ base: "1fr", lg: "1.45fr 1fr" }}
            gap={{ base: 4, lg: 7 }}
          >
            {/* LEFT COLUMN: Delivery Address + Payment Method + Items Review */}
            <GridItem>
              <VStack spacing={{ base: 4, md: 5 }} align="stretch">
                {/* 1. DELIVERY ADDRESS SECTION */}
                <Box
                  bg={cSurface}
                  borderRadius="20px"
                  border="1px solid"
                  borderColor={cBorderSubtle}
                  p={{ base: 4, sm: 5 }}
                  boxShadow="0 2px 10px rgba(0, 0, 0, 0.02)"
                >
                  <Flex justify="space-between" align="center" mb={3.5}>
                    <HStack spacing={2.5} align="center">
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg={cPrimarySoft}
                        color={cPrimary}
                        align="center"
                        justify="center"
                      >
                        <Icon as={FaLocationDot} boxSize={3.5} />
                      </Flex>
                      <Box>
                        <Text fontWeight="800" fontSize="16px" color={cText}>
                          Delivery Address
                        </Text>
                        <Text fontSize="xs" color={cTextMuted}>
                          Where should we deliver your order?
                        </Text>
                      </Box>
                    </HStack>

                    {currentAddress && (
                      <Button
                        variant="unstyled"
                        color={cPrimary}
                        fontWeight="700"
                        fontSize="13px"
                        h="auto"
                        p={0}
                        _hover={{
                          textDecoration: "underline",
                          color: cPrimaryHover,
                        }}
                        onClick={onAddressModalOpen}
                      >
                        Change
                      </Button>
                    )}
                  </Flex>

                  {currentAddress &&
                  (currentAddress.addressLine1 || currentAddress.line1) ? (
                    <Box
                      bg={cBannerBg}
                      border="1px solid"
                      borderColor={cBannerBorder}
                      borderRadius="16px"
                      p={{ base: "14px", sm: "16px" }}
                      position="relative"
                      overflow="hidden"
                    >
                      <HouseIllustration />

                      <Box
                        position="relative"
                        zIndex={1}
                        pr={{ base: "48px", sm: "64px" }}
                      >
                        <HStack spacing={2} align="center" mb={1.5} wrap="wrap">
                          <Icon as={FaHouse} color="#E53E3E" boxSize={3.5} />
                          <Text fontWeight="800" fontSize="14px" color={cText}>
                            {currentAddress.name ||
                              currentAddress.fullName ||
                              "Primary Address"}
                          </Text>
                          <Badge
                            bg="#FCE7E7"
                            color="#E53E3E"
                            fontSize="10px"
                            fontWeight="800"
                            px="7px"
                            py="1.5px"
                            borderRadius="full"
                            letterSpacing="0.04em"
                          >
                            {currentAddress.isDefault ? "DEFAULT" : "SELECTED"}
                          </Badge>
                        </HStack>

                        <Text
                          fontSize="13px"
                          color={cTextSubtle}
                          lineHeight="1.5"
                          mb={2}
                        >
                          {[
                            currentAddress.addressLine1 || currentAddress.line1,
                            currentAddress.addressLine2 || currentAddress.line2,
                            currentAddress.city,
                            currentAddress.state,
                            currentAddress.postalCode,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </Text>

                        {!getAddressPoint(currentAddress) && (
                          <Text fontSize="12px" fontWeight="600" color="orange.500" mb={2}>
                            Pick this address on the map to use it for delivery
                          </Text>
                        )}

                        {(currentAddress.phone || auth.user?.phone) && (
                          <HStack
                            spacing={1.5}
                            color={cTextSubtle}
                            fontSize="12px"
                            fontWeight="600"
                            align="center"
                          >
                            <Icon as={FaPhone} boxSize={3} color={cTextMuted} />
                            <Text>
                              Contact:{" "}
                              {currentAddress.phone || auth.user?.phone}
                            </Text>
                          </HStack>
                        )}
                      </Box>
                    </Box>
                  ) : (
                    <Box
                      border="2px dashed"
                      borderColor={cBorder}
                      bg={cActiveBg}
                      borderRadius="16px"
                      p={5}
                      textAlign="center"
                    >
                      <Icon as={FaLocationDot} color={cPrimary} boxSize={6} mb={2} />
                      <Text fontWeight="700" fontSize="14px" color={cText} mb={1}>
                        No Delivery Address Selected
                      </Text>
                      <Text fontSize="xs" color={cTextMuted} mb={4}>
                        Please add or select a shipping destination to proceed with
                        checkout.
                      </Text>
                      <Button
                        size="sm"
                        bg={cPrimary}
                        color="#FFFFFF"
                        fontWeight="700"
                        borderRadius="12px"
                        _hover={{ bg: cPrimaryHover }}
                        leftIcon={<Icon as={FaPlus} />}
                        onClick={onAddressModalOpen}
                      >
                        Add Delivery Address
                      </Button>
                    </Box>
                  )}
                </Box>

                {/* 1B. DELIVERY SLOT & STORE PICKUP */}
                <Box
                  bg={cSurface}
                  borderRadius="20px"
                  border="1px solid"
                  borderColor={cBorderSubtle}
                  p={{ base: 4, sm: 5 }}
                  boxShadow="0 2px 10px rgba(0, 0, 0, 0.02)"
                >
                  <Flex align="center" justify="space-between" mb={3.5} flexWrap="wrap" gap={2}>
                    <HStack spacing={2.5} align="center">
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg={cPrimarySoft}
                        color={cPrimary}
                        align="center"
                        justify="center"
                      >
                        <Icon as={FiClock} boxSize={3.5} />
                      </Flex>
                      <Box>
                        <Text fontWeight="800" fontSize="16px" color={cText}>
                          Delivery Mode &amp; Time Slot
                        </Text>
                        <Text fontSize="xs" color={cTextMuted}>
                          Choose doorstep delivery or free verified store pickup
                        </Text>
                      </Box>
                    </HStack>
                  </Flex>

                  <SimpleGrid columns={2} spacing={3} mb={4}>
                    <Box
                      as="button"
                      type="button"
                      textAlign="left"
                      p={3.5}
                      borderRadius="14px"
                      border="1.5px solid"
                      borderColor={fulfillmentMode === "delivery" ? cPrimary : cBorder}
                      bg={fulfillmentMode === "delivery" ? cPrimarySoft : cSurfaceElevated}
                      onClick={() => {
                        fulfillmentModeRef.current = "delivery";
                        setFulfillmentMode("delivery");
                        void initOrder(undefined, undefined, "delivery", undefined);
                      }}
                    >
                      <HStack justify="space-between" mb={1}>
                        <Text fontSize="13px" fontWeight="800" color={cText}>
                          Home Delivery
                        </Text>
                        <Icon as={FiTruck} color={fulfillmentMode === "delivery" ? cPrimary : cTextMuted} />
                      </HStack>
                      <Text fontSize="11px" color={cTextMuted}>
                        {pricing.isFreeDelivery
                          ? "FREE delivery unlocked for this order"
                          : `₹${formatINR(pricing.deliveryFee)} delivery fee`}
                      </Text>
                    </Box>

                    <Box
                      as="button"
                      type="button"
                      textAlign="left"
                      p={3.5}
                      borderRadius="14px"
                      border="1.5px solid"
                      borderColor={fulfillmentMode === "pickup" ? cPrimary : cBorder}
                      bg={fulfillmentMode === "pickup" ? cPrimarySoft : cSurfaceElevated}
                      onClick={() => {
                        fulfillmentModeRef.current = "pickup";
                        setFulfillmentMode("pickup");
                        void initOrder(undefined, undefined, "pickup", undefined);
                      }}
                    >
                      <HStack justify="space-between" mb={1}>
                        <Text fontSize="13px" fontWeight="800" color={cText}>
                          Store Pickup
                        </Text>
                        <Badge colorScheme="green" borderRadius="full" fontSize="10px">
                          FREE
                        </Badge>
                      </HStack>
                      <Text fontSize="11px" color={cTextMuted}>
                        Get 6-digit pickup code after placing order
                      </Text>
                    </Box>
                  </SimpleGrid>

                  <Text fontSize="xs" fontWeight="700" color={cTextMuted} mb={2}>
                    Preferred {fulfillmentMode === "pickup" ? "Pickup" : "Delivery"} Slot
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={2.5}>
                    {DELIVERY_SLOTS.map((slot) => {
                      const isSelected = selectedSlotId === slot.id;
                      return (
                        <Box
                          key={slot.id}
                          as="button"
                          type="button"
                          textAlign="left"
                          p={3}
                          borderRadius="12px"
                          border="1.5px solid"
                          borderColor={isSelected ? cPrimary : cBorder}
                          bg={isSelected ? cPrimarySoft : cSurfaceElevated}
                          onClick={() => {
                            selectedSlotIdRef.current = slot.id;
                            setSelectedSlotId(slot.id);
                            void initOrder(undefined, undefined, undefined, slot.id);
                          }}
                        >
                          <Text fontSize="xs" fontWeight="800" color={isSelected ? cPrimary : cText}>
                            {slot.label}
                          </Text>
                          <Text fontSize="11px" color={cTextMuted}>
                            {slot.window}
                          </Text>
                        </Box>
                      );
                    })}
                  </SimpleGrid>
                </Box>

                {/* 2. PAYMENT METHOD SELECTION */}
                <Box
                  bg={cSurface}
                  borderRadius="20px"
                  border="1px solid"
                  borderColor={cBorderSubtle}
                  p={{ base: 4, sm: 5 }}
                  boxShadow="0 2px 10px rgba(0, 0, 0, 0.02)"
                >
                  <Flex align="center" mb={3.5}>
                    <HStack spacing={2.5} align="center">
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg={cPrimarySoft}
                        color={cPrimary}
                        align="center"
                        justify="center"
                      >
                        <Icon as={FaCreditCard} boxSize={3.5} />
                      </Flex>
                      <Box>
                        <Text fontWeight="800" fontSize="16px" color={cText}>
                          Payment Method
                        </Text>
                        <Text fontSize="xs" color={cTextMuted}>
                          Choose how you would like to pay
                        </Text>
                      </Box>
                    </HStack>
                  </Flex>

                  <RadioGroup onChange={setPaymentMethod} value={paymentMethod}>
                    <VStack align="stretch" spacing={3}>
                      {/* COD Option */}
                      <Box
                        p={4}
                        border="1.5px solid"
                        borderRadius="16px"
                        borderColor={paymentMethod === "cod" ? cPrimary : cBorder}
                        bg={paymentMethod === "cod" ? cActiveBg : cSurface}
                        cursor="pointer"
                        transition="all 0.2s ease"
                        onClick={() => setPaymentMethod("cod")}
                        _hover={{ borderColor: cPrimary }}
                      >
                        <Flex justify="space-between" align="start">
                          <HStack spacing={3} align="flex-start">
                            <Radio
                              value="cod"
                              colorScheme="brand"
                              mt={1}
                              isChecked={paymentMethod === "cod"}
                            />
                            <Box>
                              <HStack spacing={2}>
                                <Icon
                                  as={FaMoneyBillWave}
                                  color="#0D9488"
                                  boxSize={4}
                                />
                                <Text
                                  fontWeight="800"
                                  fontSize="14px"
                                  color={cText}
                                >
                                  Cash on Delivery (COD)
                                </Text>
                                <Badge
                                  bg="#DCFCE7"
                                  color="#15803D"
                                  fontSize="10px"
                                  fontWeight="800"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                >
                                  Popular
                                </Badge>
                              </HStack>
                              <Text fontSize="xs" color={cTextMuted} mt={1}>
                                Pay conveniently with cash or UPI at your doorstep upon
                                arrival.
                              </Text>
                            </Box>
                          </HStack>
                        </Flex>
                      </Box>

                      {/* Online Payment Option */}
                      <Box
                        p={4}
                        border="1.5px solid"
                        borderRadius="16px"
                        borderColor={
                          paymentMethod === "online" ? cPrimary : cBorder
                        }
                        bg={paymentMethod === "online" ? cActiveBg : cSurface}
                        cursor="pointer"
                        transition="all 0.2s ease"
                        onClick={() => setPaymentMethod("online")}
                        _hover={{ borderColor: cPrimary }}
                      >
                        <Flex justify="space-between" align="start">
                          <HStack spacing={3} align="flex-start">
                            <Radio
                              value="online"
                              colorScheme="brand"
                              mt={1}
                              isChecked={paymentMethod === "online"}
                            />
                            <Box>
                              <HStack spacing={2} wrap="wrap">
                                <Icon as={FaLock} color={cPrimary} boxSize={3.5} />
                                <Text
                                  fontWeight="800"
                                  fontSize="14px"
                                  color={cText}
                                >
                                  Online Payment (Razorpay)
                                </Text>
                                <Badge
                                  bg={cPrimarySoft}
                                  color={cPrimary}
                                  fontSize="10px"
                                  fontWeight="800"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                >
                                  Instant
                                </Badge>
                              </HStack>
                              <Text fontSize="xs" color={cTextMuted} mt={1}>
                                Pay instantly via UPI (GPay, PhonePe, Paytm),
                                Debit/Credit Cards, or Net Banking.
                              </Text>
                            </Box>
                          </HStack>
                        </Flex>
                      </Box>
                    </VStack>
                  </RadioGroup>
                </Box>

                {/* 3. ORDER ITEMS REVIEW SECTION */}
                <Box
                  bg={cSurface}
                  borderRadius="20px"
                  border="1px solid"
                  borderColor={cBorderSubtle}
                  p={{ base: 4, sm: 5 }}
                  boxShadow="0 2px 10px rgba(0, 0, 0, 0.02)"
                >
                  <Flex justify="space-between" align="center" mb={3.5}>
                    <HStack spacing={2.5} align="center">
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg={cPrimarySoft}
                        color={cPrimary}
                        align="center"
                        justify="center"
                      >
                        <Icon as={FiPackage} boxSize={4} />
                      </Flex>
                      <Box>
                        <Text fontWeight="800" fontSize="16px" color={cText}>
                          Review Items ({displayItems.length})
                        </Text>
                        <Text fontSize="xs" color={cTextMuted}>
                          Items included in this shipment
                        </Text>
                      </Box>
                    </HStack>
                  </Flex>

                  <VStack spacing={3} align="stretch">
                    {displayItems.map((item, idx) => (
                      <Flex
                        key={item.id || idx}
                        p={3}
                        border="1px solid"
                        borderColor={cBorder}
                        borderRadius="14px"
                        bg={cSurfaceElevated}
                        align="center"
                        justify="space-between"
                        gap={3}
                      >
                        <HStack spacing={3} align="center" flex="1" minW={0}>
                          <Image
                            src={item.image}
                            alt={item.name}
                            w={{ base: "52px", sm: "60px" }}
                            h={{ base: "52px", sm: "60px" }}
                            borderRadius="10px"
                            objectFit="cover"
                            bg={cBorder}
                            fallbackSrc={FALLBACK_IMAGE}
                            loading="lazy"
                            decoding="async"
                          />
                          <Box minW={0} flex="1">
                            <Text
                              fontWeight="700"
                              fontSize="14px"
                              color={cText}
                              noOfLines={1}
                              title={item.name}
                            >
                              {item.name}
                            </Text>

                            <HStack spacing={2} mt={1} wrap="wrap">
                              <Badge
                                bg={cPrimarySoft}
                                color={cPrimary}
                                fontSize="11px"
                                fontWeight="700"
                                px={2}
                                py={0.5}
                                borderRadius="md"
                              >
                                Qty: {item.quantity}
                              </Badge>
                              {item.variant && (
                                <Text fontSize="11px" color={cTextMuted}>
                                  {typeof item.variant === "object"
                                    ? Object.entries(item.variant)
                                        .map(([k, v]) => `${k}: ${v}`)
                                        .join(", ")
                                    : String(item.variant)}
                                </Text>
                              )}
                            </HStack>
                          </Box>
                        </HStack>

                        <Box textAlign="right" flexShrink={0}>
                          <Text
                            fontWeight="800"
                            fontSize="15px"
                            color={cPrimary}
                            letterSpacing="-0.01em"
                          >
                            ₹{formatINR(item.total)}
                          </Text>
                          {item.quantity > 1 && (
                            <Text fontSize="11px" color={cTextMuted}>
                              (₹{formatINR(item.unitPrice)} each)
                            </Text>
                          )}
                        </Box>
                      </Flex>
                    ))}
                  </VStack>
                </Box>
              </VStack>
            </GridItem>

            {/* RIGHT COLUMN: Sticky Order Summary & Place Order CTA */}
            <GridItem>
              <Box
                bg={cSurface}
                borderRadius="20px"
                border="1px solid"
                borderColor={cBorderSubtle}
                p={{ base: 4, sm: 6 }}
                boxShadow="0 4px 20px -2px rgba(15, 23, 42, 0.04)"
                position={{ lg: "sticky" }}
                top={{ lg: "96px" }}
              >
                {/* Header */}
                <HStack spacing={2.5} align="center" mb={4}>
                  <Flex
                    w="32px"
                    h="32px"
                    borderRadius="full"
                    bg={cPrimarySoft}
                    color={cPrimary}
                    align="center"
                    justify="center"
                  >
                    <Icon as={IoReceiptOutline} boxSize={4} />
                  </Flex>
                  <Heading fontSize="17px" fontWeight="800" color={cText}>
                    Order Summary
                  </Heading>
                </HStack>

                {/* Apply Coupon / Promo Code Box */}
                <Box
                  mb={4}
                  p={3.5}
                  borderRadius="14px"
                  bg={cSurfaceElevated}
                  border="1px solid"
                  borderColor={cBorder}
                >
                  <HStack spacing={2} mb={2.5}>
                    <Icon as={FiTag} color={cPrimary} boxSize={4} />
                    <Text fontSize="13px" fontWeight="800" color={cText}>
                      Promo / Coupon Code
                    </Text>
                  </HStack>

                  {appliedCoupon ? (
                    <Flex
                      align="center"
                      justify="space-between"
                      bg="green.50"
                      _dark={{ bg: "rgba(34, 197, 94, 0.14)", borderColor: "green.700" }}
                      border="1px solid"
                      borderColor="green.200"
                      borderRadius="xl"
                      px={3}
                      py={2}
                      gap={2}
                    >
                      <HStack spacing={2} minW={0}>
                        <Icon as={FiCheckCircle} color="green.500" boxSize={4} flexShrink={0} />
                        <Box minW={0}>
                          <Text fontSize="xs" fontWeight="800" color="green.700" _dark={{ color: "green.300" }} noOfLines={1}>
                            {appliedCoupon.code} Applied
                          </Text>
                          <Text fontSize="11px" color="green.600" _dark={{ color: "green.200" }} noOfLines={1}>
                            Saving ₹{formatINR(pricing.couponDiscount || appliedCoupon.discountAmount)}
                          </Text>
                        </Box>
                      </HStack>
                      <Button
                        size="xs"
                        variant="ghost"
                        colorScheme="red"
                        onClick={() => void handleRemoveCoupon()}
                        leftIcon={<Icon as={FiX} boxSize={3} />}
                      >
                        Remove
                      </Button>
                    </Flex>
                  ) : (
                    <>
                      <HStack spacing={2}>
                        <Input
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Enter code (e.g. SAVE50)"
                          size="sm"
                          h="38px"
                          borderRadius="xl"
                          bg={cSurface}
                          borderColor={cBorder}
                          fontSize="xs"
                          fontWeight="700"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleApplyCoupon();
                            }
                          }}
                        />
                        <Button
                          size="sm"
                          h="38px"
                          px={4}
                          colorScheme="purple"
                          borderRadius="xl"
                          fontWeight="700"
                          isLoading={couponLoading}
                          isDisabled={!couponInput.trim()}
                          onClick={() => void handleApplyCoupon()}
                          flexShrink={0}
                        >
                          Apply
                        </Button>
                      </HStack>

                      {availableCoupons.length > 0 && (
                        <Box mt={2.5}>
                          <Text fontSize="11px" color={cTextMuted} fontWeight="600" mb={1.5}>
                            Available shop coupons:
                          </Text>
                          <HStack spacing={1.5} flexWrap="wrap" rowGap={1.5}>
                            {availableCoupons.map((c: any) => (
                              <Button
                                key={c._id || c.code}
                                size="xs"
                                variant="outline"
                                colorScheme="purple"
                                borderStyle="dashed"
                                borderRadius="lg"
                                fontSize="11px"
                                fontWeight="800"
                                isDisabled={couponLoading}
                                onClick={() => void handleApplyCoupon(c.code)}
                              >
                                {c.code} •{" "}
                                {c.discountType === "percentage"
                                  ? `${c.discountValue}% OFF${
                                      Number(c.maxDiscountAmount || 0) > 0
                                        ? ` (up to ₹${c.maxDiscountAmount})`
                                        : ""
                                    }`
                                  : `₹${c.discountValue} OFF`}
                                {c.firstOrderOnly ? " • 1st Order" : ""}
                                {Number(c.minOrderAmount || 0) > 0
                                  ? ` (Min ₹${c.minOrderAmount})`
                                  : ""}
                              </Button>
                            ))}
                          </HStack>
                        </Box>
                      )}
                    </>
                  )}
                </Box>

                {/* Wallet Points Redemption */}
                {walletBalance > 0 && walletConfig.walletRedemptionEnabled && (
                  <Flex
                    mb={4}
                    p={3.5}
                    borderRadius="14px"
                    bg={cSurfaceElevated}
                    border="1px solid"
                    borderColor={useWallet ? "purple.400" : cBorder}
                    align="center"
                    justify="space-between"
                    gap={3}
                  >
                    <Box minW={0}>
                      <Text fontSize="13px" fontWeight="800" color={cText}>
                        Use Wallet Balance
                      </Text>
                      <Text fontSize="11px" color={cTextMuted}>
                        Available: <b>₹{formatINR(walletBalance)}</b> (combines with coupons)
                      </Text>
                    </Box>
                    <Switch
                      colorScheme="purple"
                      isChecked={useWallet}
                      onChange={(e) => {
                        const next = e.target.checked;
                        useWalletRef.current = next;
                        setUseWallet(next);
                        if (typeof window !== "undefined") {
                          sessionStorage.setItem(walletStorageKey, String(next));
                        }
                        void initOrder(undefined, next);
                      }}
                    />
                  </Flex>
                )}

                {/* Price Breakdown */}
                <VStack spacing={3} align="stretch" mb={4}>
                  <Flex justify="space-between" align="center">
                    <Text fontSize="14px" color={cTextMuted}>
                      Items Subtotal
                    </Text>
                    <Text fontSize="15px" fontWeight="700" color={cText}>
                      ₹{formatINR(pricing.subtotal)}
                    </Text>
                  </Flex>

                  {pricing.couponDiscount > 0 && (
                    <Flex justify="space-between" align="center">
                      <Text fontSize="14px" color="green.600" _dark={{ color: "green.300" }} fontWeight="600">
                        Coupon Discount {appliedCoupon?.code ? `(${appliedCoupon.code})` : ""}
                      </Text>
                      <Text fontSize="14px" fontWeight="800" color="green.600" _dark={{ color: "green.300" }}>
                        -₹{formatINR(pricing.couponDiscount)}
                      </Text>
                    </Flex>
                  )}

                  {pricing.walletDiscount > 0 && (
                    <Flex justify="space-between" align="center">
                      <Text fontSize="14px" color="purple.600" _dark={{ color: "purple.300" }} fontWeight="600">
                        Wallet Points Redeemed
                      </Text>
                      <Text fontSize="14px" fontWeight="800" color="purple.600" _dark={{ color: "purple.300" }}>
                        -₹{formatINR(pricing.walletDiscount)}
                      </Text>
                    </Flex>
                  )}

                  {(() => {
                    if (
                      !walletConfig.cashbackEnabled ||
                      walletConfig.cashbackRatePercent <= 0 ||
                      walletConfig.maxCashbackPerOrder <= 0
                    ) {
                      return null;
                    }
                    const serverEstimated = initializedOrder?.estimatedCashback;
                    const rate = walletConfig.cashbackRatePercent / 100;
                    const estimatedCashback =
                      typeof serverEstimated === "number"
                        ? serverEstimated
                        : walletConfig.cashbackScope === "all" &&
                          pricing.total >= walletConfig.minOrderForCashback
                        ? Math.min(
                            walletConfig.maxCashbackPerOrder,
                            Math.max(1, Math.round(pricing.total * rate))
                          )
                        : 0;

                    if (estimatedCashback <= 0) return null;
                    return (
                      <Flex
                        align="center"
                        justify="space-between"
                        px={3}
                        py={2}
                        borderRadius="10px"
                        bg="green.50"
                        _dark={{ bg: "rgba(34, 197, 94, 0.12)" }}
                      >
                        <Text fontSize="11px" fontWeight="700" color="green.700" _dark={{ color: "green.300" }}>
                          Loyalty Cashback on Delivery ({walletConfig.cashbackRatePercent}%)
                        </Text>
                        <Text fontSize="11px" fontWeight="800" color="green.700" _dark={{ color: "green.300" }}>
                          +₹{estimatedCashback}
                        </Text>
                      </Flex>
                    );
                  })()}

                  <Flex justify="space-between" align="center">
                    <HStack spacing={1.5} align="center">
                      <Text fontSize="14px" color={cTextMuted}>
                        Delivery Fee
                      </Text>
                      {pricing.isFreeDelivery && (
                        <Icon as={FiTruck} color="#15803D" boxSize={3.5} />
                      )}
                    </HStack>
                    <Text
                      fontSize="14px"
                      fontWeight="800"
                      color={pricing.isFreeDelivery ? "#15803D" : cText}
                    >
                      {pricing.isFreeDelivery
                        ? "FREE"
                        : `₹${formatINR(pricing.deliveryFee)}`}
                    </Text>
                  </Flex>

                  {pricing.tax > 0 && (
                    <Flex justify="space-between" align="center">
                      <Text fontSize="14px" color={cTextMuted}>
                        Estimated Tax
                      </Text>
                      <Text fontSize="14px" fontWeight="700" color={cText}>
                        ₹{formatINR(Math.round(pricing.tax))} (Included)
                      </Text>
                    </Flex>
                  )}
                </VStack>

                {/* Total Box */}
                <Box
                  bg={cPrimarySoft}
                  borderRadius="14px"
                  p="14px 18px"
                  mb={5}
                  border="1px solid"
                  borderColor={cBorder}
                >
                  <Flex justify="space-between" align="center">
                    <Box>
                      <Text fontSize="13px" fontWeight="700" color={cPrimary}>
                        Total Payable
                      </Text>
                      <Text fontSize="11px" color={cTextSubtle}>
                        Inclusive of all taxes
                      </Text>
                    </Box>
                    <Text
                      fontSize="22px"
                      fontWeight="900"
                      color={cPrimary}
                      letterSpacing="-0.02em"
                    >
                      ₹{formatINR(pricing.total)}
                    </Text>
                  </Flex>
                </Box>

                {/* Place Order CTA Button */}
                <Button
                  w="full"
                  h="52px"
                  bg={cPrimary}
                  color="#FFFFFF"
                  fontWeight="800"
                  fontSize="15px"
                  borderRadius="16px"
                  boxShadow="0 4px 14px 0 rgba(6, 95, 104, 0.35)"
                  _hover={{
                    bg: cPrimaryHover,
                    boxShadow: "0 6px 18px 0 rgba(6, 95, 104, 0.45)",
                    transform: "translateY(-1px)",
                  }}
                  _active={{
                    transform: "translateY(0)",
                  }}
                  isLoading={isProcessing || isInitializing}
                  loadingText={isProcessing ? "Processing Order..." : "Updating total..."}
                  onClick={handlePlaceOrder}
                  leftIcon={<Icon as={FaLock} boxSize={3.5} />}
                >
                  {paymentMethod === "cod"
                    ? `Confirm & Place Order (₹${formatINR(pricing.total)})`
                    : `Pay ₹${formatINR(pricing.total)} Securely`}
                </Button>

                <Text
                  fontSize="11px"
                  color={cTextMuted}
                  mt={3}
                  textAlign="center"
                  lineHeight="tall"
                >
                  By placing this order, you agree to our{" "}
                  <ChakraLink
                    as={NextLink}
                    href="/terms"
                    target="_blank"
                    color={cPrimary}
                    textDecoration="underline"
                    _hover={{ opacity: 0.8 }}
                  >
                    Terms of Service
                  </ChakraLink>{" "}
                  &{" "}
                  <ChakraLink
                    as={NextLink}
                    href="/privacy"
                    target="_blank"
                    color={cPrimary}
                    textDecoration="underline"
                    _hover={{ opacity: 0.8 }}
                  >
                    Privacy Policy (DPDP Compliant)
                  </ChakraLink>
                  .
                </Text>

                <Divider my={4} borderColor={cBorder} />

                {/* Trust Badges */}
                <VStack spacing={2.5} align="stretch">
                  <HStack spacing={2.5} color={cTextSubtle} fontSize="12px">
                    <Icon as={FiShield} color={cPrimary} boxSize={4} />
                    <Text fontWeight="600">100% Safe & Secure Checkout</Text>
                  </HStack>
                  <HStack spacing={2.5} color={cTextSubtle} fontSize="12px">
                    <Icon as={FiRotateCcw} color={cPrimary} boxSize={4} />
                    <Text fontWeight="600">7-Day Easy Returns & Replacements</Text>
                  </HStack>
                  <HStack spacing={2.5} color={cTextSubtle} fontSize="12px">
                    <Icon as={FiHeadphones} color={cPrimary} boxSize={4} />
                    <Text fontWeight="600">24/7 Dedicated Customer Support</Text>
                  </HStack>
                </VStack>
              </Box>
            </GridItem>
          </Grid>

          {/* Address Selection Modal */}
          <AddressModal
            isOpen={isAddressModalOpen}
            onClose={onAddressModalClose}
            addresses={addresses}
            selectedAddress={selectedAddress}
            onSelectAddress={handleSelectAddress}
            onAddNewAddress={handleAddNewAddress}
            onUpdateAddress={handleUpdateAddress}
            onDeleteAddress={handleDeleteAddress}
          />
        </Container>

        {/* Mobile Sticky Bottom Checkout Bar (Blinkit / Amazon Style) */}
        <Box
          display={{ base: "block", lg: "none" }}
          position="sticky"
          bottom={0}
          zIndex={30}
          bg={cSurface}
          borderTop="1px solid"
          borderColor={cBorder}
          px={4}
          py={3}
          boxShadow="0 -6px 20px rgba(0, 0, 0, 0.08)"
        >
          <Flex align="center" justify="space-between" gap={3}>
            <Box minW={0}>
              <Text fontSize="11px" color={cTextMuted} fontWeight="600">
                Total Payable
              </Text>
              <HStack spacing={1.5} align="baseline">
                <Text fontSize="lg" fontWeight="900" color={cText}>
                  ₹{formatINR(pricing.total)}
                </Text>
                {pricing.couponDiscount > 0 && (
                  <Badge colorScheme="green" borderRadius="full" fontSize="9px">
                    Saved ₹{formatINR(pricing.couponDiscount)}
                  </Badge>
                )}
              </HStack>
            </Box>
            <Button
              h="46px"
              px={6}
              bg={cPrimary}
              color="white"
              fontWeight="800"
              fontSize="sm"
              borderRadius="2xl"
              flexShrink={0}
              isLoading={isProcessing || isInitializing}
              loadingText={isProcessing ? "Processing..." : "Updating..."}
              onClick={handlePlaceOrder}
              leftIcon={<Icon as={FaLock} boxSize={3} />}
              _hover={{ bg: cPrimaryHover }}
            >
              {paymentMethod === "cod" ? "Place Order" : `Pay ₹${formatINR(pricing.total)}`}
            </Button>
          </Flex>
        </Box>

        {isVerifyingPayment && (
          <Portal>
          <Flex
            position="fixed"
            top={0}
            left={0}
            w="100vw"
            h="100dvh"
            zIndex={9999}
            bg="blackAlpha.700"
            backdropFilter="blur(8px)"
            align="center"
            justify="center"
            px={4}
          >
            <VStack
              spacing={5}
              p={8}
              borderRadius="3xl"
              bg="white"
              _dark={{ bg: "gray.800", borderColor: "whiteAlpha.200" }}
              border="1px solid"
              borderColor="gray.100"
              boxShadow="0 25px 50px -12px rgba(0, 0, 0, 0.35)"
              maxW="340px"
              w="full"
              textAlign="center"
            >
              <Flex
                w={16}
                h={16}
                borderRadius="full"
                bg="purple.50"
                _dark={{ bg: "purple.900" }}
                align="center"
                justify="center"
              >
                <Spinner size="lg" thickness="4px" speed="0.7s" color="purple.500" />
              </Flex>
              <VStack spacing={1.5}>
                <Text fontSize="lg" fontWeight="800" letterSpacing="-0.01em">
                  Confirming Your Order
                </Text>
                <Text fontSize="sm" color="gray.500" _dark={{ color: "gray.400" }} lineHeight="1.5">
                  Verifying your payment securely. Please do not close or refresh this page.
                </Text>
              </VStack>
            </VStack>
          </Flex>
          </Portal>
        )}
      </Box>
    );
  })
);

CheckoutClient.displayName = "CheckoutClient";

export default CheckoutClient;

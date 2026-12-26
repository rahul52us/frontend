import React, { memo, useCallback, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Collapse,
  Divider,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Radio,
  RadioGroup,
  Stack,
  Text,
  Textarea,
  useToast,
  VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import axios from "axios";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { observer } from "mobx-react-lite";
import { FaRupeeSign, FaStar } from "react-icons/fa";
import { FiCamera, FiChevronDown, FiChevronUp, FiClock, FiDownload, FiPackage, FiRepeat, FiRotateCcw, FiShare2, FiX } from "react-icons/fi";
import OrderStatusBadge from "./OrderStatusBadge";
import OrderDetailsPanel from "./OrderDetailsPanel";
import OrderTrackingPanel from "./OrderTrackingPanel";
import {
  INR_FORMATTER,
  ORDER_DATE_FORMATTER,
  ORDER_PROGRESS_STEPS,
  getOrderStageSummary,
} from "./utils/orderTracking";
import {
  BUYER_CANCELLABLE_STATUSES,
  ORDER_STATUS_ALIAS_MAP,
  getPaymentStatusMeta,
} from "../../../../utils/orderStatus";
import { BuyerCancelOrderBox } from "../../../../component/common/BuyerCancelOrderBox";
import stores from "../../../../store/stores";
import { shareContent } from "../../../../utils/shareUtils";

interface OrderItem {
  product?: any;
  item_id?: string;
  fulfillment_id?: string;
  productImage?: string;
  productName?: string;
  quantity: number;
  unitPrice: number;
  variant?: any;
  isFreebie?: boolean;
  rating?: number;
  review?: string;
}

interface OrderCardProps {
  order: any;
  onOrderUpdated?: (updatedOrder: any) => void;
}

const RATING_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: "Poor", color: "red.500" },
  2: { label: "Fair", color: "orange.500" },
  3: { label: "Good", color: "yellow.600" },
  4: { label: "Very Good", color: "teal.500" },
  5: { label: "Excellent!", color: "green.500" },
};

const QUICK_REVIEW_TAGS = [
  "Great quality",
  "Value for money",
  "Fast delivery",
  "Good packaging",
  "Matches description",
];

const OrderCard = ({ order, onOrderUpdated }: OrderCardProps) => {
  const toast = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  const toggleExpanded = useCallback(() => setIsExpanded((prev) => !prev), []);
  const [ratingItem, setRatingItem] = useState<OrderItem | null>(null);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [submittingRating, setSubmittingRating] = useState<boolean>(false);
  const [isReordering, setIsReordering] = useState<boolean>(false);
  const [reorderingProductId, setReorderingProductId] = useState<string | null>(null);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState<boolean>(false);

  const openRatingModal = useCallback((item: OrderItem) => {
    setRatingItem(item);
    setSelectedRating(Number(item.rating || 5));
    setReviewText(String(item.review || ""));
    setReviewImages(Array.isArray((item as any).reviewImages) ? (item as any).reviewImages : []);
  }, []);

  const handleReviewPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, 4 - reviewImages.length));
    files.forEach((file) => {
      if (!file.type.startsWith("image/") || file.size > 1.5 * 1024 * 1024) {
        toast({
          title: "Invalid photo",
          description: "Please upload JPG/PNG/WebP images under 1.5MB.",
          status: "warning",
          duration: 2500,
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setReviewImages((prev) => (prev.length < 4 ? [...prev, reader.result as string] : prev));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleSubmitRating = useCallback(async () => {
    if (!ratingItem || submittingRating) return;
    const productId = String(ratingItem.product?._id || ratingItem.product || "");
    if (!productId || !order?._id) return;
    setSubmittingRating(true);
    try {
      const res = await axios.post("/order/rate-item", {
        orderId: order._id,
        productId,
        rating: selectedRating,
        review: reviewText,
        reviewImages,
      });
      toast({
        title: res.data?.message || "Thank you for your rating!",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
      const updatedItems = (order?.items || []).map((it: any) =>
        String(it.product?._id || it.product) === productId
          ? {
              ...it,
              rating: selectedRating,
              review: reviewText,
              reviewImages,
              ratedAt: new Date().toISOString(),
            }
          : it
      );
      onOrderUpdated?.({ ...order, items: updatedItems });
      setRatingItem(null);
    } catch (err: any) {
      toast({
        title: "Could not submit rating",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setSubmittingRating(false);
    }
  }, [order, onOrderUpdated, ratingItem, reviewImages, reviewText, selectedRating, submittingRating, toast]);

  const canCancel = BUYER_CANCELLABLE_STATUSES.includes(
    String(order?.orderStatus || "").toLowerCase() as any
  );
  const canRequestReturn = String(order?.orderStatus || "").toLowerCase() === "delivered";
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnType, setReturnType] = useState<"return" | "replacement">("return");
  const [returnReason, setReturnReason] = useState("");
  const [proofImages, setProofImages] = useState<string[]>([]);
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, 4 - proofImages.length));
    files.forEach((file) => {
      if (!file.type.startsWith("image/") || file.size > 1.5 * 1024 * 1024) {
        toast({
          title: "Invalid photo",
          description: "Please upload JPG/PNG/WebP images under 1.5MB.",
          status: "warning",
          duration: 2500,
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setProofImages((prev) => (prev.length < 4 ? [...prev, reader.result as string] : prev));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleSubmitReturnRequest = async () => {
    const trimmed = returnReason.trim();
    if (trimmed.length < 3 || submittingReturn) {
      toast({
        title: "Reason required",
        description: "Please describe why you need a return or replacement.",
        status: "warning",
        duration: 2500,
      });
      return;
    }
    setSubmittingReturn(true);
    try {
      const res = await stores.orderStore.requestOrderReturn(order._id, trimmed, returnType, proofImages);
      toast({
        title: `${returnType === "replacement" ? "Replacement" : "Return"} Requested`,
        description: "Seller will review your request and photo proof shortly.",
        status: "success",
        duration: 3000,
      });
      setReturnModalOpen(false);
      setReturnReason("");
      setProofImages([]);
      if (onOrderUpdated) {
        onOrderUpdated(res?.data || { ...order, orderStatus: "return_requested" });
      }
    } catch (err: any) {
      toast({
        title: "Request failed",
        description: err?.message || "Could not submit request.",
        status: "error",
        duration: 3000,
      });
    } finally {
      setSubmittingReturn(false);
    }
  };
  const paymentMeta = getPaymentStatusMeta(order?.paymentStatus);

  const orderItems: OrderItem[] = useMemo(() => order?.items || [], [order?.items]);
  const orderTotal = Number(order?.quote?.price?.value || order?.total || 0) || 0;
  const { itemsSubtotal, totalQuantity } = useMemo(
    () =>
      orderItems.reduce(
        (acc, item) => {
          const fulfillment = Array.isArray(order?.fulfillments)
            ? order.fulfillments.find(
                (f: any) =>
                  (item.fulfillment_id && f.id === item.fulfillment_id) ||
                  (item.item_id && f.item_id === item.item_id)
              )
            : null;
          if (String(fulfillment?.status || "").toLowerCase() === "cancelled") {
            return acc;
          }
          const qty = Number(item?.quantity || 1);
          acc.itemsSubtotal += Number(item?.unitPrice || 0) * qty;
          acc.totalQuantity += qty;
          return acc;
        },
        { itemsSubtotal: 0, totalQuantity: 0 }
      ),
    [orderItems, order?.fulfillments]
  );

  const companyName = order?.company?.name;
  const normalizedOrderStatus = useMemo(() => {
    const raw = String(order?.orderStatus || "").toLowerCase();
    return ORDER_STATUS_ALIAS_MAP[raw] || raw;
  }, [order?.orderStatus]);
  const currentStepIndex = useMemo(
    () => ORDER_PROGRESS_STEPS.findIndex((s) => s.key === normalizedOrderStatus),
    [normalizedOrderStatus]
  );
  const stageSummary = useMemo(
    () => getOrderStageSummary(normalizedOrderStatus, companyName),
    [normalizedOrderStatus, companyName]
  );

  const formattedDate = useMemo(() => {
    if (!order?.createdAt) return "N/A";
    return ORDER_DATE_FORMATTER.format(new Date(order.createdAt));
  }, [order?.createdAt]);

  const buyAgainItems = useMemo(
    () =>
      orderItems.filter(
        (it: any) => !it?.isFreebie && Boolean(it?.product?._id || it?.product)
      ),
    [orderItems]
  );

  const canBuyAgain =
    !order?.isReplacementOrder &&
    buyAgainItems.length > 0 &&
    ["delivered", "cancelled", "returned", "return_rejected", "return_approved", "return_picked_up"].includes(
      normalizedOrderStatus
    );

  const handleBuyAgain = useCallback(async (singleProductId?: string) => {
    if (isReordering || reorderingProductId || !order?._id) return;
    if (singleProductId) {
      setReorderingProductId(singleProductId);
    } else {
      setIsReordering(true);
    }
    try {
      const res = await axios.post(`/order/${order._id}/buy-again`, singleProductId ? { productId: singleProductId } : {});
      const data = res?.data?.data || {};
      const addedCount = Number(data.addedCount || 0);
      const skippedItems: Array<{ name: string; reason: string }> = Array.isArray(data.skippedItems) ? data.skippedItems : [];
      const adjustedItems: Array<{ name: string; added: number; requested: number }> = Array.isArray(data.adjustedItems) ? data.adjustedItems : [];

      if (addedCount > 0) {
        await stores.cartStore.fetchUserCart().catch(() => {});
        const notes: string[] = [];
        if (adjustedItems.length > 0) {
          notes.push(
            adjustedItems.map((a) => `${a.name}: ${a.added}/${a.requested} due to stock`).join(", ")
          );
        }
        if (skippedItems.length > 0) {
          notes.push(
            `Skipped: ${skippedItems.map((s) => `${s.name} (${s.reason})`).join(", ")}`
          );
        }
        toast({
          title:
            skippedItems.length > 0 || adjustedItems.length > 0
              ? `Added ${addedCount} item(s) to your cart`
              : `Added ${addedCount} item(s) to your cart!`,
          description: notes.length > 0 ? notes.join(" • ") : undefined,
          status: skippedItems.length > 0 || adjustedItems.length > 0 ? "warning" : "success",
          duration: 3500,
          isClosable: true,
        });
        stores.cartStore.openCart();
      } else {
        const firstReason = skippedItems[0]
          ? `${skippedItems[0].name}: ${skippedItems[0].reason}`
          : "These items are currently out of stock or unavailable.";
        toast({
          title: "Could not reorder",
          description: firstReason,
          status: "error",
          duration: 3500,
          isClosable: true,
        });
      }
    } catch (err: any) {
      toast({
        title: "Could not reorder",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsReordering(false);
      setReorderingProductId(null);
    }
  }, [isReordering, order?._id, reorderingProductId, toast]);

  const handleShareTracking = useCallback(async () => {
    const trackId = order?.orderId || order?._id;
    if (!trackId) return;
    const firstWithImage = orderItems.find(
      (it: any) =>
        it?.productImage ||
        (Array.isArray(it?.product?.images) && it.product.images[0])
    );
    const rawImg =
      firstWithImage?.productImage ||
      (Array.isArray(firstWithImage?.product?.images) ? firstWithImage.product.images[0] : "");
    const imageUrl = typeof rawImg === "string" ? rawImg : rawImg?.url || undefined;

    await shareContent({
      title: `Track Order #${trackId}`,
      text: `Track my Business Sahayata order #${trackId} live here:`,
      path: `/track?orderId=${encodeURIComponent(String(trackId))}`,
      imageUrl,
      onCopied: () =>
        toast({
          title: "Tracking link copied!",
          description: "Share it on WhatsApp or with anyone — no login needed to view status.",
          status: "success",
          duration: 3000,
          isClosable: true,
        }),
    });
  }, [order?._id, order?.orderId, orderItems, toast]);

  const handleDownloadInvoice = useCallback(async () => {
    if (isDownloadingInvoice || !order?._id) return;
    setIsDownloadingInvoice(true);
    try {
      const res = await axios.get(`/order/${order._id}/invoice`, {
        responseType: "blob",
      });
      const fileName = `Invoice-${String(order.orderId || order._id)}.pdf`;
      const blob = new Blob([res.data], { type: "application/pdf" });

      if (Capacitor.isNativePlatform()) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || "");
            const idx = result.indexOf(",");
            resolve(idx >= 0 ? result.slice(idx + 1) : result);
          };
          reader.onerror = () => reject(new Error("Failed to read PDF"));
          reader.readAsDataURL(blob);
        });
        const written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: fileName,
          files: [written.uri],
          dialogTitle: "Save or Share Invoice",
        });
      } else {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      toast({
        title: "Invoice downloaded",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Could not download invoice",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsDownloadingInvoice(false);
    }
  }, [isDownloadingInvoice, order?._id, order?.orderId, toast]);

  return (
    <Box
      bg="var(--color-surface)"
      borderWidth="1px"
      borderColor="var(--color-border)"
      borderRadius={{ base: "2xl", md: "2xl" }}
      boxShadow="0 2px 10px rgba(15, 23, 42, 0.04)"
      overflow="hidden"
      transition="all 0.2s ease"
      _hover={{
        borderColor: "var(--color-border-strong)",
        boxShadow: "0 8px 24px -6px rgba(15, 23, 42, 0.08)",
      }}
    >
      {/* ─── Card Header (Zepto / Flipkart App Style) ─── */}
      <Box
        px={{ base: 3.5, sm: 5, md: 6 }}
        py={{ base: 3, md: 3.5 }}
        bg="var(--color-surface-soft)"
        borderBottom="1px solid"
        borderColor="var(--color-border)"
      >
        <Flex
          justify="space-between"
          align={{ base: "flex-start", sm: "center" }}
          gap={2.5}
        >
          <VStack align="start" spacing={1} minW={0} flex={1}>
            <HStack spacing={2} flexWrap="wrap" align="center">
              <OrderStatusBadge status={order?.orderStatus || "pending"} />
              {companyName && (
                <Badge
                  fontSize="2xs"
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  bg="var(--color-surface)"
                  color="var(--color-text-primary)"
                  borderWidth="1px"
                  borderColor="var(--color-border)"
                  textTransform="capitalize"
                  fontWeight="700"
                >
                  {companyName}
                </Badge>
              )}
              {order?.isReplacementOrder && (
                <Badge colorScheme="purple" borderRadius="full" px={2} py={0.5} fontSize="2xs" fontWeight="700">
                  Replacement
                </Badge>
              )}
              {order?.deliveryPartner === "seller" && (
                <Badge colorScheme="teal" borderRadius="full" px={2} py={0.5} fontSize="2xs" fontWeight="700">
                  Seller Delivery
                </Badge>
              )}
              {order?.deliveryPartner === "pickup" && (
                <Badge colorScheme="blue" borderRadius="full" px={2} py={0.5} fontSize="2xs" fontWeight="700">
                  Store Pickup
                </Badge>
              )}
            </HStack>

              <Text color="var(--color-text-secondary)" fontSize="11px" noOfLines={1}>
                {formattedDate} • {orderItems.length} {orderItems.length === 1 ? "item" : "items"} • #{String(order?.orderId || "").slice(-8)}
              </Text>
          </VStack>

          <VStack align="end" spacing={0} flexShrink={0}>
            <Text fontSize="10px" color="var(--color-text-secondary)" fontWeight="600" textTransform="uppercase">
              Total
            </Text>
            <HStack spacing={0.5} color="var(--color-primary)">
              <Icon as={FaRupeeSign} boxSize={3} />
              <Text fontSize={{ base: "md", md: "lg" }} fontWeight="900" lineHeight="1.1">
                {INR_FORMATTER.format(orderTotal)}
              </Text>
            </HStack>
          </VStack>
        </Flex>
      </Box>

      {/* ─── Card Body ─── */}
      <Box px={{ base: 3.5, sm: 5, md: 6 }} py={{ base: 2, sm: 3 }}>
        <VStack align="stretch" spacing={0} divider={<Divider borderColor="var(--color-border)" />}>
          {orderItems.map((item, index) => {
            const fulfillment = Array.isArray(order?.fulfillments)
              ? order.fulfillments.find(
                  (f: any) =>
                    (item.fulfillment_id && f.id === item.fulfillment_id) ||
                    (item.item_id && f.item_id === item.item_id)
                )
              : null;
            const itemStatus = String(fulfillment?.status || "processing").toLowerCase();
            const isItemCancelled = itemStatus === "cancelled";
            const isItemCancellable = BUYER_CANCELLABLE_STATUSES.includes(itemStatus as any);
            const cancelTargetId = item.fulfillment_id || item.item_id;
            const canCancelThisItem =
              canCancel &&
              orderItems.length > 1 &&
              !isItemCancelled &&
              isItemCancellable &&
              !item.isFreebie &&
              Number(item.unitPrice || 0) > 0 &&
              Boolean(cancelTargetId);

            const handleShareTracking = useCallback(async () => {
    const trackId = order?.orderId || order?._id;
    if (!trackId) return;
    const firstWithImage = orderItems.find(
      (it: any) =>
        it?.productImage ||
        (Array.isArray(it?.product?.images) && it.product.images[0])
    );
    const rawImg =
      firstWithImage?.productImage ||
      (Array.isArray(firstWithImage?.product?.images) ? firstWithImage.product.images[0] : "");
    const imageUrl = typeof rawImg === "string" ? rawImg : rawImg?.url || undefined;

    await shareContent({
      title: `Track Order #${trackId}`,
      text: `Track my Business Sahayata order #${trackId} live here:`,
      path: `/track?orderId=${encodeURIComponent(String(trackId))}`,
      imageUrl,
      onCopied: () =>
        toast({
          title: "Tracking link copied!",
          description: "Share it on WhatsApp or with anyone — no login needed to view status.",
          status: "success",
          duration: 3000,
          isClosable: true,
        }),
    });
  }, [order?._id, order?.orderId, orderItems, toast]);

  const handleDownloadInvoice = useCallback(async () => {
    if (isDownloadingInvoice || !order?._id) return;
    setIsDownloadingInvoice(true);
    try {
      const res = await axios.get(`/order/${order._id}/invoice`, {
        responseType: "blob",
      });
      const fileName = `Invoice-${String(order.orderId || order._id)}.pdf`;
      const blob = new Blob([res.data], { type: "application/pdf" });

      if (Capacitor.isNativePlatform()) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || "");
            const idx = result.indexOf(",");
            resolve(idx >= 0 ? result.slice(idx + 1) : result);
          };
          reader.onerror = () => reject(new Error("Failed to read PDF"));
          reader.readAsDataURL(blob);
        });
        const written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: fileName,
          files: [written.uri],
          dialogTitle: "Save or Share Invoice",
        });
      } else {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      toast({
        title: "Invoice downloaded",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Could not download invoice",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsDownloadingInvoice(false);
    }
  }, [isDownloadingInvoice, order?._id, order?.orderId, toast]);

  return (
              <Flex
                key={item.fulfillment_id || item.item_id || index}
                direction="row"
                justify="space-between"
                align="center"
                gap={2.5}
                py={{ base: 2, sm: 2.5 }}
                opacity={isItemCancelled ? 0.6 : 1}
              >
                <HStack spacing={2.5} align="center" minW={0} flex={1}>
                  <Box
                    w={{ base: "44px", sm: "56px" }}
                    h={{ base: "44px", sm: "56px" }}
                    borderRadius="lg"
                    overflow="hidden"
                    bg="var(--color-surface-soft)"
                    borderWidth="1px"
                    borderColor="var(--color-border)"
                    flexShrink={0}
                    p={0.5}
                  >
                    <Image
                      src={item.productImage || "/placeholder.png"}
                      alt={item.productName || "Product"}
                      w="100%"
                      h="100%"
                      objectFit="contain"
                      fallbackSrc="https://via.placeholder.com/80"
                      loading="lazy"
                    />
                  </Box>

                  <VStack align="start" spacing={1} minW={0} flex={1}>
                    <HStack spacing={2} align="center" flexWrap="wrap">
                      <Text
                        fontSize={{ base: "xs", sm: "sm" }}
                        fontWeight="700"
                        color="var(--color-text-primary)"
                        noOfLines={1}
                        lineHeight="1.3"
                        textDecoration={isItemCancelled ? "line-through" : undefined}
                      >
                        {item.productName}
                      </Text>
                      {item.isFreebie && (
                        <Badge colorScheme="green" borderRadius="full" fontSize="2xs" px={2}>
                          FREE GIFT
                        </Badge>
                      )}
                      {isItemCancelled && (
                        <Badge colorScheme="red" borderRadius="full" fontSize="2xs" px={2}>
                          Cancelled
                        </Badge>
                      )}
                    </HStack>
                    <Text fontSize="xs" color="var(--color-text-secondary)">
                      Qty {item.quantity}
                      {Number(item.quantity || 1) > 1
                        ? ` × ₹${INR_FORMATTER.format(Number(item.unitPrice || 0))}`
                        : ""}
                    </Text>
                  </VStack>
                </HStack>

                <VStack align={{ base: "flex-end", sm: "flex-end" }} spacing={1.5} flexShrink={0}>
                  <Flex
                    align="center"
                    justify="flex-end"
                    gap={1}
                    color="var(--color-text-primary)"
                    fontWeight="800"
                    fontSize="md"
                  >
                    <Icon as={FaRupeeSign} boxSize={3.5} />
                    <Text>{INR_FORMATTER.format(Number(item.unitPrice || 0) * Number(item.quantity || 1))}</Text>
                  </Flex>
                  {canCancelThisItem &&
                    cancelTargetId &&
                    orderItems.filter((it) => !it?.isFreebie && Number(it?.unitPrice || 0) > 0).length > 1 && (
                    <BuyerCancelOrderBox
                      orderId={order._id}
                      itemId={cancelTargetId}
                      buttonLabel="Cancel Item"
                      onOrderUpdated={onOrderUpdated}
                      size="xs"
                    />
                  )}
                  <HStack spacing={1.5} flexWrap="wrap" justify="flex-end">
                    {(normalizedOrderStatus === "delivered" ||
                      String(fulfillment?.status || "").toLowerCase() === "delivered") &&
                      !isItemCancelled &&
                      !item.isFreebie && (
                        <>
                          {Number(item.rating || 0) >= 1 && (
                            <Badge colorScheme="yellow" borderRadius="full" px={2} py={0.5} fontSize="2xs">
                              ★ {item.rating}
                            </Badge>
                          )}
                          <Button
                            size="xs"
                            variant="outline"
                            colorScheme="purple"
                            leftIcon={<Icon as={FaStar} color="orange.400" />}
                            onClick={() => openRatingModal(item)}
                          >
                            {Number(item.rating || 0) >= 1 ? "Edit Review" : "Rate Product"}
                          </Button>
                        </>
                      )}
                    {canBuyAgain &&
                      buyAgainItems.length > 1 &&
                      !item.isFreebie &&
                      Boolean(item.product?._id || item.product) && (
                      <Button
                        size="xs"
                        variant="subtle"
                        colorScheme="purple"
                        leftIcon={<Icon as={FiRepeat} />}
                        isLoading={reorderingProductId === String(item.product?._id || item.product)}
                        onClick={() => handleBuyAgain(String(item.product?._id || item.product))}
                      >
                        Buy Again
                      </Button>
                    )}
                  </HStack>
                </VStack>
              </Flex>
            );
          })}
        </VStack>

        <Collapse in={isExpanded} animateOpacity unmountOnExit>
          <Box mt={4} pt={4} borderTop="1px dashed" borderColor="var(--color-border)">
            <OrderDetailsPanel
              order={order}
              deliveryAddress={order?.shippingAddress}
              paymentMeta={paymentMeta}
              itemsSubtotal={itemsSubtotal}
              orderTotal={orderTotal}
            />
            <OrderTrackingPanel
              normalizedOrderStatus={normalizedOrderStatus}
              currentStepIndex={currentStepIndex}
              stageSummary={stageSummary}
              statusHistory={order?.statusHistory}
            />
          </Box>
        </Collapse>

        <Divider my={2.5} borderColor="var(--color-border)" />

        <Flex
          direction={{ base: "column", sm: "row" }}
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          gap={2}
        >
          <Button
            size="xs"
            variant="ghost"
            px={1}
            h="28px"
            fontSize="xs"
            fontWeight="700"
            color="var(--color-text-secondary)"
            _hover={{ color: "var(--color-primary)", bg: "transparent" }}
            rightIcon={<Icon as={isExpanded ? FiChevronUp : FiChevronDown} />}
            onClick={toggleExpanded}
            alignSelf="flex-start"
          >
            {isExpanded ? "Hide Details" : "View Order Details"}
          </Button>

          <Flex gap={2} flexWrap="wrap" justify={{ base: "flex-start", sm: "flex-end" }} align="center">
            <Button
              size="xs"
              h="30px"
              px={3}
              variant="outline"
              colorScheme="purple"
              borderRadius="full"
              fontWeight="700"
              leftIcon={<Icon as={FiShare2} />}
              onClick={handleShareTracking}
            >
              Track
            </Button>
            {normalizedOrderStatus !== "initialized" && (
              <Button
                size="xs"
                h="30px"
                px={3}
                variant="outline"
                colorScheme="teal"
                borderRadius="full"
                fontWeight="700"
                leftIcon={<Icon as={FiDownload} />}
                isLoading={isDownloadingInvoice}
                loadingText="Downloading..."
                onClick={handleDownloadInvoice}
              >
                Invoice
              </Button>
            )}
            {canCancel && (
              <BuyerCancelOrderBox orderId={order._id} onOrderUpdated={onOrderUpdated} size="xs" />
            )}
            {canRequestReturn && (
              <Button
                size="xs"
                h="30px"
                px={3}
                variant="outline"
                colorScheme="orange"
                borderRadius="full"
                fontWeight="700"
                leftIcon={<Icon as={FiRotateCcw} />}
                onClick={() => setReturnModalOpen(true)}
              >
                Return / Exchange
              </Button>
            )}
            {canBuyAgain && (
              <Button
                size="xs"
                h="30px"
                px={3}
                colorScheme="purple"
                borderRadius="full"
                fontWeight="700"
                leftIcon={<Icon as={FiRepeat} />}
                isLoading={isReordering}
                loadingText="Adding..."
                onClick={() => handleBuyAgain()}
              >
                {buyAgainItems.length > 1
                  ? `Buy Again (${buyAgainItems.length})`
                  : "Buy Again"}
              </Button>
            )}
          </Flex>
        </Flex>
      </Box>

      {/* Rate & Review Modal */}
      <Modal isOpen={Boolean(ratingItem)} onClose={() => setRatingItem(null)} isCentered size="md">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" overflow="hidden">
          <ModalHeader fontSize="md" fontWeight="800" pb={2}>
            Share Your Review
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <VStack align="stretch" spacing={4}>
              {ratingItem && (
                <HStack
                  spacing={3}
                  p={2.5}
                  borderRadius="xl"
                  bg="var(--color-surface-soft)"
                  borderWidth="1px"
                  borderColor="var(--color-border)"
                >
                  <Image
                    src={ratingItem.productImage || "/placeholder.png"}
                    alt={ratingItem.productName || "Product"}
                    boxSize="44px"
                    borderRadius="lg"
                    objectFit="contain"
                    bg="white"
                  />
                  <Box minW={0} flex={1}>
                    <Text fontSize="sm" fontWeight="700" noOfLines={1}>
                      {ratingItem.productName || "Product"}
                    </Text>
                    <Text fontSize="xs" color="var(--color-text-secondary)">
                      Verified Delivered Purchase
                    </Text>
                  </Box>
                </HStack>
              )}

              <Box textAlign="center" py={1}>
                <HStack spacing={2} justify="center" mb={1.5}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <IconButton
                      key={star}
                      aria-label={`Rate ${star} stars`}
                      icon={<FaStar size={26} />}
                      variant="ghost"
                      color={star <= selectedRating ? "orange.400" : "gray.300"}
                      _hover={{ transform: "scale(1.18)" }}
                      transition="transform 0.15s ease"
                      onClick={() => setSelectedRating(star)}
                    />
                  ))}
                </HStack>
                <Text
                  fontSize="xs"
                  fontWeight="800"
                  color={RATING_LABELS[selectedRating]?.color || "orange.500"}
                >
                  {RATING_LABELS[selectedRating]?.label || "Select a rating"} ({selectedRating}/5)
                </Text>
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)" mb={1.5}>
                  Quick tags (tap to add)
                </Text>
                <Flex gap={1.5} flexWrap="wrap">
                  {QUICK_REVIEW_TAGS.map((tag) => {
                    const active = reviewText.toLowerCase().includes(tag.toLowerCase());
                    const handleShareTracking = useCallback(async () => {
    const trackId = order?.orderId || order?._id;
    if (!trackId) return;
    const firstWithImage = orderItems.find(
      (it: any) =>
        it?.productImage ||
        (Array.isArray(it?.product?.images) && it.product.images[0])
    );
    const rawImg =
      firstWithImage?.productImage ||
      (Array.isArray(firstWithImage?.product?.images) ? firstWithImage.product.images[0] : "");
    const imageUrl = typeof rawImg === "string" ? rawImg : rawImg?.url || undefined;

    await shareContent({
      title: `Track Order #${trackId}`,
      text: `Track my Business Sahayata order #${trackId} live here:`,
      path: `/track?orderId=${encodeURIComponent(String(trackId))}`,
      imageUrl,
      onCopied: () =>
        toast({
          title: "Tracking link copied!",
          description: "Share it on WhatsApp or with anyone — no login needed to view status.",
          status: "success",
          duration: 3000,
          isClosable: true,
        }),
    });
  }, [order?._id, order?.orderId, orderItems, toast]);

  const handleDownloadInvoice = useCallback(async () => {
    if (isDownloadingInvoice || !order?._id) return;
    setIsDownloadingInvoice(true);
    try {
      const res = await axios.get(`/order/${order._id}/invoice`, {
        responseType: "blob",
      });
      const fileName = `Invoice-${String(order.orderId || order._id)}.pdf`;
      const blob = new Blob([res.data], { type: "application/pdf" });

      if (Capacitor.isNativePlatform()) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || "");
            const idx = result.indexOf(",");
            resolve(idx >= 0 ? result.slice(idx + 1) : result);
          };
          reader.onerror = () => reject(new Error("Failed to read PDF"));
          reader.readAsDataURL(blob);
        });
        const written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: fileName,
          files: [written.uri],
          dialogTitle: "Save or Share Invoice",
        });
      } else {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      toast({
        title: "Invoice downloaded",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Could not download invoice",
        description: err?.response?.data?.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsDownloadingInvoice(false);
    }
  }, [isDownloadingInvoice, order?._id, order?.orderId, toast]);

  return (
                      <Button
                        key={tag}
                        size="xs"
                        borderRadius="full"
                        variant={active ? "solid" : "outline"}
                        colorScheme={active ? "purple" : "gray"}
                        onClick={() => {
                          if (active) return;
                          setReviewText((prev) =>
                            prev.trim() ? `${prev.trim()} • ${tag}` : tag
                          );
                        }}
                      >
                        + {tag}
                      </Button>
                    );
                  })}
                </Flex>
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)" mb={1.5}>
                  Your detailed review (optional)
                </Text>
                <Textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="How was the product quality, fit, or delivery?"
                  rows={3}
                  maxLength={1000}
                  borderRadius="xl"
                />
              </Box>

              {/* Product Photo Feedback */}
              <Box>
                <Flex justify="space-between" align="center" mb={1.5}>
                  <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)">
                    Add product photos (optional, max 4)
                  </Text>
                  <Text fontSize="11px" color="var(--color-text-secondary)">
                    {reviewImages.length}/4
                  </Text>
                </Flex>
                <Wrap spacing={2.5} align="center">
                  {reviewImages.map((img, idx) => (
                    <WrapItem key={idx} position="relative">
                      <Image
                        src={img}
                        alt={`Review photo ${idx + 1}`}
                        boxSize="60px"
                        borderRadius="lg"
                        objectFit="cover"
                        borderWidth="1px"
                        borderColor="var(--color-border)"
                      />
                      <IconButton
                        aria-label="Remove review photo"
                        icon={<FiX size={10} />}
                        size="xs"
                        colorScheme="red"
                        borderRadius="full"
                        position="absolute"
                        top="-6px"
                        right="-6px"
                        minW="18px"
                        h="18px"
                        onClick={() =>
                          setReviewImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                      />
                    </WrapItem>
                  ))}
                  {reviewImages.length < 4 && (
                    <WrapItem>
                      <Box
                        as="label"
                        cursor="pointer"
                        w="60px"
                        h="60px"
                        borderRadius="lg"
                        borderWidth="1.5px"
                        borderStyle="dashed"
                        borderColor="var(--color-border)"
                        bg="var(--color-surface-soft)"
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        justifyContent="center"
                        _hover={{ borderColor: "purple.400" }}
                      >
                        <Icon as={FiCamera} boxSize={4} color="var(--color-text-secondary)" />
                        <Text fontSize="9px" fontWeight="700" color="var(--color-text-secondary)" mt={0.5}>
                          Photo
                        </Text>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          onChange={handleReviewPhotoUpload}
                        />
                      </Box>
                    </WrapItem>
                  )}
                </Wrap>
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" size="sm" onClick={() => setRatingItem(null)}>
              Cancel
            </Button>
            <Button
              colorScheme="purple"
              size="sm"
              px={5}
              borderRadius="xl"
              isLoading={submittingRating}
              onClick={handleSubmitRating}
            >
              Submit Review
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Return / Replacement Request Modal */}
      <Modal isOpen={returnModalOpen} onClose={() => setReturnModalOpen(false)} isCentered size="md">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" overflow="hidden">
          <ModalHeader fontSize="md" fontWeight="800" pb={2}>
            Request Return or Replacement
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <VStack align="stretch" spacing={4}>
              <Box>
                <Text fontSize="xs" fontWeight="700" mb={1.5} color="var(--color-text-secondary)">
                  What would you like to do?
                </Text>
                <RadioGroup value={returnType} onChange={(val) => setReturnType(val as "return" | "replacement")}>
                  <Stack direction="row" spacing={5}>
                    <Radio value="return" colorScheme="orange" size="sm">
                      <Text fontSize="xs" fontWeight="700">Return &amp; Refund</Text>
                    </Radio>
                    <Radio value="replacement" colorScheme="purple" size="sm">
                      <Text fontSize="xs" fontWeight="700">Replacement / Exchange</Text>
                    </Radio>
                  </Stack>
                </RadioGroup>
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="700" mb={1.5} color="var(--color-text-secondary)">
                  Reason for {returnType === "replacement" ? "replacement" : "return"} *
                </Text>
                <Textarea
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="e.g. Damaged item received, wrong size/variant, or missing parts..."
                  size="sm"
                  rows={3}
                  borderRadius="xl"
                />
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="700" mb={1.5} color="var(--color-text-secondary)">
                  Photo Proof (Optional, up to 4 images)
                </Text>
                <Wrap spacing={2.5} align="center">
                  {proofImages.map((src, idx) => (
                    <WrapItem key={idx} position="relative">
                      <Image
                        src={src}
                        alt={`Proof ${idx + 1}`}
                        boxSize="64px"
                        objectFit="cover"
                        borderRadius="xl"
                        borderWidth="1px"
                        borderColor="var(--color-border)"
                      />
                      <IconButton
                        aria-label="Remove image"
                        icon={<FiX />}
                        size="xs"
                        colorScheme="red"
                        borderRadius="full"
                        position="absolute"
                        top="-6px"
                        right="-6px"
                        onClick={() => setProofImages((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    </WrapItem>
                  ))}
                  {proofImages.length < 4 && (
                    <WrapItem>
                      <Button
                        as="label"
                        htmlFor={`proof-upload-${order._id}`}
                        size="sm"
                        variant="outline"
                        borderStyle="dashed"
                        borderRadius="xl"
                        h="64px"
                        px={4}
                        leftIcon={<Icon as={FiCamera} />}
                        cursor="pointer"
                        fontSize="xs"
                      >
                        Add Photo
                        <input
                          id={`proof-upload-${order._id}`}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          multiple
                          hidden
                          onChange={handleProofUpload}
                        />
                      </Button>
                    </WrapItem>
                  )}
                </Wrap>
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" size="sm" onClick={() => setReturnModalOpen(false)}>
              Cancel
            </Button>
            <Button
              colorScheme="orange"
              size="sm"
              px={5}
              borderRadius="xl"
              isLoading={submittingReturn}
              onClick={handleSubmitReturnRequest}
            >
              Submit Request
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default memo(observer(OrderCard));

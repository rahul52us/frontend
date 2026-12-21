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
  Text,
  Textarea,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { FaRupeeSign, FaStar } from "react-icons/fa";
import { FiChevronDown, FiChevronUp, FiClock, FiPackage } from "react-icons/fi";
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
  const [submittingRating, setSubmittingRating] = useState<boolean>(false);

  const openRatingModal = useCallback((item: OrderItem) => {
    setRatingItem(item);
    setSelectedRating(Number(item.rating || 5));
    setReviewText(String(item.review || ""));
  }, []);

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
      });
      toast({
        title: res.data?.message || "Thank you for your rating!",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
      const updatedItems = (order?.items || []).map((it: any) =>
        String(it.product?._id || it.product) === productId
          ? { ...it, rating: selectedRating, review: reviewText, ratedAt: new Date().toISOString() }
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
  }, [order, onOrderUpdated, ratingItem, reviewText, selectedRating, submittingRating, toast]);

  const canCancel = BUYER_CANCELLABLE_STATUSES.includes(
    String(order?.orderStatus || "").toLowerCase() as any
  );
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

  return (
    <Box
      bg="var(--color-surface)"
      borderWidth="1px"
      borderColor="var(--color-border)"
      borderRadius={{ base: "xl", md: "2xl" }}
      boxShadow="sm"
      overflow="hidden"
      transition="all 0.2s ease"
      _hover={{
        borderColor: "var(--color-border-strong)",
        boxShadow: "md",
      }}
    >
      {/* ─── Card Header ─── */}
      <Box
        px={{ base: 4, sm: 5, md: 6 }}
        py={{ base: 3.5, md: 4 }}
        bg="var(--color-surface-soft)"
        borderBottom="1px solid"
        borderColor="var(--color-border)"
      >
        <Flex
          direction={{ base: "column", sm: "row" }}
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          gap={2.5}
        >
          <HStack spacing={3} align="center" flexWrap="wrap">
            <Box
              p={2}
              borderRadius="lg"
              bg="var(--color-surface)"
              borderWidth="1px"
              borderColor="var(--color-border)"
              color="var(--color-primary)"
              display={{ base: "none", sm: "flex" }}
            >
              <Icon as={FiPackage} boxSize={4} />
            </Box>
            <VStack align="start" spacing={0.5}>
              <HStack spacing={2}>
                <Text
                  fontSize={{ base: "sm", md: "md" }}
                  fontWeight="800"
                  color="var(--color-text-primary)"
                  letterSpacing="-0.01em"
                >
                  Order #{order?.orderId}
                </Text>
                {companyName && (
                  <Badge
                    fontSize="2xs"
                    borderRadius="full"
                    px={2}
                    py={0.5}
                    bg="var(--color-surface)"
                    color="var(--color-text-secondary)"
                    borderWidth="1px"
                    borderColor="var(--color-border)"
                    textTransform="capitalize"
                    display={{ base: "none", md: "inline-flex" }}
                  >
                    {companyName}
                  </Badge>
                )}
              </HStack>
              <HStack spacing={1.5} color="var(--color-text-secondary)" fontSize="xs">
                <Icon as={FiClock} boxSize={3} />
                <Text>{formattedDate}</Text>
                <Text>•</Text>
                <Text>
                  {orderItems.length} {orderItems.length === 1 ? "item" : "items"} ({totalQuantity} pcs)
                </Text>
              </HStack>
            </VStack>
          </HStack>

          <Flex align="center" justify={{ base: "space-between", sm: "flex-end" }} gap={2}>
            <OrderStatusBadge status={order?.orderStatus || "pending"} />
          </Flex>
        </Flex>
      </Box>

      {/* ─── Card Body ─── */}
      <Box p={{ base: 4, sm: 5, md: 6 }}>
        <VStack align="stretch" spacing={3.5}>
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

            return (
              <Flex
                key={item.fulfillment_id || item.item_id || index}
                direction={{ base: "column", sm: "row" }}
                justify="space-between"
                align={{ base: "stretch", sm: "center" }}
                gap={3.5}
                p={{ base: 3, sm: 3.5 }}
                borderRadius="xl"
                bg="var(--color-surface-soft)"
                borderWidth="1px"
                borderColor="var(--color-border)"
                opacity={isItemCancelled ? 0.65 : 1}
                transition="all 0.15s ease"
              >
                <HStack spacing={3.5} align="center" minW={0} flex={1}>
                  <Box
                    w={{ base: "60px", sm: "70px" }}
                    h={{ base: "60px", sm: "70px" }}
                    borderRadius="lg"
                    overflow="hidden"
                    bg="var(--color-surface)"
                    borderWidth="1px"
                    borderColor="var(--color-border)"
                    flexShrink={0}
                    p={1}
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
                        fontSize="sm"
                        fontWeight="700"
                        color="var(--color-text-primary)"
                        noOfLines={2}
                        lineHeight="1.3"
                        textDecoration={isItemCancelled ? "line-through" : undefined}
                      >
                        {item.productName}
                      </Text>
                      {isItemCancelled && (
                        <Badge colorScheme="red" borderRadius="full" fontSize="2xs" px={2}>
                          Cancelled
                        </Badge>
                      )}
                    </HStack>
                    <HStack spacing={2} fontSize="xs" color="var(--color-text-secondary)">
                      <Badge
                        borderRadius="full"
                        px={2}
                        py={0.2}
                        fontSize="2xs"
                        bg="var(--color-surface)"
                        color="var(--color-primary)"
                        borderWidth="1px"
                        borderColor="var(--color-border)"
                      >
                        Qty: {item.quantity}
                      </Badge>
                      <Text>₹{INR_FORMATTER.format(Number(item.unitPrice || 0))} each</Text>
                    </HStack>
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
                  {canCancelThisItem && cancelTargetId && (
                    <BuyerCancelOrderBox
                      orderId={order._id}
                      itemId={cancelTargetId}
                      buttonLabel="Cancel Item"
                      onOrderUpdated={onOrderUpdated}
                      size="xs"
                    />
                  )}
                  {(normalizedOrderStatus === "delivered" ||
                    String(fulfillment?.status || "").toLowerCase() === "delivered") &&
                    !isItemCancelled &&
                    !item.isFreebie && (
                      <HStack spacing={1.5}>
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
                      </HStack>
                    )}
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

        <Divider my={4} borderColor="var(--color-border)" />

        {canCancel && (
          <Box mb={3}>
            <BuyerCancelOrderBox orderId={order._id} onOrderUpdated={onOrderUpdated} size="xs" />
          </Box>
        )}

        <Flex
          direction={{ base: "column", sm: "row" }}
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          gap={3}
        >
          <Button
            size="xs"
            variant="ghost"
            color="var(--color-text-secondary)"
            _hover={{ color: "var(--color-text-primary)", bg: "var(--color-surface-hover)" }}
            rightIcon={<Icon as={isExpanded ? FiChevronUp : FiChevronDown} />}
            onClick={toggleExpanded}
            alignSelf={{ base: "flex-start", sm: "center" }}
          >
            {isExpanded ? "Hide Details" : "View Order Details"}
          </Button>

          <HStack justify={{ base: "space-between", sm: "flex-end" }} spacing={3}>
            <Text fontSize="sm" color="var(--color-text-secondary)" fontWeight="600">
              Total Amount:
            </Text>
            <HStack
              spacing={1}
              px={3}
              py={1.5}
              borderRadius="lg"
              bg="var(--color-surface-soft)"
              borderWidth="1px"
              borderColor="var(--color-border)"
              color="var(--color-primary)"
            >
              <Icon as={FaRupeeSign} boxSize={3.5} />
              <Text fontSize="lg" fontWeight="900" lineHeight="1">
                {INR_FORMATTER.format(orderTotal)}
              </Text>
            </HStack>
          </HStack>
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
    </Box>
  );
};

export default memo(observer(OrderCard));

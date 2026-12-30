import React, { memo } from "react";
import { Badge, Box, Button, Flex, HStack, Icon, Image, SimpleGrid, Text, Wrap, WrapItem } from "@chakra-ui/react";
import { FiClock, FiKey, FiMapPin, FiRotateCcw, FiShoppingBag, FiTruck } from "react-icons/fi";
import { INR_FORMATTER } from "./utils/orderTracking";

interface OrderDetailsPanelProps {
  order: any;
  deliveryAddress: any;
  paymentMeta: { label: string; colorScheme: string };
  itemsSubtotal: number;
  orderTotal: number;
}

const OrderDetailsPanel = ({
  order,
  deliveryAddress,
  paymentMeta,
  itemsSubtotal,
  orderTotal,
}: OrderDetailsPanelProps) => {
  const addressLine = [
    deliveryAddress?.addressLine1,
    deliveryAddress?.addressLine2,
    deliveryAddress?.address || deliveryAddress?.street,
    deliveryAddress?.city,
    deliveryAddress?.state,
    deliveryAddress?.pinCode || deliveryAddress?.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  const isPickup = order?.fulfillmentMode === "pickup";

  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
      {(deliveryAddress || isPickup) && (
        <Box
          p={3.5}
          borderRadius="xl"
          bg="var(--color-surface-soft)"
          borderWidth="1px"
          borderColor="var(--color-border)"
        >
          <HStack spacing={2} color="var(--color-primary)" mb={1.5}>
            <Icon as={isPickup ? FiShoppingBag : FiMapPin} boxSize={3.5} />
            <Text fontSize="xs" fontWeight="800" textTransform="uppercase" letterSpacing="0.05em">
              {isPickup ? "Store Pickup Details" : "Delivery Address"}
            </Text>
          </HStack>
          {isPickup ? (
            <>
              <Text fontSize="sm" fontWeight="700" color="var(--color-text-primary)">
                Self-Pickup from Store
              </Text>
              {order?.pickupCode && (
                <HStack
                  mt={2}
                  p={2}
                  borderRadius="lg"
                  bg="purple.50"
                  _dark={{ bg: "rgba(124, 58, 237, 0.14)" }}
                  justify="space-between"
                >
                  <HStack spacing={1.5}>
                    <Icon as={FiKey} color="purple.500" boxSize={3.5} />
                    <Text fontSize="xs" fontWeight="700" color="purple.600" _dark={{ color: "purple.200" }}>
                      Pickup Verification Code
                    </Text>
                  </HStack>
                  <Badge colorScheme="purple" fontSize="sm" px={2.5} py={0.5} borderRadius="md" letterSpacing="0.14em">
                    {order.pickupCode}
                  </Badge>
                </HStack>
              )}
            </>
          ) : (
            <>
              <Text fontSize="sm" fontWeight="700" color="var(--color-text-primary)">
                {deliveryAddress.name || deliveryAddress.contactName || "Default Address"}
              </Text>
              <Text fontSize="xs" color="var(--color-text-secondary)" mt={0.5} lineHeight="tall">
                {addressLine}
              </Text>
              {deliveryAddress.phone && (
                <Text fontSize="xs" color="var(--color-text-secondary)" mt={1}>
                  Phone: {deliveryAddress.phone}
                </Text>
              )}
            </>
          )}
          {order?.deliverySlot?.label && (
            <HStack spacing={1.5} mt={2} fontSize="xs" color="var(--color-primary)" fontWeight="600">
              <Icon as={FiClock} boxSize={3.5} />
              <Text>
                Slot: {order.deliverySlot.label} ({order.deliverySlot.window})
                {order.deliverySlot.date ? ` · ${order.deliverySlot.date}` : ""}
              </Text>
            </HStack>
          )}
        </Box>
      )}

      <Box
        p={3.5}
        borderRadius="xl"
        bg="var(--color-surface-soft)"
        borderWidth="1px"
        borderColor="var(--color-border)"
      >
        <HStack spacing={2} color="var(--color-primary)" mb={1.5}>
          <Icon as={FiTruck} boxSize={3.5} />
          <Text fontSize="xs" fontWeight="800" textTransform="uppercase" letterSpacing="0.05em">
            Order Summary
          </Text>
        </HStack>
        <HStack justify="space-between" fontSize="xs" color="var(--color-text-secondary)" mb={1}>
          <Text>Payment Method:</Text>
          <HStack spacing={1.5}>
            <Badge
              textTransform="uppercase"
              fontSize="3xs"
              px={2}
              py={0.5}
              borderRadius="full"
              colorScheme={order?.paymentMethod === "online" ? "green" : "blue"}
            >
              {order?.paymentMethod || "COD"}
            </Badge>
            <Badge fontSize="3xs" px={2} py={0.5} borderRadius="full" colorScheme={paymentMeta.colorScheme}>
              {paymentMeta.label}
            </Badge>
          </HStack>
        </HStack>

        {order?.refundDetails?.codRefund?.amount > 0 && (
          <Text fontSize="xs" fontWeight="600" color="var(--color-text-secondary)" mb={1}>
            {order.refundDetails.codRefund.status === "due"
              ? `₹${INR_FORMATTER.format(order.refundDetails.codRefund.amount)} will be returned to you by the seller.`
              : `The seller has returned ₹${INR_FORMATTER.format(order.refundDetails.codRefund.amount)} to you (${String(order.refundDetails.codRefund.mode || "cash").toUpperCase()}).`}
          </Text>
        )}

        {order?.refundDetails?.refundId && (
          <HStack justify="space-between" fontSize="xs" color="var(--color-text-secondary)" mb={1}>
            <Text>Refund Ref:</Text>
            <Text fontWeight="600">{order.refundDetails.refundId}</Text>
          </HStack>
        )}

        {Array.isArray(order?.refundDetails?.partialRefunds) && order.refundDetails.partialRefunds.length > 0 && (
          <Box mb={1}>
            <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)">
              Partial Refunds:
            </Text>
            {order.refundDetails.partialRefunds.map((pr: any, idx: number) => (
              <HStack key={idx} justify="space-between" fontSize="xs" color="var(--color-text-secondary)">
                <Text>{pr.refundId || "Refund"}</Text>
                <Text>
                  ₹{pr.amount} ({pr.status || "initiated"})
                </Text>
              </HStack>
            ))}
          </Box>
        )}

        {order?.orderStatus === "cancelled" && order?.cancelReason && (
          <HStack justify="space-between" fontSize="xs" color="red.500" mb={1}>
            <Text>Cancel Reason:</Text>
            <Text fontWeight="600">{order.cancelReason}</Text>
          </HStack>
        )}

        <HStack justify="space-between" fontSize="xs" color="var(--color-text-secondary)" mb={1}>
          <Text>Items Subtotal:</Text>
          <Text fontWeight="600">₹{INR_FORMATTER.format(itemsSubtotal)}</Text>
        </HStack>
        {(() => {
          const itemsTax = (Array.isArray(order?.items) ? order.items : []).reduce(
            (s: number, it: any) => {
              const fulfillment = Array.isArray(order?.fulfillments)
                ? order.fulfillments.find(
                    (f: any) =>
                      (it.fulfillment_id && f.id === it.fulfillment_id) ||
                      (it.item_id && f.item_id === it.item_id)
                  )
                : null;
              if (String(fulfillment?.status || "").toLowerCase() === "cancelled") {
                return s;
              }
              return s + Number(it?.tax || 0);
            },
            0
          );
          const deliveryBreakup = (order?.quote?.breakup || []).filter(
            (b: any) => b.title_type === "delivery"
          );
          const deliveryFee = deliveryBreakup.reduce(
            (s: number, b: any) => s + parseFloat(b?.price?.value || "0"),
            0
          );
          const onlinePartialRefunded =
            String(order?.paymentMethod || "").toLowerCase() === "online" &&
            String(order?.orderStatus || "").toLowerCase() !== "cancelled" &&
            Array.isArray(order?.refundDetails?.partialRefunds)
              ? order.refundDetails.partialRefunds.reduce(
                  (sum: number, pr: any) =>
                    String(pr?.status || "").toLowerCase() === "failed"
                      ? sum
                      : sum + (Number(pr?.amount || 0) || 0),
                  0
                )
              : 0;
          return (
            <>
              {itemsTax > 0 && (
                <HStack justify="space-between" fontSize="xs" color="var(--color-text-secondary)" mb={1}>
                  <Text>Tax (GST):</Text>
                  <Text fontWeight="600">₹{INR_FORMATTER.format(itemsTax)}</Text>
                </HStack>
              )}
              <HStack justify="space-between" fontSize="xs" color="var(--color-text-secondary)" mb={1}>
                <Text>Delivery Charge:</Text>
                <Text fontWeight="700" color={deliveryFee > 0 ? "var(--color-text-primary)" : "green.500"}>
                  {deliveryFee > 0 ? `₹${INR_FORMATTER.format(deliveryFee)}` : "FREE"}
                </Text>
              </HStack>
              {onlinePartialRefunded > 0 && (
                <HStack justify="space-between" fontSize="xs" color="teal.500" mb={1}>
                  <Text>Refunded (Cancelled Items):</Text>
                  <Text fontWeight="700">-₹{INR_FORMATTER.format(onlinePartialRefunded)}</Text>
                </HStack>
              )}
            </>
          );
        })()}
        {order?.couponCode && Number(order?.couponDiscount || 0) > 0 && (
          <HStack justify="space-between" fontSize="xs" color="green.500" mb={1}>
            <Text>Coupon ({order.couponCode}):</Text>
            <Text fontWeight="700">-₹{INR_FORMATTER.format(Number(order.couponDiscount))}</Text>
          </HStack>
        )}
        {Number(order?.walletDiscount || 0) > 0 && (
          <HStack justify="space-between" fontSize="xs" color="purple.500" mb={1}>
            <Text>Wallet Points Redeemed:</Text>
            <Text fontWeight="700">-₹{INR_FORMATTER.format(Number(order.walletDiscount))}</Text>
          </HStack>
        )}
        <HStack justify="space-between" fontSize="xs" color="var(--color-text-primary)">
          <Text fontWeight="700">Order Total:</Text>
          <Text fontWeight="700">₹{INR_FORMATTER.format(orderTotal)}</Text>
        </HStack>
        {Number(order?.cashbackEarned || 0) > 0 && (
          <HStack justify="space-between" fontSize="xs" color="green.500" mt={1}>
            <Text>Loyalty Cashback Earned:</Text>
            <Text fontWeight="700">+₹{INR_FORMATTER.format(Number(order.cashbackEarned))}</Text>
          </HStack>
        )}

        {order?.returnRequest?.reason && (
          <Box
            mt={2.5}
            pt={2.5}
            borderTop="1px dashed"
            borderColor="var(--color-border)"
          >
            <HStack justify="space-between" mb={1}>
              <HStack spacing={1.5} color="orange.500">
                <Icon as={FiRotateCcw} boxSize={3.5} />
                <Text fontSize="xs" fontWeight="800" textTransform="uppercase">
                  {order.returnRequest.requestType === "replacement" ? "Replacement" : "Return"} Request
                </Text>
              </HStack>
              <Badge
                colorScheme={
                  order.returnRequest.status === "approved"
                    ? "green"
                    : order.returnRequest.status === "rejected"
                    ? "red"
                    : "orange"
                }
                borderRadius="full"
                fontSize="10px"
              >
                {order.returnRequest.status || "pending"}
              </Badge>
            </HStack>
            <Text fontSize="xs" color="var(--color-text-secondary)">
              {order.returnRequest.reason}
            </Text>
            {order.returnRequest.reviewNote && (
              <Text fontSize="11px" color="var(--color-text-muted)" mt={1}>
                Seller Note: {order.returnRequest.reviewNote}
              </Text>
            )}
            {(order.returnRequest.courierName || order.returnRequest.awbNumber) && (
              <Flex
                mt={2}
                p={2.5}
                borderRadius="lg"
                bg="var(--color-surface)"
                borderWidth="1px"
                borderColor="var(--color-border)"
                justify="space-between"
                align="center"
                flexWrap="wrap"
                gap={2}
              >
                <Box>
                  <Text fontSize="11px" fontWeight="800" color="var(--color-text-primary)">
                    Reverse Pickup: {order.returnRequest.courierName || "Courier Partner"}
                  </Text>
                  {order.returnRequest.awbNumber && (
                    <Text fontSize="11px" color="var(--color-text-secondary)" fontWeight="600">
                      AWB / Tracking #: {order.returnRequest.awbNumber}
                    </Text>
                  )}
                </Box>
                {order.returnRequest.trackingUrl && /^https?:\/\//i.test(order.returnRequest.trackingUrl) && (
                  <Button
                    as="a"
                    href={order.returnRequest.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="xs"
                    colorScheme="purple"
                    variant="outline"
                    borderRadius="full"
                  >
                    Track Pickup
                  </Button>
                )}
              </Flex>
            )}
            {Array.isArray(order.returnRequest.proofImages) && order.returnRequest.proofImages.length > 0 && (
              <Wrap spacing={2} mt={2}>
                {order.returnRequest.proofImages.map((img: string, idx: number) => (
                  <WrapItem key={idx}>
                    <Image
                      src={img}
                      alt={`Proof ${idx + 1}`}
                      boxSize="48px"
                      objectFit="cover"
                      borderRadius="md"
                      borderWidth="1px"
                      borderColor="var(--color-border)"
                    />
                  </WrapItem>
                ))}
              </Wrap>
            )}
          </Box>
        )}
      </Box>
    </SimpleGrid>
  );
};

export default memo(OrderDetailsPanel);

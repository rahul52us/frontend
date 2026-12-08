"use client";

import {
  Box,
  Button,
  HStack,
  Text,
  Textarea,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useState } from "react";

interface BuyerCancelOrderBoxProps {
  orderId: string;
  itemId?: string;
  buttonLabel?: string;
  onOrderUpdated?: (updatedOrder: any) => void;
  size?: "xs" | "sm";
  fullWidthButton?: boolean;
}

export const BuyerCancelOrderBox: React.FC<BuyerCancelOrderBoxProps> = ({
  orderId,
  itemId,
  buttonLabel,
  onOrderUpdated,
  size = "sm",
  fullWidthButton = false,
}) => {
  const toast = useToast();
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const handleConfirmCancel = async () => {
    const trimmed = cancelReason.trim();
    if (trimmed.length < 3) {
      toast({
        title: "Reason required",
        description: "Please enter a brief reason (at least 3 characters).",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      setCancelling(true);
      const endpoint = itemId ? "/order/cancel-item" : "/order/cancel";
      const payload = itemId
        ? { orderId, itemId, reason: trimmed }
        : { orderId, reason: trimmed };
      const res = await axios.post(endpoint, payload);
      if (res.data?.success && res.data?.data) {
        toast({
          title: itemId ? "Item cancelled" : "Order cancelled",
          description:
            res.data.data.paymentStatus === "refund_initiated" ||
            (itemId && res.data.data.refundDetails?.partialRefunds?.length)
              ? itemId
                ? "Item cancelled and partial refund initiated."
                : "Your order is cancelled and refund has been initiated."
              : itemId
              ? "This item has been cancelled."
              : "Your order has been cancelled.",
          status: "success",
          duration: 3500,
          isClosable: true,
        });
        setShowCancelForm(false);
        setCancelReason("");
        onOrderUpdated?.(res.data.data);
      }
    } catch (err: any) {
      toast({
        title: "Unable to cancel order",
        description: err?.response?.data?.message || err?.message || "Something went wrong",
        status: "error",
        duration: 3500,
        isClosable: true,
      });
    } finally {
      setCancelling(false);
    }
  };

  if (!showCancelForm) {
    return (
      <Button
        size={size}
        w={fullWidthButton ? "full" : undefined}
        colorScheme="red"
        variant="outline"
        borderRadius="12px"
        onClick={() => setShowCancelForm(true)}
      >
        {buttonLabel || (itemId ? "Cancel Item" : "Cancel Order")}
      </Button>
    );
  }

  return (
    <Box
      p={3}
      borderRadius="xl"
      bg="var(--color-surface-soft, rgba(0,0,0,0.03))"
      borderWidth="1px"
      borderColor="var(--color-border, rgba(148,163,184,0.3))"
    >
      <VStack align="stretch" spacing={2}>
        <Text fontSize="xs" fontWeight="700">
          Reason for cancellation
        </Text>
        <Textarea
          size="sm"
          rows={2}
          borderRadius="10px"
          placeholder="Enter reason (min 3 characters)"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
        <HStack spacing={2}>
          <Button
            size={size}
            flex={1}
            variant="ghost"
            onClick={() => {
              setShowCancelForm(false);
              setCancelReason("");
            }}
            isDisabled={cancelling}
          >
            Keep Order
          </Button>
          <Button
            size={size}
            flex={1}
            colorScheme="red"
            onClick={handleConfirmCancel}
            isLoading={cancelling}
          >
            Confirm Cancel
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
};

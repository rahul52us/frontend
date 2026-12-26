"use client";

import {
  Button,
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

  return (
    <>
      <Button
        size={size}
        h="30px"
        px={3}
        w={fullWidthButton ? "full" : undefined}
        colorScheme="red"
        variant="outline"
        borderRadius="full"
        fontWeight="700"
        onClick={() => setShowCancelForm(true)}
      >
        {buttonLabel || (itemId ? "Cancel Item" : "Cancel Order")}
      </Button>

      <Modal
        isOpen={showCancelForm}
        onClose={() => {
          if (!cancelling) {
            setShowCancelForm(false);
            setCancelReason("");
          }
        }}
        isCentered
        size="sm"
      >
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" mx={3}>
          <ModalHeader fontSize="md" fontWeight="800" pb={1}>
            {itemId ? "Cancel Item" : "Cancel Order"}
          </ModalHeader>
          <ModalCloseButton isDisabled={cancelling} />
          <ModalBody pb={3}>
            <Text fontSize="xs" color="gray.500" mb={2.5}>
              Please tell us why you want to cancel (min 3 characters):
            </Text>
            <Textarea
              size="sm"
              rows={3}
              borderRadius="xl"
              placeholder="Enter cancellation reason..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </ModalBody>
          <ModalFooter gap={2} pt={1}>
            <Button
              size="sm"
              variant="ghost"
              borderRadius="full"
              onClick={() => {
                setShowCancelForm(false);
                setCancelReason("");
              }}
              isDisabled={cancelling}
            >
              Keep Order
            </Button>
            <Button
              size="sm"
              colorScheme="red"
              borderRadius="full"
              onClick={handleConfirmCancel}
              isLoading={cancelling}
            >
              Confirm Cancel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

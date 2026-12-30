"use client";

import { Box, Button, Flex, HStack, Input, Text, useToast, VStack } from "@chakra-ui/react";
import React, { useCallback, useEffect, useState } from "react";
import buyerStore from "../../../../../store/buyerStore/buyerStore";

interface PendingPaymentRequestsProps {
  profileId: string;
  onAccepted: () => void;
}

const formatAmount = (value: any) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** Payments the customer says they made. They reach the khata only after the shop accepts them. */
export const PendingPaymentRequests: React.FC<PendingPaymentRequestsProps> = ({ profileId, onAccepted }) => {
  const toast = useToast();
  const [requests, setRequests] = useState<any[]>([]);
  const [busyId, setBusyId] = useState("");
  const [rejectingId, setRejectingId] = useState("");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      setRequests(await buyerStore.listPaymentRequests(profileId));
    } catch {
      setRequests([]);
    }
  }, [profileId]);

  useEffect(() => {
    setRejectingId("");
    void load();
  }, [load]);

  const decide = async (requestId: string, decision: "accept" | "reject") => {
    setBusyId(requestId);
    try {
      const res = await buyerStore.decidePaymentRequest(
        profileId,
        requestId,
        decision,
        decision === "reject" ? reason.trim() || undefined : undefined,
      );
      toast({ title: res?.message, status: "success", duration: 2500 });
      if (decision === "accept") onAccepted();
    } catch (err: any) {
      toast({ title: "Could not update payment", description: err?.message, status: "error", duration: 3500 });
    } finally {
      setBusyId("");
      setRejectingId("");
      setReason("");
      void load();
    }
  };

  if (!requests.length) return null;

  return (
    <VStack align="stretch" spacing={2} mb={3}>
      {requests.map((request) => (
        <Box
          key={request._id}
          p={3}
          borderRadius="14px"
          border="1px solid"
          borderColor="orange.300"
          bg="var(--color-surface)"
        >
          <Flex justify="space-between" align="center" gap={3} flexWrap="wrap">
            <Box minW={0}>
              <Text fontSize="sm" fontWeight="800">
                Customer says they paid {formatAmount(request.amount)}
              </Text>
              <Text fontSize="xs" opacity={0.75}>
                {[
                  String(request.paymentMode || "").toUpperCase(),
                  request.paymentDetails?.transactionRef,
                  new Date(request.entryDate || request.createdAt).toLocaleDateString("en-IN"),
                  request.notes,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </Box>
            <HStack spacing={2}>
              <Button
                size="sm"
                colorScheme="green"
                isLoading={busyId === request._id && rejectingId !== request._id}
                onClick={() => decide(request._id, "accept")}
              >
                Received
              </Button>
              <Button size="sm" variant="outline" colorScheme="red" onClick={() => setRejectingId(request._id)}>
                Not received
              </Button>
            </HStack>
          </Flex>
          {rejectingId === request._id && (
            <Flex gap={2} mt={2}>
              <Input
                size="sm"
                placeholder="Reason for the customer (optional)"
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <Button
                size="sm"
                colorScheme="red"
                flexShrink={0}
                isLoading={busyId === request._id}
                onClick={() => decide(request._id, "reject")}
              >
                Reject payment
              </Button>
            </Flex>
          )}
        </Box>
      ))}
    </VStack>
  );
};

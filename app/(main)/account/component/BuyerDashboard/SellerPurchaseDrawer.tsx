"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Drawer,
  DrawerCloseButton,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  Skeleton,
  Text,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useState } from "react";
import { FiAlertCircle, FiMapPin, FiPackage, FiPhone, FiPlus } from "react-icons/fi";
import { SellerConnection, SellerPurchaseDetails } from "./types";
import { formatCurrency, formatDate } from "./utils";

interface SellerPurchaseDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedConnection: SellerConnection | null;
  purchaseDetails: SellerPurchaseDetails | null;
  loading: boolean;
  error: string;
  onPaymentSuccess?: () => void;
}

const PAYMENT_MODES = ["upi", "cash", "bank", "cheque", "other"] as const;

export const SellerPurchaseDrawer: React.FC<SellerPurchaseDrawerProps> = ({
  isOpen,
  onClose,
  selectedConnection,
  purchaseDetails,
  loading,
  error,
  onPaymentSuccess,
}) => {
  const toast = useToast();
  const activePurchaseShop = purchaseDetails?.sellerShop || selectedConnection?.sellerShop || null;
  const activeProfileId = purchaseDetails?.profileId || selectedConnection?.profileId || "";

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<(typeof PAYMENT_MODES)[number]>("upi");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const handleRecordPayment = async () => {
    const parsedAmount = Number(paymentAmount);
    if (!activeProfileId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast({
        title: "Enter a valid payment amount",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
      return;
    }

    setSubmittingPayment(true);
    try {
      const res = await axios.post(`/buyer/my-sellers/${activeProfileId}/payment`, {
        amount: parsedAmount,
        paymentMode,
        notes: paymentNotes.trim() || undefined,
      });
      toast({
        title: "Payment sent to the seller",
        description: res.data?.message,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      setPaymentAmount("");
      setPaymentNotes("");
      setShowPaymentForm(false);
      onPaymentSuccess?.();
    } catch (err: any) {
      toast({
        title: "Failed to record payment",
        description: err?.response?.data?.message || err?.message || "Please try again",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setSubmittingPayment(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      placement="right"
      onClose={onClose}
      size={{ base: "full", md: "lg", xl: "xl" }}
    >
      <DrawerOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
      <DrawerContent
        bg="var(--color-bg)"
        maxH="100vh"
        boxShadow="-8px 0 30px rgba(0, 0, 0, 0.3)"
        overflow="hidden"
        borderLeftWidth="1px"
        borderLeftColor="var(--color-border)"
      >
        <DrawerCloseButton
          top={4}
          right={4}
          color="white"
          bg="whiteAlpha.200"
          borderRadius="full"
          zIndex={20}
          _hover={{ bg: "whiteAlpha.300" }}
          _active={{ bg: "whiteAlpha.400" }}
        />

        <Box h="100%" display="flex" flexDirection="column">
          {/* Header */}
          <Box
            position="relative"
            overflow="hidden"
            bgGradient="linear(to-br, var(--color-primary), var(--color-secondary))"
            color="white"
            px={{ base: 4, md: 6 }}
            pt={{ base: 3, md: 5 }}
            pb={{ base: 5, md: 6 }}
            flexShrink={0}
          >
            <Flex position="relative" align="start" gap={3} pr={12}>
              <Avatar
                size="md"
                name={activePurchaseShop?.name || "Shop"}
                src={activePurchaseShop?.logo || undefined}
                bg="whiteAlpha.250"
                color="white"
                border="1px solid rgba(255,255,255,0.22)"
              />
              <Box minW={0}>
                <HStack spacing={2} flexWrap="wrap" mb={2}>
                  <Badge
                    borderRadius="full"
                    px={2.5}
                    py={1}
                    bg="whiteAlpha.220"
                    color="white"
                    textTransform="uppercase"
                    fontSize="9px"
                    fontWeight="900"
                    letterSpacing="0.05em"
                  >
                    Purchase History
                  </Badge>
                  {purchaseDetails?.summary?.totalRecords ? (
                    <Badge
                      borderRadius="full"
                      px={2.5}
                      py={1}
                      bg="whiteAlpha.220"
                      color="white"
                      textTransform="uppercase"
                      fontSize="9px"
                      fontWeight="900"
                      letterSpacing="0.05em"
                    >
                      {purchaseDetails.summary.totalRecords} Records
                    </Badge>
                  ) : null}
                </HStack>
                <Heading size="md" lineHeight="short" fontWeight="900">
                  {activePurchaseShop?.name || selectedConnection?.displayName || "Shop Details"}
                </Heading>
                <HStack spacing={4} mt={1} color="whiteAlpha.800" fontSize="xs" flexWrap="wrap">
                  {(activePurchaseShop?.city || activePurchaseShop?.state) && (
                    <HStack spacing={1}>
                      <Icon as={FiMapPin} boxSize={3} />
                      <Text>{[activePurchaseShop?.city, activePurchaseShop?.state].filter(Boolean).join(", ")}</Text>
                    </HStack>
                  )}
                  {activePurchaseShop?.phone && (
                    <HStack spacing={1}>
                      <Icon as={FiPhone} boxSize={3} />
                      <Text>{activePurchaseShop.phone}</Text>
                    </HStack>
                  )}
                </HStack>
              </Box>
            </Flex>
          </Box>

          {/* Drawer Body */}
          <Box p={{ base: 4, md: 6 }} flex="1" overflowY="auto">
            {activeProfileId && selectedConnection?.partyType !== "supplier" && (
              <Box mb={4}>
                <Flex justify="space-between" align="center" gap={2}>
                  <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)">
                    {selectedConnection?.outstandingBalance
                      ? `Outstanding Due: ${formatCurrency(selectedConnection.outstandingBalance)}`
                      : "Khata Ledger"}
                  </Text>
                  <Button
                    size="xs"
                    leftIcon={<Icon as={FiPlus} />}
                    borderRadius="full"
                    px={3}
                    bg="var(--color-primary, #065F68)"
                    color="white"
                    _hover={{ opacity: 0.9 }}
                    onClick={() => setShowPaymentForm((prev) => !prev)}
                  >
                    {showPaymentForm ? "Close" : "Record Payment"}
                  </Button>
                </Flex>

                {showPaymentForm && (
                  <Box
                    mt={3}
                    p={3.5}
                    borderRadius="xl"
                    borderWidth="1px"
                    borderColor="var(--color-border)"
                    bg="var(--color-surface)"
                  >
                    <VStack align="stretch" spacing={2.5}>
                      <Input
                        size="sm"
                        type="number"
                        min="1"
                        step="0.01"
                        placeholder="Amount (₹)"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                      />
                      <HStack spacing={1.5} wrap="wrap">
                        {PAYMENT_MODES.map((mode) => (
                          <Button
                            key={mode}
                            size="xs"
                            borderRadius="full"
                            textTransform="uppercase"
                            variant={paymentMode === mode ? "solid" : "outline"}
                            bg={paymentMode === mode ? "var(--color-primary, #065F68)" : undefined}
                            color={paymentMode === mode ? "white" : undefined}
                            onClick={() => setPaymentMode(mode)}
                          >
                            {mode}
                          </Button>
                        ))}
                      </HStack>
                      <Input
                        size="sm"
                        placeholder="Notes (optional, e.g. UPI ref)"
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                      />
                      <Button
                        size="sm"
                        bg="var(--color-primary, #065F68)"
                        color="white"
                        _hover={{ opacity: 0.9 }}
                        isLoading={submittingPayment}
                        onClick={handleRecordPayment}
                      >
                        Save Payment
                      </Button>
                    </VStack>
                  </Box>
                )}
              </Box>
            )}
            {(purchaseDetails?.paymentRequests || []).slice(0, 5).map((request) => (
              <Box
                key={request._id}
                mb={3}
                p={3}
                borderRadius="xl"
                borderWidth="1px"
                borderColor={request.status === "pending" ? "orange.300" : "red.300"}
                bg="var(--color-surface)"
              >
                <Text fontSize="xs" fontWeight="700" color="var(--color-text-primary)">
                  {request.status === "pending"
                    ? `${formatCurrency(request.amount)} is waiting for the seller's confirmation`
                    : `Seller did not confirm your payment of ${formatCurrency(request.amount)}`}
                </Text>
                {request.rejectReason && (
                  <Text fontSize="xs" color="var(--color-text-secondary)">{request.rejectReason}</Text>
                )}
              </Box>
            ))}
            {loading ? (
              <VStack align="stretch" spacing={3}>
                <Skeleton h="96px" borderRadius="xl" />
                <Skeleton h="96px" borderRadius="xl" />
                <Skeleton h="76px" borderRadius="xl" />
              </VStack>
            ) : error ? (
              <Flex minH="240px" align="center" justify="center" direction="column" gap={3}>
                <Icon as={FiAlertCircle} color="red.400" boxSize={8} />
                <Text fontSize="sm" color="red.500">{error}</Text>
              </Flex>
            ) : !purchaseDetails?.records?.length && !purchaseDetails?.ledgerEntries?.length ? (
              <Flex minH="240px" align="center" justify="center" direction="column" gap={2}>
                <Icon as={FiPackage} boxSize={10} color="var(--color-text-secondary)" />
                <Text fontWeight="700" color="var(--color-text-primary)">No purchases recorded yet</Text>
                <Text fontSize="xs" color="var(--color-text-secondary)">
                  Items purchased from this seller will appear here.
                </Text>
              </Flex>
            ) : (
              <VStack align="stretch" spacing={5}>
                {purchaseDetails?.records?.length ? (
                  <VStack align="stretch" spacing={3}>
                    <Text fontSize="xs" fontWeight="800" textTransform="uppercase" letterSpacing="0.06em" color="var(--color-text-secondary)">
                      Purchases ({purchaseDetails.records.length})
                    </Text>
                    {purchaseDetails.records.map((record) => (
                      <Box
                        key={record._id}
                        p={4}
                        bg="var(--color-surface)"
                        borderRadius="xl"
                        borderWidth="1px"
                        borderColor="var(--color-border)"
                      >
                        <Flex justify="space-between" align="center" gap={2} mb={2} wrap="wrap">
                          <HStack spacing={2} wrap="wrap">
                            <Text fontSize="xs" fontWeight="700" color="var(--color-text-secondary)">
                              Date: {formatDate(record.saleDate)}
                            </Text>
                            <Badge fontFamily="mono" fontSize="10px" textTransform="none" borderRadius="md" px={1.5}>
                              {record.entryId || `#${record._id.slice(-8)}`}
                            </Badge>
                          </HStack>
                          <Text fontSize="sm" fontWeight="900" color="var(--color-primary)">
                            {formatCurrency(record.grandTotal)}
                          </Text>
                        </Flex>
                        <VStack align="stretch" spacing={2}>
                          {record.items.map((item, idx) => (
                            <Flex key={idx} justify="space-between" align="center" fontSize="xs">
                              <Text color="var(--color-text-primary)" fontWeight="600">{item.itemName} (x{item.quantity})</Text>
                              <Text color="var(--color-text-secondary)">{formatCurrency(item.lineTotal)}</Text>
                            </Flex>
                          ))}
                        </VStack>
                        {record.notes?.trim() && (
                          <Text mt={2} fontSize="xs" color="var(--color-text-secondary)">
                            {record.notes.trim()}
                          </Text>
                        )}
                      </Box>
                    ))}
                  </VStack>
                ) : null}

                {purchaseDetails?.ledgerEntries?.length ? (
                  <VStack align="stretch" spacing={3}>
                    <Text fontSize="xs" fontWeight="800" textTransform="uppercase" letterSpacing="0.06em" color="var(--color-text-secondary)">
                      Payments & Ledger Activity ({purchaseDetails.ledgerEntries.length})
                    </Text>
                    {purchaseDetails.ledgerEntries.map((entry) => {
                      const isPayment = entry.entryType === "payment";
                      const isDebit = entry.direction === "debit";
                      return (
                        <Box
                          key={entry._id}
                          p={3.5}
                          bg="var(--color-surface)"
                          borderRadius="xl"
                          borderWidth="1px"
                          borderColor="var(--color-border)"
                        >
                          <Flex justify="space-between" align="start" gap={2}>
                            <Box minW={0} flex={1}>
                              <HStack spacing={1.5} wrap="wrap">
                                <Badge colorScheme={isPayment ? "green" : isDebit ? "orange" : "blue"} fontSize="10px" borderRadius="md">
                                  {isPayment ? "Payment" : entry.entryType === "sale" ? "Sale" : "Adjustment"}
                                </Badge>
                                {entry.paymentMode && (
                                  <Badge fontSize="10px" textTransform="uppercase" borderRadius="md">
                                    {entry.paymentMode}
                                  </Badge>
                                )}
                                {(entry.paymentId || entry.entryId) && (
                                  <Badge colorScheme="teal" fontFamily="mono" fontSize="10px" textTransform="none" borderRadius="md">
                                    {entry.paymentId || entry.entryId}
                                  </Badge>
                                )}
                              </HStack>
                              <Text mt={1} fontSize="11px" color="var(--color-text-secondary)">
                                {formatDate(entry.entryDate)}
                              </Text>
                            </Box>
                            <Box textAlign="right" flexShrink={0}>
                              <Text fontSize="sm" fontWeight="800" color={isDebit ? "red.400" : "green.400"}>
                                {isDebit ? "+" : "-"}
                                {formatCurrency(entry.amount)}
                              </Text>
                              <Text fontSize="10px" color="var(--color-text-secondary)">
                                Bal: {formatCurrency(entry.balanceAfter)}
                              </Text>
                            </Box>
                          </Flex>
                          {entry.notes?.trim() && (
                            <Text mt={1.5} fontSize="xs" color="var(--color-text-primary)">
                              {entry.notes.trim()}
                            </Text>
                          )}
                          {(entry.paidByName || entry.createdByName) && (
                            <HStack mt={1.5} spacing={2} wrap="wrap" fontSize="11px" color="var(--color-text-secondary)">
                              {entry.paidByName && (
                                <Text>
                                  Paid by:{" "}
                                  <Text as="span" fontWeight="700" color="var(--color-text-primary)">
                                    {entry.paidByName}
                                  </Text>
                                </Text>
                              )}
                              {entry.createdByName && (
                                <Text>
                                  {entry.paidByName ? "· Recorded by:" : "Created by:"}{" "}
                                  <Text as="span" fontWeight="700" color="var(--color-text-primary)">
                                    {entry.createdByName}
                                  </Text>
                                </Text>
                              )}
                            </HStack>
                          )}
                        </Box>
                      );
                    })}
                  </VStack>
                ) : null}
              </VStack>
            )}
          </Box>
        </Box>
      </DrawerContent>
    </Drawer>
  );
};


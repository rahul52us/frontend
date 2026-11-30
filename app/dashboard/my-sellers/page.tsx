"use client";

import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Skeleton,
  SkeletonCircle,
  Text,
  useBreakpointValue,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiRefreshCw, FiUsers } from "react-icons/fi";
import { ConnectedSellersList } from "../../(main)/account/component/BuyerDashboard/ConnectedSellersList";
import { ConnectionSummary, SellerConnection } from "../../(main)/account/component/BuyerDashboard/types";
import { formatCurrency } from "../../(main)/account/component/BuyerDashboard/utils";
import {
  MerchantBadge,
  MerchantPageHeader,
  MerchantPageShell,
} from "../components/common/merchantDashboardUI";
import { CustomerDetailView } from "../components/Dashboard/tabs/customers/CustomerDetailView";
import { PaymentModal } from "../components/Dashboard/tabs/customers/PaymentModal";
import { SaleDetailsModal } from "../components/Dashboard/tabs/customers/SaleDetailsModal";
import {
  BuyerLedgerEntry,
  BuyerProfile,
  BuyerSaleRecord,
  BuyerSaleRecordDetails,
  getDefaultLedgerFormValues,
  LedgerFormValues,
  LedgerSummary,
} from "../components/Dashboard/tabs/customers/types";
import {
  getLinkedSaleRecordIdFromEntry,
  getLinkedSaleRemainingDue,
  getLocalTodayDateInput,
  toSafeLocalInputIso,
} from "../components/Dashboard/tabs/customers/utils";

export default function BuyerDashboardSellersPage() {
  const toast = useToast();
  const useCompactView = useBreakpointValue({ base: true, md: false }) ?? false;

  const [connections, setConnections] = useState<SellerConnection[]>([]);
  const [summary, setSummary] = useState<ConnectionSummary>({ totalSellers: 0, totalOutstanding: 0, totalPayable: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedConnection, setSelectedConnection] = useState<SellerConnection | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<BuyerLedgerEntry[]>([]);
  const [ledgerSummary, setLedgerSummary] = useState<LedgerSummary>({
    totalDebit: 0,
    totalCredit: 0,
    outstandingBalance: 0,
    creditLimit: 0,
    isBlocked: false,
  });
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerTotal, setLedgerTotal] = useState(0);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);

  // Payment modal state
  const { isOpen: isPaymentOpen, onOpen: onPaymentOpen, onClose: onPaymentClose } = useDisclosure();
  const [paymentContextEntry, setPaymentContextEntry] = useState<BuyerLedgerEntry | null>(null);
  const [paymentContextLoading, setPaymentContextLoading] = useState(false);
  const [ledgerFormValues, setLedgerFormValues] = useState<LedgerFormValues>(getDefaultLedgerFormValues);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  // Sale details modal state
  const { isOpen: isSaleDetailsOpen, onOpen: onSaleDetailsOpen, onClose: onSaleDetailsClose } = useDisclosure();
  const [selectedSaleRecord, setSelectedSaleRecord] = useState<BuyerSaleRecord | null>(null);
  const [saleRecordDetails, setSaleRecordDetails] = useState<BuyerSaleRecordDetails | null>(null);
  const [saleDetailsLoading, setSaleDetailsLoading] = useState(false);

  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const textPrimary = useColorModeValue("gray.800", "white");

  const fetchConnections = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get("/buyer/my-sellers");
      if (res.data?.success) {
        const data = res.data.data;
        setConnections(data?.connections || []);
        setSummary(data?.summary || { totalSellers: 0, totalOutstanding: 0, totalPayable: 0 });
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Failed to load seller connections");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  const fetchSellerLedger = async (profileId: string, targetPage = 1) => {
    try {
      setLedgerLoading(true);
      const res = await axios.post(`/buyer/my-sellers/${profileId}/ledger/list`, {
        page: targetPage,
        limit: 20,
      });
      const data = res.data?.data;
      setLedgerEntries(data?.entries || []);
      setLedgerTotal(Number(data?.total || 0));
      setLedgerPage(Number(data?.page || targetPage));
      setLedgerTotalPages(Math.max(1, Number(data?.totalPages || 1)));
      if (data?.summary) {
        setLedgerSummary(data.summary);
      }
    } catch (err: any) {
      toast({
        title: "Failed to load seller khata",
        description: err?.response?.data?.message || err?.message || "Please try again",
        status: "error",
        duration: 2500,
        isClosable: true,
      });
    } finally {
      setLedgerLoading(false);
    }
  };

  const openSellerLedgerView = (connection: SellerConnection) => {
    setSelectedConnection(connection);
    setLedgerEntries([]);
    setLedgerPage(1);
    setLedgerSummary({
      totalDebit: 0,
      totalCredit: 0,
      outstandingBalance: Number(connection.outstandingBalance || 0),
      creditLimit: 0,
      isBlocked: Boolean(connection.isBlocked),
    });
    fetchSellerLedger(connection.profileId, 1);
  };

  const closeSellerLedgerView = () => {
    setSelectedConnection(null);
    setLedgerEntries([]);
  };

  const selectedSellerAsBuyerProfile = useMemo<BuyerProfile | null>(() => {
    if (!selectedConnection) return null;
    const shop = selectedConnection.sellerShop;
    const locationTags = [shop?.city, shop?.state].filter(Boolean) as string[];
    return {
      _id: selectedConnection.profileId,
      name: shop?.name || selectedConnection.displayName || "Seller",
      displayName: shop?.name || selectedConnection.displayName || "Seller",
      phone: shop?.phone || "—",
      partyType: selectedConnection.partyType || "customer",
      outstandingBalance: Number(
        ledgerSummary.outstandingBalance ?? selectedConnection.outstandingBalance ?? 0
      ),
      isBlocked: Boolean(selectedConnection.isBlocked),
      tags: locationTags,
    };
  }, [selectedConnection, ledgerSummary.outstandingBalance]);

  const openSaleDetailsFromEntry = async (entry: BuyerLedgerEntry) => {
    if (!selectedConnection) return;
    const saleId = getLinkedSaleRecordIdFromEntry(entry);
    if (!saleId) return;

    setSelectedSaleRecord({
      _id: saleId,
      entryId: entry.entryId,
      saleDate: entry.entryDate || entry.createdAt,
      grandTotal: Number(entry.amount || 0),
      notes: entry.notes,
      status: "posted",
      ledgerEntryId: entry._id,
    });
    setSaleRecordDetails(null);
    setSaleDetailsLoading(true);
    onSaleDetailsOpen();

    try {
      const res = await axios.get(`/buyer/my-sellers/${selectedConnection.profileId}/sales/${saleId}`);
      setSaleRecordDetails(res.data?.data || null);
    } catch (err: any) {
      toast({
        title: "Failed to load sale details",
        description: err?.response?.data?.message || err?.message || "Please try again",
        status: "error",
        duration: 2500,
        isClosable: true,
      });
    } finally {
      setSaleDetailsLoading(false);
    }
  };

  const openGeneralPaymentModal = () => {
    setPaymentContextEntry(null);
    setPaymentContextLoading(false);
    setLedgerFormValues({
      ...getDefaultLedgerFormValues(),
      entryType: "payment",
      direction: "credit",
      paymentMode: "upi",
      entryDate: getLocalTodayDateInput(),
    });
    onPaymentOpen();
  };

  const openPayEntryModal = async (entry: BuyerLedgerEntry) => {
    if (!selectedConnection) return;
    const linkedSaleRecordId = getLinkedSaleRecordIdFromEntry(entry);
    const initialRemaining = getLinkedSaleRemainingDue(entry);
    const fallbackAmount = Number(entry.amount || 0);

    setPaymentContextEntry(entry);
    setLedgerFormValues({
      ...getDefaultLedgerFormValues(),
      entryType: "payment",
      amount: String(initialRemaining !== null && initialRemaining > 0 ? initialRemaining : fallbackAmount),
      direction: "credit",
      paymentMode: "upi",
      referenceType: entry.referenceType || "manual",
      referenceId: entry.referenceId || entry._id || "",
      linkedLedgerEntryId: entry._id || "",
      linkedSaleRecordId,
      entryDate: getLocalTodayDateInput(),
      notes: entry.entryId
        ? `Payment for sale ${entry.entryId}`
        : linkedSaleRecordId
          ? `Payment for sale #${linkedSaleRecordId.slice(-8)}`
          : `Payment for ledger entry #${entry._id.slice(-8)}`,
    });
    onPaymentOpen();

    if (linkedSaleRecordId) {
      setPaymentContextLoading(true);
      try {
        const res = await axios.get(
          `/buyer/my-sellers/${selectedConnection.profileId}/sales/${linkedSaleRecordId}`
        );
        const billSummary = res.data?.data?.summary;
        const fetchedEntryId = res.data?.data?.saleRecord?.entryId;
        if (billSummary || fetchedEntryId) {
          const accurateDue = Number(billSummary?.remainingDue);
          const accurateRemaining = Number.isFinite(accurateDue) ? accurateDue : null;
          if (billSummary) {
            setPaymentContextEntry((prev) =>
              prev ? { ...prev, linkedSaleSummary: billSummary, ...(fetchedEntryId ? { entryId: fetchedEntryId } : {}) } : prev
            );
          }
          setLedgerFormValues((prev) => ({
            ...prev,
            ...(accurateRemaining !== null ? { amount: String(accurateRemaining) } : {}),
            ...(fetchedEntryId ? { notes: `Payment for sale ${fetchedEntryId}` } : {}),
          }));
        }
      } catch {
        // Ignore silent fetch error
      } finally {
        setPaymentContextLoading(false);
      }
    }
  };

  const handlePaymentSubmit = async () => {
    if (!selectedConnection) return;
    const amount = Number(ledgerFormValues.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Enter a valid payment amount",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
      return;
    }

    setPaymentSubmitting(true);
    try {
      const paymentDetails =
        ledgerFormValues.paymentMode === "upi"
          ? {
              upiId: ledgerFormValues.upiId?.trim() || undefined,
              transactionRef: ledgerFormValues.transactionRef?.trim() || undefined,
            }
          : ledgerFormValues.paymentMode === "bank"
            ? {
                bankName: ledgerFormValues.bankName?.trim() || undefined,
                transactionRef: ledgerFormValues.transactionRef?.trim() || undefined,
              }
            : ledgerFormValues.paymentMode === "cheque"
              ? {
                  chequeNumber: ledgerFormValues.chequeNumber?.trim() || undefined,
                  chequeDate: ledgerFormValues.chequeDate || undefined,
                }
              : undefined;

      const res = await axios.post(`/buyer/my-sellers/${selectedConnection.profileId}/payment`, {
        amount,
        paymentMode: ledgerFormValues.paymentMode,
        paymentDetails,
        linkedLedgerEntryId: ledgerFormValues.linkedLedgerEntryId.trim() || undefined,
        linkedSaleRecordId: ledgerFormValues.linkedSaleRecordId.trim() || undefined,
        notes: ledgerFormValues.notes.trim() || undefined,
        entryDate: toSafeLocalInputIso(ledgerFormValues.entryDate),
      });

      const createdPaymentId = res.data?.data?.entry?.paymentId;
      toast({
        title: createdPaymentId ? `Payment recorded (${createdPaymentId})` : "Payment recorded",
        description: "The seller has been notified.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      onPaymentClose();
      setPaymentContextEntry(null);
      await Promise.all([
        fetchSellerLedger(selectedConnection.profileId, 1),
        fetchConnections(),
      ]);
    } catch (err: any) {
      toast({
        title: "Failed to record payment",
        description: err?.response?.data?.message || err?.message || "Please try again",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setPaymentSubmitting(false);
    }
  };

  if (selectedSellerAsBuyerProfile) {
    return (
      <>
        <MerchantPageShell>
          <CustomerDetailView
            selectedLedgerBuyer={selectedSellerAsBuyerProfile}
            ledgerEntries={ledgerEntries}
            ledgerSummary={ledgerSummary}
            ledgerLoading={ledgerLoading}
            ledgerTotal={ledgerTotal}
            ledgerPage={ledgerPage}
            ledgerTotalPages={ledgerTotalPages}
            isCompact={useCompactView}
            viewerRole="customer"
            onBack={closeSellerLedgerView}
            onRecordPayment={openGeneralPaymentModal}
            onPayEntry={openPayEntryModal}
            onOpenSaleDetailsFromEntry={openSaleDetailsFromEntry}
            onLedgerPageChange={(newPage) => {
              if (!selectedConnection) return;
              setLedgerPage(newPage);
              fetchSellerLedger(selectedConnection.profileId, newPage);
            }}
          />
        </MerchantPageShell>

        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => {
            onPaymentClose();
            setPaymentContextEntry(null);
          }}
          useCompact={useCompactView}
          paymentContextEntry={paymentContextEntry}
          ledgerFormValues={ledgerFormValues}
          setLedgerFormValues={setLedgerFormValues}
          submitting={paymentSubmitting}
          onSubmit={handlePaymentSubmit}
          selectedPartyType="supplier"
          onOpenSaleDetailsFromEntry={openSaleDetailsFromEntry}
          contextLoading={paymentContextLoading}
        />

        <SaleDetailsModal
          isOpen={isSaleDetailsOpen}
          onClose={onSaleDetailsClose}
          useCompact={useCompactView}
          saleRecordDetails={saleRecordDetails}
          selectedSaleRecord={selectedSaleRecord}
          loading={saleDetailsLoading}
          invoiceDownloadingSaleId=""
          selectedPartyType="supplier"
          onDownloadInvoice={() => {}}
          isInvoiceOptionsOpen={false}
          onCloseInvoiceOptions={() => {}}
          onConfirmInvoiceOption={() => {}}
          invoiceDownloadingLedgerEntryId=""
        />
      </>
    );
  }

  return (
    <MerchantPageShell>
      <VStack align="stretch" spacing={6} py={2}>
        {/* Standardized Enterprise Header with Icon */}
        <MerchantPageHeader
          icon={FiUsers}
          title="Seller Khata & Connections"
          description="View connected vendors, outstanding credit dues, and purchase logs"
          mobileActions={
            <IconButton
              aria-label="Refresh"
              icon={<FiRefreshCw />}
              size="sm"
              w="36px"
              h="36px"
              borderRadius="12px"
              variant="outline"
              borderColor="gray.200"
              onClick={fetchConnections}
              isLoading={loading}
            />
          }
          badges={
            <HStack spacing={2}>
              <MerchantBadge tone="accent">
                {connections.length} Connected Stores
              </MerchantBadge>
              {summary.totalOutstanding > 0 && (
                <MerchantBadge tone="warning">
                  Due: {formatCurrency(summary.totalOutstanding)}
                </MerchantBadge>
              )}
            </HStack>
          }
          actions={
            <HStack spacing={2}>
              <Button
                as={Link}
                href="/dashboard"
                size="sm"
                variant="outline"
                borderRadius="12px"
                leftIcon={<FiArrowLeft />}
              >
                Dashboard
              </Button>
              <Button
                size="sm"
                onClick={fetchConnections}
                isLoading={loading}
                leftIcon={<FiRefreshCw />}
                borderRadius="12px"
                colorScheme="brand"
              >
                Refresh
              </Button>
            </HStack>
          }
        />

        {/* Khata Summary Cards */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
          <Box
            bg={cardBg}
            p={5}
            borderRadius="2xl"
            border="1px solid"
            borderColor={borderColor}
            boxShadow="sm"
          >
            <Text fontSize="xs" fontWeight="800" color="brand.500" _dark={{ color: "brand.300" }} textTransform="uppercase">
              Connected Sellers
            </Text>
            <Text fontSize="2xl" fontWeight="900" color={textPrimary} mt={1}>
              {summary.totalSellers}
            </Text>
          </Box>
          <Box
            bg={cardBg}
            p={5}
            borderRadius="2xl"
            border="1px solid"
            borderColor={borderColor}
            boxShadow="sm"
          >
            <Text fontSize="xs" fontWeight="800" color="orange.500" _dark={{ color: "orange.300" }} textTransform="uppercase">
              Outstanding (You Owe)
            </Text>
            <Text fontSize="2xl" fontWeight="900" color="orange.500" _dark={{ color: "orange.300" }} mt={1}>
              {formatCurrency(summary.totalOutstanding)}
            </Text>
          </Box>
          <Box
            bg={cardBg}
            p={5}
            borderRadius="2xl"
            border="1px solid"
            borderColor={borderColor}
            boxShadow="sm"
          >
            <Text fontSize="xs" fontWeight="800" color="green.600" _dark={{ color: "green.400" }} textTransform="uppercase">
              Payable (Suppliers)
            </Text>
            <Text fontSize="2xl" fontWeight="900" color="green.600" _dark={{ color: "green.400" }} mt={1}>
              {formatCurrency(summary.totalPayable)}
            </Text>
          </Box>
        </SimpleGrid>

        {loading ? (
          <VStack align="stretch" spacing={3}>
            {[1, 2, 3, 4].map((i) => (
              <Box
                key={i}
                bg="var(--color-surface)"
                p={4}
                borderRadius="xl"
                borderWidth="1px"
                borderColor="var(--color-border)"
              >
                <Flex justify="space-between" align="center">
                  <HStack spacing={3}>
                    <SkeletonCircle size="12" />
                    <Box>
                      <Skeleton h="14px" w="140px" mb={2} />
                      <Skeleton h="11px" w="180px" mb={1} />
                      <Skeleton h="10px" w="90px" />
                    </Box>
                  </HStack>
                  <Box textAlign="right">
                    <Skeleton h="10px" w="60px" mb={1} />
                    <Skeleton h="16px" w="80px" />
                  </Box>
                </Flex>
              </Box>
            ))}
          </VStack>
        ) : error ? (
          <Flex minH="200px" align="center" justify="center" direction="column" gap={3}>
            <Text fontSize="sm" color="red.500">{error}</Text>
            <Button size="sm" onClick={fetchConnections}>Retry</Button>
          </Flex>
        ) : (
          <ConnectedSellersList
            connections={connections}
            onOpenDrawer={openSellerLedgerView}
          />
        )}
      </VStack>
    </MerchantPageShell>
  );
}


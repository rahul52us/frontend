"use client";

import { AddIcon, ArrowBackIcon } from "@chakra-ui/icons";
import {
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Skeleton,
  SkeletonCircle,
  Text,
  VStack,
} from "@chakra-ui/react";
import React, { useMemo } from "react";
import { FaWhatsapp } from "react-icons/fa";
import {
  FiArrowDownLeft,
  FiArrowUpRight,
  FiMail,
  FiPhone,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import { MotionBox, useCustomerTheme } from "./theme";
import {
  BuyerLedgerEntry,
  BuyerProfile,
  LedgerSummary,
} from "./types";
import {
  canDownloadLedgerInvoice,
  canPayEntry,
  formatCurrency,
  formatDateTime,
  formatSignedAmount,
  getBuyerActionPhone,
  getBuyerAvatarHue,
  getBuyerBalanceMeta,
  getBuyerDisplayName,
  getBuyerInitials,
  getBuyerPartyType,
  getBuyerPrimaryContact,
  getEntryPaidText,
  getEntryRemainingText,
  getLedgerAmountColor,
  getLedgerEffectLabel,
  getLedgerEntryTypeLabel,
  getLinkedSaleRecordIdFromEntry,
  getTimelineTitle,
  getWhatsAppHref,
  isEntryFullySettled,
  openExternalLink,
} from "./utils";

export interface CustomerDetailViewProps {
  selectedLedgerBuyer: BuyerProfile;
  ledgerEntries: BuyerLedgerEntry[];
  ledgerSummary: LedgerSummary;
  ledgerLoading: boolean;
  ledgerTotal: number;
  ledgerPage: number;
  ledgerTotalPages: number;
  isCompact: boolean;
  invoiceDownloadingLedgerEntryId?: string;
  viewerRole?: "seller" | "customer";
  onBack: () => void;
  onDeleteBuyer?: (buyer: BuyerProfile) => void;
  onRecordPayment: () => void;
  onAddSaleRecord?: () => void;
  onPayEntry: (entry: BuyerLedgerEntry) => void;
  onOpenSaleDetailsFromEntry: (entry: BuyerLedgerEntry) => void;
  onDownloadLedgerInvoice?: (entry: BuyerLedgerEntry) => void;
  onLedgerPageChange: (newPage: number) => void;
}

export const CustomerDetailView: React.FC<CustomerDetailViewProps> = ({
  selectedLedgerBuyer,
  ledgerEntries,
  ledgerLoading,
  ledgerTotal,
  ledgerPage,
  ledgerTotalPages,
  isCompact,
  invoiceDownloadingLedgerEntryId = "",
  viewerRole = "seller",
  onBack,
  onDeleteBuyer,
  onRecordPayment,
  onAddSaleRecord,
  onPayEntry,
  onOpenSaleDetailsFromEntry,
  onDownloadLedgerInvoice,
  onLedgerPageChange,
}) => {
  const theme = useCustomerTheme();
  const {
    isDarkMode,
    cAccentStrong,
    cTextMuted,
    cText,
    cTextSoft,
    cSurface,
    cSurfaceAlt,
    cBorder,
    cBorderStrong,
    cSurfaceSoft,
    cDangerAccentSoft,
    cSuccessAccentSoft,
    cSurfaceElevated,
    cSurfaceMuted,
    cBadgeBg,
    cIconButtonHover,
    cIconButtonMutedBg,
    cCardShadow,
    cFabShadow,
    dashboardPalette,
  } = theme;

  const isCustomerViewer = viewerRole === "customer";
  const partyType = getBuyerPartyType(selectedLedgerBuyer);
  const isSelectedSupplier = partyType === "supplier";
  const effectivePartyType: "customer" | "supplier" = isCustomerViewer ? "supplier" : partyType;
  const effectiveIsSupplier = isCustomerViewer || isSelectedSupplier;
  const partySingularLabel = isCustomerViewer ? "Seller" : isSelectedSupplier ? "Supplier" : "Customer";
  const partyPluralLabel = isCustomerViewer ? "Sellers" : isSelectedSupplier ? "Suppliers" : "Customers";

  const rawBalanceMeta: any = getBuyerBalanceMeta(selectedLedgerBuyer, partyType, {
    textMuted: cTextMuted,
    success: theme.cSuccess,
    danger: theme.cDanger,
  });
  const balanceMeta = isCustomerViewer
    ? {
        ...rawBalanceMeta,
        state:
          rawBalanceMeta.state === "receivable"
            ? "payable"
            : rawBalanceMeta.state === "payable"
              ? "receivable"
              : "settled",
        detailLabel:
          rawBalanceMeta.state === "settled"
            ? "Account Settled"
            : rawBalanceMeta.state === "receivable"
              ? "You Owe Seller"
              : "Advance With Seller",
      }
    : rawBalanceMeta;

  const phone = getBuyerActionPhone(selectedLedgerBuyer);
  const email = String(selectedLedgerBuyer.buyerId?.emailNormalized || "").trim();
  const whatsappHref = getWhatsAppHref(phone);
  const avatarHue = getBuyerAvatarHue(selectedLedgerBuyer);
  const selectedBuyerName = getBuyerDisplayName(selectedLedgerBuyer);

  const tagList = selectedLedgerBuyer.tags?.length
    ? selectedLedgerBuyer.tags.slice(0, 3)
    : selectedLedgerBuyer.source
      ? [selectedLedgerBuyer.source.charAt(0).toUpperCase() + selectedLedgerBuyer.source.slice(1)]
      : [];

  const accentBg = isDarkMode
    ? "rgba(6, 95, 104, 0.22)"
    : "var(--color-primary-light, #e6f4f5)";
  const accentColor = isDarkMode
    ? "var(--color-primary-light, #a7f3d0)"
    : "var(--color-primary, #065F68)";
  const headerGradient = isDarkMode
    ? "linear-gradient(180deg, rgba(6, 95, 104, 0.12) 0%, rgba(11, 17, 32, 0.98) 100%)"
    : "linear-gradient(180deg, #f0fdfa 0%, #ffffff 100%)";

  const entryLookupById = useMemo(() => {
    const map = new Map<string, BuyerLedgerEntry>();
    for (const item of ledgerEntries) {
      if (item._id) {
        map.set(item._id, item);
      }
      const saleId = getLinkedSaleRecordIdFromEntry(item);
      if (saleId) {
        map.set(saleId, item);
      }
    }
    return map;
  }, [ledgerEntries]);

  return (
    <MotionBox
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      bg={cSurface}
      borderRadius={{ base: "none", md: "20px" }}
      overflow="hidden"
      minH={isCompact ? "100dvh" : "auto"}
      position="relative"
      display="flex"
      flexDirection="column"
    >
      {/* ── HERO HEADER ────────────────────────────────── */}
      <Box
        bg={headerGradient}
        px={{ base: 3.5, md: 5 }}
        pt={{ base: "calc(10px + var(--safe-area-top, env(safe-area-inset-top, 0px)))", md: 4 }}
        pb={{ base: 3.5, md: 4 }}
        borderBottom="1px solid"
        borderColor={cBorder}
      >
        {/* Back · avatar · identity · delete (single compact row) */}
        <Flex align="center" gap={3}>
          <IconButton
            aria-label={`Back to ${partyPluralLabel}`}
            icon={<ArrowBackIcon boxSize={4} />}
            onClick={onBack}
            size="sm"
            variant="ghost"
            h="36px"
            w="36px"
            minW="36px"
            borderRadius="12px"
            color={cTextMuted}
            bg="var(--merchant-surface-alt, #F1F5F9)"
            border="1px solid"
            borderColor={cBorder}
            flexShrink={0}
            _hover={{ bg: cIconButtonHover, color: cText }}
          />

          <Box position="relative" flexShrink={0}>
            <Flex
              h={{ base: "46px", md: "52px" }}
              w={{ base: "46px", md: "52px" }}
              borderRadius="14px"
              align="center"
              justify="center"
              fontWeight="800"
              fontSize={{ base: "md", md: "lg" }}
              bg={isDarkMode ? "rgba(94, 234, 212, 0.16)" : "var(--color-primary-light, #e6f4f5)"}
              color={isDarkMode ? "#5eead4" : "var(--color-primary, #065F68)"}
              border="1.5px solid"
              borderColor={isDarkMode ? "rgba(94, 234, 212, 0.35)" : "var(--color-primary-border, rgba(6, 95, 104, 0.25))"}
              boxShadow="0 2px 10px rgba(6, 95, 104, 0.12)"
              letterSpacing="-0.5px"
            >
              {getBuyerInitials(selectedLedgerBuyer)}
            </Flex>
            {selectedLedgerBuyer.isBlocked && (
              <Circle
                position="absolute"
                bottom="-3px"
                right="-3px"
                size="18px"
                bg="red.500"
                color="white"
                border="2px solid"
                borderColor={cSurface}
                fontSize="9px"
                fontWeight="900"
              >
                !
              </Circle>
            )}
          </Box>

          <Box flex="1" minW={0}>
            <Heading
              color={cText}
              fontSize={{ base: "md", md: "lg" }}
              fontWeight="800"
              lineHeight="1.2"
              letterSpacing="-0.01em"
              noOfLines={1}
            >
              {selectedBuyerName}
            </Heading>
            <Text color={cTextSoft} fontSize="xs" mt={0.5} noOfLines={1} fontWeight="500">
              {getBuyerPrimaryContact(selectedLedgerBuyer)}
            </Text>
            {tagList.length > 0 && (
              <Flex mt={1.5} gap={1.5} flexWrap="wrap">
                {tagList.map((tag) => (
                  <Badge
                    key={`${selectedLedgerBuyer._id}-${tag}`}
                    px={2}
                    py="2px"
                    borderRadius="6px"
                    bg="var(--merchant-surface-alt, #F1F5F9)"
                    color={isDarkMode ? "#5eead4" : "var(--color-primary, #065F68)"}
                    border="1px solid"
                    borderColor="var(--merchant-border-strong, #E2E8F0)"
                    textTransform="none"
                    fontWeight="700"
                    fontSize="10px"
                    letterSpacing="0"
                  >
                    {tag}
                  </Badge>
                ))}
              </Flex>
            )}
          </Box>

          {!isCustomerViewer && onDeleteBuyer && (
            <IconButton
              aria-label={`Delete ${partySingularLabel}`}
              icon={<FiTrash2 size={15} />}
              onClick={() => onDeleteBuyer(selectedLedgerBuyer)}
              size="sm"
              variant="ghost"
              h="36px"
              w="36px"
              minW="36px"
              borderRadius="12px"
              color={isDarkMode ? "red.300" : "red.500"}
              bg={isDarkMode ? "rgba(239, 68, 68, 0.16)" : "red.50"}
              border="1px solid"
              borderColor={isDarkMode ? "rgba(239, 68, 68, 0.35)" : "red.100"}
              _hover={{ bg: isDarkMode ? "rgba(239, 68, 68, 0.26)" : "red.100", transform: "scale(1.05)" }}
              _active={{ transform: "scale(0.95)" }}
              flexShrink={0}
            />
          )}
        </Flex>

        {/* Balance + contact actions */}
        <Box
          mt={3}
          bg={cSurfaceElevated}
          border="1px solid"
          borderColor={cBorder}
          borderRadius="18px"
          p={3.5}
          boxShadow="0 4px 16px rgba(0, 0, 0, 0.06)"
        >
          <Flex align="center" justify="space-between" gap={3}>
            <Box minW={0}>
              <HStack spacing={1.5}>
                <Box
                  boxSize="6px"
                  borderRadius="full"
                  bg={
                    balanceMeta.state === "settled"
                      ? cTextSoft
                      : balanceMeta.state === "receivable"
                        ? "green.500"
                        : "red.500"
                  }
                />
                <Text
                  fontSize="10px"
                  color={cTextSoft}
                  textTransform="uppercase"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  noOfLines={1}
                >
                  {balanceMeta.detailLabel}
                </Text>
              </HStack>
              <Text
                mt={1}
                fontSize={{ base: "xl", md: "2xl" }}
                fontWeight="900"
                color={
                  balanceMeta.state === "settled"
                    ? (isDarkMode ? "#5eead4" : "var(--color-primary, #065F68)")
                    : balanceMeta.state === "receivable"
                      ? (isDarkMode ? "green.300" : "green.600")
                      : (isDarkMode ? "red.300" : "red.500")
                }
                letterSpacing="-0.5px"
                lineHeight="1.1"
                noOfLines={1}
              >
                {balanceMeta.state === "settled"
                  ? "₹0.00"
                  : formatCurrency(balanceMeta.amount)}
              </Text>
            </Box>

            <HStack spacing={2} flexShrink={0}>
              {[
                {
                  label: "Call",
                  icon: <FiPhone size={15} />,
                  href: phone ? `tel:${phone}` : "",
                  disabled: !phone,
                  color: "#0284c7",
                },
                {
                  label: "WhatsApp",
                  icon: <FaWhatsapp size={16} />,
                  href: whatsappHref,
                  disabled: !whatsappHref,
                  color: "#16a34a",
                },
                {
                  label: "Email",
                  icon: <FiMail size={15} />,
                  href: email ? `mailto:${email}` : "",
                  disabled: !email,
                  color: "#7c3aed",
                },
              ].map(({ label, icon, href, disabled, color }) => (
                <IconButton
                  key={label}
                  aria-label={label}
                  icon={icon}
                  onClick={() => openExternalLink(href)}
                  isDisabled={disabled}
                  size="sm"
                  variant="ghost"
                  h="38px"
                  w="38px"
                  minW="38px"
                  borderRadius="12px"
                  bg="var(--merchant-surface-alt, #F8FAFC)"
                  color={disabled ? cTextSoft : color}
                  _hover={{ bg: "var(--merchant-surface-soft, #F1F5F9)" }}
                  _active={{ transform: "scale(0.94)" }}
                  border="1px solid"
                  borderColor={cBorder}
                />
              ))}
            </HStack>
          </Flex>
        </Box>
      </Box>

      {/* ── ACTIVITY SECTION ───────────────────────────── */}
      <Box
        px={{ base: 3.5, md: 5 }}
        pt={4}
        pb={isCompact ? "120px" : "80px"}
        flex="1"
        overflowY="auto"
      >
        {/* Section header */}
        <Flex justify="space-between" align="center" mb={3}>
          <HStack spacing={2}>
            <Text fontSize="sm" fontWeight="800" color={cText}>
              Activity
            </Text>
            <Box
              px={1.5}
              py="1px"
              bg={cBadgeBg}
              borderRadius="6px"
              color={cTextSoft}
              fontSize="10px"
              fontWeight="700"
            >
              {ledgerTotal}
            </Box>
          </HStack>
          {!(isCustomerViewer && isSelectedSupplier) && (
            <Button
              size="xs"
              variant="outline"
              borderRadius="full"
              borderColor={cBorderStrong}
              color={cTextMuted}
              fontWeight="600"
              fontSize="xs"
              h="30px"
              px={3}
              leftIcon={<AddIcon fontSize="8px" />}
              bg={cSurfaceElevated}
              _hover={{ bg: cSurfaceMuted }}
              _active={{ transform: "scale(0.97)" }}
              onClick={onRecordPayment}
            >
              Record payment
            </Button>
          )}
        </Flex>

        {/* States */}
        {ledgerLoading ? (
          <VStack spacing={2} align="stretch">
            {Array.from({ length: 4 }).map((_, i) => (
              <Box
                key={`skel-${i}`}
                bg={cSurfaceElevated}
                border="1px solid"
                borderColor={cBorder}
                borderRadius="14px"
                p={3}
              >
                <HStack spacing={3}>
                  <SkeletonCircle size="8" />
                  <Box flex="1">
                    <Skeleton h="10px" w="55%" borderRadius="4px" />
                    <Skeleton h="8px" w="35%" mt={2} borderRadius="4px" />
                  </Box>
                  <Skeleton h="14px" w="14" borderRadius="4px" />
                </HStack>
              </Box>
            ))}
          </VStack>
        ) : ledgerEntries.length === 0 ? (
          <Flex
            direction="column"
            align="center"
            justify="center"
            py={10}
            bg={cSurfaceMuted}
            borderRadius="16px"
            border="1px dashed"
            borderColor={cBorderStrong}
          >
            <Circle
              size="44px"
              bg={cSurfaceElevated}
              border="1px solid"
              borderColor={cBorderStrong}
              mb={3}
            >
              <Icon as={FiUsers} boxSize={4.5} color={cTextSoft} />
            </Circle>
            <Text fontSize="sm" fontWeight="700" color={cTextMuted}>
              No activity yet
            </Text>
            <Text mt={1} fontSize="xs" color={cTextSoft} textAlign="center" px={6}>
              {isSelectedSupplier
                ? "Purchases and payouts will appear here."
                : "Sales and payments will appear here."}
            </Text>
          </Flex>
        ) : (
          <VStack align="stretch" spacing={4}>
            {(() => {
              // Group entries by month for easier scanning
              const groups: { label: string; items: typeof ledgerEntries }[] = [];
              ledgerEntries.forEach((entry) => {
                const d = new Date(entry.entryDate || entry.createdAt);
                const label = Number.isNaN(d.getTime())
                  ? ""
                  : d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
                const last = groups[groups.length - 1];
                if (last && last.label === label) last.items.push(entry);
                else groups.push({ label, items: [entry] });
              });

              return groups.map((group, groupIndex) => (
                <Box key={`${group.label}-${groupIndex}`}>
                  {group.label && (
                    <Text
                      mb={2}
                      px={0.5}
                      fontSize="10px"
                      fontWeight="700"
                      color={cTextSoft}
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                    >
                      {group.label}
                    </Text>
                  )}

                  <VStack align="stretch" spacing={2}>
                    {group.items.map((entry) => {
                      const title = getTimelineTitle(entry, effectiveIsSupplier);
                      const linkedSaleRecordId = getLinkedSaleRecordIdFromEntry(entry);
                      const isDebit = entry.direction === "debit";
                      const isReversed = entry.status === "reversed";
                      const isSaleEntry = entry.entryType === "sale";
                      const isPaymentEntry = entry.entryType === "payment";
                      const entryRefCode = (linkedSaleRecordId || entry._id || "").slice(-8);
                      const linkedTargetId = isPaymentEntry
                        ? entry.linkedLedgerEntryId ||
                          linkedSaleRecordId ||
                          (entry.referenceType === "saleRecord" ? entry.referenceId : undefined)
                        : undefined;
                      const linkedSaleEntry = linkedTargetId
                        ? entryLookupById.get(linkedTargetId)
                        : undefined;
                      const linkedTargetRefCode = linkedTargetId
                        ? (
                            (linkedSaleEntry
                              ? getLinkedSaleRecordIdFromEntry(linkedSaleEntry) || linkedSaleEntry._id
                              : linkedTargetId) || ""
                          ).slice(-8)
                        : "";
                      const linkedSaleHasDetails = Boolean(
                        linkedSaleEntry && getLinkedSaleRecordIdFromEntry(linkedSaleEntry)
                      );
                      const hasLinkedSaleSummary = isSaleEntry && Boolean(entry.linkedSaleSummary);
                      const remainingTone = isEntryFullySettled(entry)
                        ? dashboardPalette.success
                        : cAccentStrong;
                      const saleTotal = Number(entry.linkedSaleSummary?.saleAmount ?? 0);
                      const salePaid = Number(entry.linkedSaleSummary?.paidAmount ?? 0);
                      const paidPercent =
                        saleTotal > 0
                          ? Math.min(Math.max((salePaid / saleTotal) * 100, 0), 100)
                          : 0;
                      const showActions =
                        !isReversed &&
                        ((isSaleEntry && linkedSaleRecordId) ||
                          canDownloadLedgerInvoice(entry, partyType) ||
                          canPayEntry(entry));

                      return (
                        <Box
                          key={entry._id}
                          bg={cSurfaceElevated}
                          border="1px solid"
                          borderColor={cBorder}
                          borderRadius="14px"
                          p={3}
                          opacity={isReversed ? 0.6 : 1}
                          position="relative"
                          overflow="hidden"
                          boxShadow={cCardShadow}
                          _before={
                            !isReversed
                              ? {
                                  content: '""',
                                  position: "absolute",
                                  left: 0,
                                  top: "20%",
                                  bottom: "20%",
                                  w: "3px",
                                  borderRadius: "0 3px 3px 0",
                                  bg: isDebit ? "red.400" : "green.400",
                                }
                              : {}
                          }
                        >
                          <Flex align="start" gap={2.5}>
                            <Circle
                              size="32px"
                              bg={isDebit ? cDangerAccentSoft : cSuccessAccentSoft}
                              color={isDebit ? "red.500" : "green.500"}
                              flexShrink={0}
                            >
                              <Icon
                                as={isDebit ? FiArrowUpRight : FiArrowDownLeft}
                                boxSize={4}
                              />
                            </Circle>

                            <Box flex="1" minW={0}>
                              {/* Title + amount */}
                              <Flex justify="space-between" align="start" gap={2}>
                                <Box minW={0} flex="1">
                                  <Text
                                    fontSize="sm"
                                    fontWeight="700"
                                    color={cText}
                                    noOfLines={1}
                                    lineHeight="1.3"
                                  >
                                    {title}
                                  </Text>
                                  <HStack mt={0.5} spacing={1.5} wrap="wrap">
                                    <Text fontSize="11px" color={cTextSoft}>
                                      {getLedgerEntryTypeLabel(entry.entryType, effectivePartyType)}
                                    </Text>
                                    {(isSaleEntry || isDebit) && (entry.entryId || entryRefCode) && (
                                      <Badge
                                        size="xs"
                                        borderRadius="md"
                                        fontFamily="mono"
                                        textTransform="none"
                                        fontSize="9px"
                                        fontWeight="700"
                                        px={1.5}
                                        py={0.2}
                                        bg={isDarkMode ? "rgba(148, 163, 184, 0.14)" : "gray.100"}
                                        color={isDarkMode ? "gray.200" : "gray.700"}
                                        border="1px solid"
                                        borderColor={isDarkMode ? "rgba(148, 163, 184, 0.28)" : "gray.200"}
                                      >
                                        {entry.entryId || `#${entryRefCode}`}
                                      </Badge>
                                    )}
                                    {entry.paymentMode && (
                                      <Badge
                                        size="xs"
                                        borderRadius="md"
                                        textTransform="uppercase"
                                        fontSize="9px"
                                        px={1.5}
                                        py={0.2}
                                        bg={entry.paymentMode === "upi" ? "purple.50" : entry.paymentMode === "cash" ? "green.50" : "blue.50"}
                                        color={entry.paymentMode === "upi" ? "purple.700" : entry.paymentMode === "cash" ? "green.700" : "blue.700"}
                                        border="1px solid"
                                        borderColor={entry.paymentMode === "upi" ? "purple.200" : entry.paymentMode === "cash" ? "green.200" : "blue.200"}
                                      >
                                        {entry.paymentMode}
                                      </Badge>
                                    )}
                                    {entry.paymentId && (
                                      <Badge
                                        size="xs"
                                        borderRadius="md"
                                        fontFamily="mono"
                                        fontSize="9px"
                                        fontWeight="700"
                                        px={1.5}
                                        py={0.2}
                                        bg={isDarkMode ? "rgba(94, 234, 212, 0.14)" : "rgba(6, 95, 104, 0.08)"}
                                        color={isDarkMode ? "#5eead4" : "var(--color-primary, #065F68)"}
                                        border="1px solid"
                                        borderColor={isDarkMode ? "rgba(94, 234, 212, 0.3)" : "rgba(6, 95, 104, 0.2)"}
                                      >
                                        {entry.paymentId}
                                      </Badge>
                                    )}
                                    <Text fontSize="11px" color={cTextSoft}>
                                      {"·"} {formatDateTime(entry.entryDate || entry.createdAt)}
                                    </Text>
                                    {entry.createdAt &&
                                      entry.entryDate &&
                                      formatDateTime(entry.createdAt) !== formatDateTime(entry.entryDate) && (
                                        <Text fontSize="10px" color={cTextSoft} opacity={0.85}>
                                          (Created {formatDateTime(entry.createdAt)})
                                        </Text>
                                      )}
                                  </HStack>
                                </Box>

                                <Box textAlign="right" flexShrink={0}>
                                  <Text
                                    fontSize="sm"
                                    fontWeight="800"
                                    color={getLedgerAmountColor(entry, cAccentStrong)}
                                    letterSpacing="-0.3px"
                                    textDecoration={isReversed ? "line-through" : "none"}
                                  >
                                    {formatSignedAmount(entry)}
                                  </Text>
                                  <Text
                                    mt={0.5}
                                    fontSize="10px"
                                    color={cTextSoft}
                                    textTransform="capitalize"
                                  >
                                    {isReversed
                                      ? "reversed"
                                      : getLedgerEffectLabel(entry, effectivePartyType).toLowerCase()}
                                  </Text>
                                </Box>
                              </Flex>

                              {/* Notes */}
                              {entry.notes?.trim() && (
                                <Text
                                  mt={1.5}
                                  fontSize="xs"
                                  color={isDarkMode ? "gray.300" : cTextMuted}
                                  lineHeight="1.4"
                                  noOfLines={2}
                                >
                                  {entry.notes.trim()}
                                </Text>
                              )}

                              {/* Paid by / Entry created by */}
                              {(isPaymentEntry || entry.createdByName) && (
                                <HStack mt={1.5} spacing={2} wrap="wrap" fontSize="11px" color={cTextSoft}>
                                  {isPaymentEntry && (entry.paidByName || !isSelectedSupplier) && (
                                    <Text>
                                      Paid by:{" "}
                                      <Text as="span" fontWeight="700" color={cText}>
                                        {entry.paidByName || (isCustomerViewer ? "You" : selectedBuyerName)}
                                      </Text>
                                    </Text>
                                  )}
                                  {entry.createdByName && (
                                    <Text>
                                      {isPaymentEntry ? "· Recorded by:" : "Entry created by:"}{" "}
                                      <Text as="span" fontWeight="700" color={cText}>
                                        {entry.createdByName}
                                      </Text>
                                    </Text>
                                  )}
                                </HStack>
                              )}

                              {/* Linked sale / payment context */}
                              {isPaymentEntry && (
                                <Box mt={1.5}>
                                  {linkedTargetId ? (
                                    <Box
                                      role={linkedSaleHasDetails ? "button" : undefined}
                                      tabIndex={linkedSaleHasDetails ? 0 : undefined}
                                      onClick={
                                        linkedSaleHasDetails && linkedSaleEntry
                                          ? () => onOpenSaleDetailsFromEntry(linkedSaleEntry)
                                          : undefined
                                      }
                                      display="inline-flex"
                                      alignItems="center"
                                      flexWrap="wrap"
                                      gap={1.5}
                                      px={2.5}
                                      py={1}
                                      borderRadius="8px"
                                      bg={isDarkMode ? "rgba(56, 189, 248, 0.1)" : "blue.50"}
                                      border="1px solid"
                                      borderColor={isDarkMode ? "rgba(56, 189, 248, 0.25)" : "blue.200"}
                                      color={isDarkMode ? "#7dd3fc" : "blue.700"}
                                      fontSize="11px"
                                      fontWeight="600"
                                      textAlign="left"
                                      cursor={linkedSaleHasDetails ? "pointer" : "default"}
                                      _hover={
                                        linkedSaleHasDetails
                                          ? {
                                              bg: isDarkMode ? "rgba(56, 189, 248, 0.18)" : "blue.100",
                                            }
                                          : undefined
                                      }
                                    >
                                      <Text as="span" fontFamily="mono" fontWeight="700">
                                        {linkedSaleEntry?.entryId
                                          ? `For ${linkedSaleEntry.entryId}`
                                          : `For ${effectiveIsSupplier ? "Purchase" : "Sale"} #${linkedTargetRefCode}`}
                                      </Text>
                                      {linkedSaleEntry && (
                                        <Text as="span" fontWeight="500" opacity={0.9}>
                                          · {formatCurrency(linkedSaleEntry.amount)} ·{" "}
                                          {formatDateTime(linkedSaleEntry.entryDate || linkedSaleEntry.createdAt)}
                                          {linkedSaleEntry.notes?.trim() ? ` (${linkedSaleEntry.notes.trim()})` : ""}
                                        </Text>
                                      )}
                                    </Box>
                                  ) : (
                                    <Text fontSize="11px" color={cTextSoft} fontStyle="italic">
                                      General account payment (overall balance)
                                    </Text>
                                  )}
                                </Box>
                              )}

                              {/* Paid / remaining progress */}
                              {hasLinkedSaleSummary ? (
                                <Box mt={2.5}>
                                  <Box
                                    h="4px"
                                    borderRadius="full"
                                    bg={cBorder}
                                    overflow="hidden"
                                  >
                                    <Box
                                      h="full"
                                      w={`${paidPercent}%`}
                                      bg={dashboardPalette.success}
                                      borderRadius="full"
                                      transition="width 0.4s ease"
                                    />
                                  </Box>
                                  <Flex justify="space-between" align="center" mt={1.5} gap={2}>
                                    <Text fontSize="11px" color={cTextSoft} noOfLines={1}>
                                      {effectiveIsSupplier ? "Paid out " : "Paid "}
                                      <Text
                                        as="span"
                                        fontWeight="700"
                                        color={dashboardPalette.success}
                                      >
                                        {getEntryPaidText(entry)}
                                      </Text>
                                    </Text>
                                    <Text fontSize="11px" color={cTextSoft} noOfLines={1}>
                                      Remaining{" "}
                                      <Text as="span" fontWeight="700" color={remainingTone}>
                                        {getEntryRemainingText(entry)}
                                      </Text>
                                    </Text>
                                  </Flex>
                                </Box>
                              ) : null}

                              {/* Actions */}
                              {showActions && (
                                <Flex
                                  mt={2.5}
                                  pt={2.5}
                                  gap={1.5}
                                  align="center"
                                  borderTop="1px solid"
                                  borderColor={cBorder}
                                >
                                  {isSaleEntry && linkedSaleRecordId && (
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      borderRadius="full"
                                      borderColor={cBorderStrong}
                                      color={cTextMuted}
                                      fontWeight="600"
                                      h="26px"
                                      fontSize="11px"
                                      px={3}
                                      onClick={() => onOpenSaleDetailsFromEntry(entry)}
                                    >
                                      Details
                                    </Button>
                                  )}
                                  {!isCustomerViewer && onDownloadLedgerInvoice && canDownloadLedgerInvoice(entry, partyType) && (
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      borderRadius="full"
                                      borderColor={cBorderStrong}
                                      color={cTextMuted}
                                      fontWeight="600"
                                      h="26px"
                                      fontSize="11px"
                                      px={3}
                                      isLoading={invoiceDownloadingLedgerEntryId === entry._id}
                                      onClick={() => onDownloadLedgerInvoice(entry)}
                                    >
                                      Invoice
                                    </Button>
                                  )}
                                  {!(isCustomerViewer && isSelectedSupplier) && canPayEntry(entry) && (
                                    <Button
                                      size="xs"
                                      ml="auto"
                                      bg={dashboardPalette.accent}
                                      color="white"
                                      borderRadius="full"
                                      fontWeight="700"
                                      h="26px"
                                      fontSize="11px"
                                      px={4}
                                      _hover={{ opacity: 0.9 }}
                                      _active={{ transform: "scale(0.96)" }}
                                      onClick={() => onPayEntry(entry)}
                                    >
                                      Pay
                                    </Button>
                                  )}
                                </Flex>
                              )}
                            </Box>
                          </Flex>
                        </Box>
                      );
                    })}
                  </VStack>
                </Box>
              ));
            })()}
          </VStack>
        )}

        {/* ── PAGINATION ─────────────────────────────── */}
        {(ledgerTotalPages || 1) > 1 && (
          <Flex justify="space-between" align="center" mt={5}>
            <Button
              size="xs"
              variant="outline"
              borderRadius="full"
              borderColor={cBorderStrong}
              color={cTextMuted}
              fontWeight="600"
              h="30px"
              w="84px"
              isDisabled={ledgerPage <= 1 || ledgerLoading}
              onClick={() => {
                if (!selectedLedgerBuyer?._id || ledgerPage <= 1) return;
                onLedgerPageChange(ledgerPage - 1);
              }}
            >
              ← Prev
            </Button>
            <Text fontSize="xs" color={cTextSoft} fontWeight="700">
              {ledgerPage} / {ledgerTotalPages || 1}
            </Text>
            <Button
              size="xs"
              variant="outline"
              borderRadius="full"
              borderColor={cBorderStrong}
              color={cTextMuted}
              fontWeight="600"
              h="30px"
              w="84px"
              isDisabled={ledgerPage >= (ledgerTotalPages || 1) || ledgerLoading}
              onClick={() => {
                if (!selectedLedgerBuyer?._id || ledgerPage >= (ledgerTotalPages || 1)) return;
                onLedgerPageChange(ledgerPage + 1);
              }}
            >
              Next →
            </Button>
          </Flex>
        )}
      </Box>

      {/* ── FLOATING ACTION BUTTON ─────────────────────── */}
      {!isCustomerViewer && onAddSaleRecord && (
        <Box
          position={isCompact ? "fixed" : "absolute"}
          bottom={
            isCompact
              ? "calc(76px + env(safe-area-inset-bottom, 0px))"
              : "16px"
          }
          right={{ base: "16px", md: "20px" }}
          zIndex={110}
        >
          <Button
            h={{ base: "42px", md: "46px" }}
            px={{ base: 4, md: 5 }}
            borderRadius="full"
            bg={dashboardPalette.accent}
            color="white"
            leftIcon={<AddIcon fontSize="9px" />}
            fontWeight="700"
            fontSize="sm"
            boxShadow={cFabShadow}
            _hover={{ opacity: 0.92 }}
            _active={{ transform: "scale(0.96)" }}
            onClick={onAddSaleRecord}
          >
            New entry
          </Button>
        </Box>
      )}
    </MotionBox>
  );
};

export default CustomerDetailView;

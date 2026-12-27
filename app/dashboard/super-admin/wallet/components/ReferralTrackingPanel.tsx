"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Select,
  Skeleton,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
} from "@chakra-ui/react";
import React from "react";
import { FiRefreshCw, FiSearch, FiUsers, FiX } from "react-icons/fi";
import { dashboardPalette } from "../../../../layouts/dashboardLayout/dashboardPalette";
import {
  MerchantBadge,
  merchantGhostButtonProps,
  MerchantPanel,
} from "../../../components/common/merchantDashboardUI";
import { ReferralAuditRow } from "../types";

interface ReferralTrackingPanelProps {
  loading: boolean;
  rows: ReferralAuditRow[];
  summary: {
    totalReferrals: number;
    rewardedCount: number;
    pendingCount: number;
    totalBonusPaid: number;
  };
  pagination: { page: number; totalPages: number; total: number };
  search: string;
  onSearchChange: (val: string) => void;
  status: "all" | "rewarded" | "pending";
  onStatusChange: (status: "all" | "rewarded" | "pending") => void;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

export default function ReferralTrackingPanel({
  loading,
  rows,
  summary,
  pagination,
  search,
  onSearchChange,
  status,
  onStatusChange,
  onPageChange,
  onRefresh,
}: ReferralTrackingPanelProps) {
  const subBg = dashboardPalette.surfaceSoft;
  const titleCol = dashboardPalette.text;
  const mutedCol = dashboardPalette.textMuted;

  return (
    <MerchantPanel>
      <Flex
        direction={{ base: "column", md: "row" }}
        justify="space-between"
        align={{ base: "flex-start", md: "center" }}
        gap={3}
        mb={4}
      >
        <HStack spacing={3}>
          <Flex
            w={{ base: "36px", md: "42px" }}
            h={{ base: "36px", md: "42px" }}
            borderRadius="12px"
            bg={dashboardPalette.accentSoft}
            color={dashboardPalette.accent}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon as={FiUsers} boxSize={{ base: 4, md: 5 }} />
          </Flex>
          <Box>
            <Text fontSize={{ base: "sm", md: "md" }} fontWeight="800" color={titleCol}>
              Referral Tracking &amp; Payouts
            </Text>
            <Text fontSize="xs" color={mutedCol}>
              Track who invited whom, referral status, and bonuses credited.
            </Text>
          </Box>
        </HStack>

        <HStack spacing={2} flexWrap="wrap">
          {([
            { key: "all", label: `Total: ${summary.totalReferrals}` },
            { key: "rewarded", label: `Rewarded: ${summary.rewardedCount}` },
            { key: "pending", label: `Pending: ${summary.pendingCount}` },
          ] as const).map((pill) => {
            const active = status === pill.key;
            return (
              <Button
                key={pill.key}
                size="xs"
                borderRadius="full"
                variant={active ? "solid" : "outline"}
                colorScheme={active ? "brand" : "gray"}
                onClick={() => onStatusChange(pill.key)}
              >
                {pill.label}
              </Button>
            );
          })}
          <Badge colorScheme="brand" borderRadius="full" px={2.5} py={1} fontSize="11px">
            Paid: ₹{summary.totalBonusPaid.toLocaleString("en-IN")}
          </Badge>
        </HStack>
      </Flex>

      <Flex direction={{ base: "column", sm: "row" }} gap={2.5} mb={4}>
        <InputGroup size="sm" flex={1}>
          <InputLeftElement pointerEvents="none">
            <Icon as={FiSearch} color={mutedCol} />
          </InputLeftElement>
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search friend, referrer, phone, or code (e.g. BS...)"
            borderRadius="12px"
            bg={subBg}
            borderColor={dashboardPalette.border}
            focusBorderColor="var(--color-primary)"
          />
          {(loading || search) && (
            <InputRightElement>
              {loading ? (
                <Spinner size="xs" color="var(--color-primary)" />
              ) : (
                <Button
                  size="xs"
                  variant="ghost"
                  p={0}
                  minW="24px"
                  h="24px"
                  onClick={() => onSearchChange("")}
                >
                  <Icon as={FiX} />
                </Button>
              )}
            </InputRightElement>
          )}
        </InputGroup>

        <HStack spacing={2}>
          <Select
            size="sm"
            w={{ base: "full", sm: "150px" }}
            borderRadius="12px"
            bg={subBg}
            borderColor={dashboardPalette.border}
            focusBorderColor="var(--color-primary)"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as "all" | "rewarded" | "pending")}
          >
            <option value="all">All Status</option>
            <option value="rewarded">Rewarded</option>
            <option value="pending">Pending</option>
          </Select>
          <Button
            {...merchantGhostButtonProps}
            size="sm"
            h="32px"
            leftIcon={<FiRefreshCw />}
            onClick={onRefresh}
            isLoading={loading}
          >
            Refresh
          </Button>
        </HStack>
      </Flex>

      {(search.trim() || status !== "all") && !loading && (
        <Flex justify="space-between" align="center" mb={3} px={1}>
          <Text fontSize="xs" color={mutedCol}>
            Showing <b>{pagination.total}</b> result(s)
            {search.trim() ? ` for "${search.trim()}"` : ""}
            {status !== "all" ? ` · ${status}` : ""}
          </Text>
          <Button
            size="xs"
            variant="link"
            colorScheme="brand"
            onClick={() => {
              onSearchChange("");
              onStatusChange("all");
            }}
          >
            Clear filters
          </Button>
        </Flex>
      )}

      {loading ? (
        <VStack spacing={2.5}>
          <Skeleton h="48px" w="full" borderRadius="12px" />
          <Skeleton h="48px" w="full" borderRadius="12px" />
          <Skeleton h="48px" w="full" borderRadius="12px" />
        </VStack>
      ) : rows.length === 0 ? (
        <Box p={6} textAlign="center" borderRadius="14px" bg={subBg} border="1px dashed" borderColor={dashboardPalette.border}>
          <Text fontSize="xs" fontWeight="600" color={mutedCol}>
            No referral records found matching your filter.
          </Text>
        </Box>
      ) : (
        <>
          <Box display={{ base: "none", md: "block" }} overflowX="auto" borderRadius="14px" border="1px solid" borderColor={dashboardPalette.border}>
            <Table size="sm">
              <Thead bg={subBg}>
                <Tr>
                  <Th fontSize="11px" color={mutedCol}>Invited Friend</Th>
                  <Th fontSize="11px" color={mutedCol}>Referred By</Th>
                  <Th fontSize="11px" color={mutedCol}>Status</Th>
                  <Th fontSize="11px" color={mutedCol}>Bonus Credited</Th>
                  <Th fontSize="11px" color={mutedCol}>Order / Date</Th>
                </Tr>
              </Thead>
              <Tbody>
                {rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>
                      <Text fontSize="xs" fontWeight="700" color={titleCol}>
                        {row.friend.name}
                      </Text>
                      <Text fontSize="11px" color={mutedCol}>
                        {row.friend.phone}
                      </Text>
                    </Td>
                    <Td>
                      {row.referrer ? (
                        <>
                          <Text fontSize="xs" fontWeight="700" color={titleCol}>
                            {row.referrer.name}{" "}
                            {row.referrer.referralCode && (
                              <Badge colorScheme="brand" ml={1} fontSize="10px">
                                {row.referrer.referralCode}
                              </Badge>
                            )}
                          </Text>
                          <Text fontSize="11px" color={mutedCol}>
                            {row.referrer.phone}
                          </Text>
                        </>
                      ) : (
                        <Text fontSize="xs" color={mutedCol}>—</Text>
                      )}
                    </Td>
                    <Td>
                      <MerchantBadge
                        tone={
                          row.status === "rewarded"
                            ? "success"
                            : row.status === "pending"
                            ? "accent"
                            : "soft"
                        }
                      >
                        {row.status === "rewarded"
                          ? "Rewarded"
                          : row.status === "pending"
                          ? "Pending Delivery"
                          : "Unverified"}
                      </MerchantBadge>
                    </Td>
                    <Td>
                      {row.status === "rewarded" ? (
                        <Box>
                          <Text fontSize="xs" fontWeight="800" color={dashboardPalette.success}>
                            ₹{row.totalBonus} total
                          </Text>
                          <Text fontSize="10px" color={mutedCol}>
                            Friend ₹{row.buyerBonus} · Referrer ₹{row.referrerBonus}
                          </Text>
                        </Box>
                      ) : (
                        <Text fontSize="xs" color={mutedCol}>₹0</Text>
                      )}
                    </Td>
                    <Td>
                      <Text fontSize="xs" fontWeight="600" color={titleCol}>
                        {row.orderNumber || "Awaiting 1st order"}
                      </Text>
                      <Text fontSize="10px" color={mutedCol}>
                        {(() => {
                          const rawDate = row.rewardedAt || row.friend?.joinedAt;
                          if (!rawDate) return "—";
                          const parsed = new Date(rawDate);
                          return Number.isNaN(parsed.getTime())
                            ? "—"
                            : parsed.toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              });
                        })()}
                      </Text>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>

          <VStack display={{ base: "flex", md: "none" }} spacing={2.5} align="stretch">
            {rows.map((row) => (
              <Box
                key={row.id}
                p={3}
                borderRadius="14px"
                bg={subBg}
                border="1px solid"
                borderColor={dashboardPalette.border}
              >
                <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                  <Box minW={0}>
                    <Text fontSize="xs" fontWeight="800" color={titleCol} noOfLines={1}>
                      {row.friend.name} ({row.friend.phone})
                    </Text>
                    <Text fontSize="11px" color={mutedCol} noOfLines={1}>
                      Invited by: {row.referrer ? `${row.referrer.name} (${row.referrer.referralCode})` : "—"}
                    </Text>
                  </Box>
                  <MerchantBadge
                    tone={
                      row.status === "rewarded"
                        ? "success"
                        : row.status === "pending"
                        ? "accent"
                        : "soft"
                    }
                  >
                    {row.status === "rewarded"
                      ? "Rewarded"
                      : row.status === "pending"
                      ? "Pending"
                      : "Unverified"}
                  </MerchantBadge>
                </Flex>

                <Flex justify="space-between" align="center" fontSize="11px">
                  <Text fontWeight="700" color={row.status === "rewarded" ? dashboardPalette.success : mutedCol}>
                    {row.status === "rewarded"
                      ? `Paid ₹${row.totalBonus} (₹${row.buyerBonus} + ₹${row.referrerBonus})`
                      : "Awaiting 1st delivery"}
                  </Text>
                  <Text color={mutedCol}>
                    {row.orderNumber ||
                      (() => {
                        const rawDate = row.friend?.joinedAt;
                        if (!rawDate) return "—";
                        const parsed = new Date(rawDate);
                        return Number.isNaN(parsed.getTime())
                          ? "—"
                          : parsed.toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            });
                      })()}
                  </Text>
                </Flex>
              </Box>
            ))}
          </VStack>

          {pagination.totalPages > 1 && (
            <Flex justify="space-between" align="center" mt={4}>
              <Text fontSize="xs" color={mutedCol}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
              </Text>
              <HStack spacing={2}>
                <Button
                  size="xs"
                  variant="outline"
                  borderRadius="10px"
                  isDisabled={pagination.page <= 1}
                  onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                >
                  Prev
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  borderRadius="10px"
                  isDisabled={pagination.page >= pagination.totalPages}
                  onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          )}
        </>
      )}
    </MerchantPanel>
  );
}

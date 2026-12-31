"use client";

import {
  Box,
  Button,
  Checkbox,
  Flex,
  HStack,
  Image,
  Input,
  Select,
  SimpleGrid,
  Skeleton,
  Text,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiAlertTriangle, FiClock, FiShoppingBag, FiXCircle } from "react-icons/fi";
import LoadError from "../../../component/common/LoadError/LoadError";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import { MerchantBadge, MerchantPanel, MerchantStatCard, merchantGhostButtonProps, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";
import { formatRupees, getErrorMessage, rowKey, StockPlanRow, StockStatus, SupplierOrder } from "../utils/supplierOrders";

const STATUS: Record<StockStatus, { label: string; tone: any }> = {
  out: { label: "Out of stock", tone: "danger" },
  urgent: { label: "Ends in 3 days", tone: "danger" },
  soon: { label: "Ends this week", tone: "warning" },
  low: { label: "Low stock", tone: "warning" },
  slow: { label: "Not selling", tone: "info" },
  ok: { label: "Enough", tone: "success" },
};

const FILTERS = [
  { key: "to_order", label: "Order now" },
  { key: "all", label: "All" },
  { key: "out", label: "Out of stock" },
  { key: "urgent", label: "Ends in 3 days" },
  { key: "soon", label: "Ends this week" },
  { key: "slow", label: "Not selling" },
];

const describeStock = (row: StockPlanRow) => {
  if (row.stock <= 0) return row.waiting > 0 ? `${row.waiting} buyer(s) are waiting for it` : "Nothing left to sell";
  if (row.daysLeft === null) return "No sale in the last 30 days";
  if (row.daysLeft === 0) return "Can finish today";
  if (row.daysLeft > 90) return "Lasts more than 3 months";
  return `Lasts about ${row.daysLeft} day${row.daysLeft === 1 ? "" : "s"}`;
};

interface StockPlanTabProps {
  companyId: string;
  /** Changes when stock or supplier orders changed elsewhere on the page */
  refreshKey: number;
  onCreateOrder: (order: Partial<SupplierOrder>) => void;
}

const StockPlanTab = ({ companyId, refreshKey, onCreateOrder }: StockPlanTabProps) => {
  const toast = useToast();
  const [filter, setFilter] = useState("to_order");
  const [coverDays, setCoverDays] = useState(15);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [selected, setSelected] = useState<Record<string, StockPlanRow>>({});
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const res = await axios.get(`/inventory/${companyId}/plan`, { params: { status: filter, coverDays, search, page, limit: 20 } });
      if (current === requestId.current) setData(res.data.data);
    } catch {
      if (current === requestId.current) setFailed(true);
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [companyId, coverDays, filter, page, search]);

  useEffect(() => {
    void load();
  }, [load, refreshKey, retry]);

  // Suggested quantities depend on these, so an old selection would be misleading
  useEffect(() => setSelected({}), [coverDays, refreshKey]);

  const startOrder = (rows: StockPlanRow[]) => {
    if (rows.length === 0) return;
    onCreateOrder({
      supplier: rows.find((row) => row.lastSupplier)?.lastSupplier || { name: "", phone: "" },
      items: rows.map((row) => ({
        product: row.productId,
        productName: row.name,
        skuKey: row.skuKey,
        variant: row.variant || undefined,
        quantity: Math.max(1, row.suggestedQuantity),
        costPrice: row.lastCostPrice,
      })),
    });
  };

  const orderAllSuggested = async () => {
    setPreparing(true);
    try {
      const res = await axios.get(`/inventory/${companyId}/plan`, { params: { status: "to_order", coverDays, limit: 100 } });
      startOrder(res.data.data.items);
    } catch (error: any) {
      toast({ title: "Could not prepare the order", description: getErrorMessage(error), status: "error", duration: 3500, isClosable: true });
    } finally {
      setPreparing(false);
    }
  };

  const rows: StockPlanRow[] = data?.items || [];
  const summary = data?.summary || {};
  const chosen = Object.values(selected);
  const isFirstLoad = loading && !data;

  return (
    <Box>
      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 2.5, md: 4 }} mb={{ base: 3, md: 5 }}>
        <MerchantStatCard label="Out of stock" value={summary.out || 0} variant="panel" icon={FiXCircle} iconColor={dashboardPalette.danger} iconBg="rgba(239, 68, 68, 0.12)" isLoading={isFirstLoad} />
        <MerchantStatCard label="Ends in 3 days" value={summary.urgent || 0} variant="panel" icon={FiAlertTriangle} iconColor={dashboardPalette.warning} iconBg="rgba(245, 158, 11, 0.14)" isLoading={isFirstLoad} />
        <MerchantStatCard label="Ends this week" value={summary.soon || 0} variant="panel" icon={FiClock} iconColor={dashboardPalette.accentStrong} iconBg="rgba(59, 130, 246, 0.12)" isLoading={isFirstLoad} />
        <MerchantStatCard label="Money in unsold stock" value={formatRupees(summary.stuckValue || 0)} variant="panel" icon={FiShoppingBag} iconColor={dashboardPalette.info} iconBg="rgba(139, 92, 246, 0.12)" isLoading={isFirstLoad} />
      </SimpleGrid>

      <MerchantPanel p={{ base: 3, md: 5 }}>
        <Flex gap={3} direction={{ base: "column", md: "row" }} mb={3}>
          <Input aria-label="Search product" placeholder="Search product or size" value={searchText} onChange={(e) => setSearchText(e.target.value)} flex={{ md: 1 }} />
          <Select
            aria-label="Order stock for"
            w={{ base: "full", md: "220px" }}
            value={coverDays}
            onChange={(e) => {
              setCoverDays(Number(e.target.value));
              setPage(1);
            }}
          >
            {[7, 15, 30, 45].map((days) => (
              <option key={days} value={days}>
                Order stock for {days} days
              </option>
            ))}
          </Select>
        </Flex>
        <HStack spacing={2} overflowX="auto" pb={2} mb={2}>
          {FILTERS.map((item) => (
            <Button
              key={item.key}
              size="sm"
              flexShrink={0}
              {...(filter === item.key ? merchantPrimaryButtonProps : merchantGhostButtonProps)}
              aria-pressed={filter === item.key}
              onClick={() => {
                setFilter(item.key);
                setPage(1);
              }}
            >
              {item.label}
              {item.key === "to_order" && summary.toOrder ? ` (${summary.toOrder})` : ""}
            </Button>
          ))}
        </HStack>

        {(chosen.length > 0 || summary.toOrder > 0) && (
          <Flex gap={2} mb={3} wrap="wrap">
            {chosen.length > 0 ? (
              <>
                <Button {...merchantPrimaryButtonProps} size="sm" onClick={() => startOrder(chosen)}>
                  Order selected ({chosen.length})
                </Button>
                <Button {...merchantGhostButtonProps} size="sm" onClick={() => setSelected({})}>
                  Clear
                </Button>
              </>
            ) : (
              <Button {...merchantPrimaryButtonProps} size="sm" isLoading={preparing} onClick={orderAllSuggested}>
                Prepare order for all {Math.min(100, summary.toOrder)} suggested
              </Button>
            )}
          </Flex>
        )}

        {failed ? (
          <LoadError onRetry={() => setRetry((count) => count + 1)} />
        ) : isFirstLoad ? (
          <VStack align="stretch" spacing={3}>
            {[1, 2, 3, 4].map((item) => (
              <Skeleton key={item} h="92px" borderRadius="xl" />
            ))}
          </VStack>
        ) : rows.length === 0 ? (
          <Box textAlign="center" py={10}>
            <Text fontWeight="800">{filter === "to_order" && !search ? "Nothing to order right now" : "No product found"}</Text>
            <Text fontSize="sm" color="var(--color-text-muted)" mt={1}>
              {filter === "to_order" && !search
                ? "Your stock is enough for the days you chose."
                : "Try another filter or search word."}
            </Text>
          </Box>
        ) : (
          <VStack align="stretch" spacing={2.5} opacity={loading ? 0.6 : 1}>
            {rows.map((row) => {
              const key = rowKey(row);
              return (
                <Flex key={key} data-testid="stock-row" gap={3} align="center" border="1px solid" borderColor="var(--merchant-border)" borderRadius="xl" p={3}>
                  <Checkbox
                    aria-label={`Select ${row.name} ${row.variantLabel || ""}`}
                    isChecked={Boolean(selected[key])}
                    onChange={(e) =>
                      setSelected((current) => {
                        const next = { ...current };
                        if (e.target.checked) next[key] = row;
                        else delete next[key];
                        return next;
                      })
                    }
                  />
                  <Image src={row.image || "/images/no-photo.svg"} fallbackSrc="/images/no-photo.svg" alt="" boxSize={{ base: "44px", md: "56px" }} objectFit="cover" borderRadius="lg" flexShrink={0} />
                  <Flex flex={1} minW={0} direction={{ base: "column", md: "row" }} align={{ base: "stretch", md: "center" }} gap={{ base: 1.5, md: 4 }}>
                    <Box flex={1} minW={0}>
                      <Text fontWeight="700" fontSize="sm" noOfLines={2}>
                        {row.name}
                        {row.variantLabel ? ` (${row.variantLabel})` : ""}
                      </Text>
                      <HStack spacing={2} mt={1} flexWrap="wrap">
                        <MerchantBadge tone={STATUS[row.status].tone} px={2} py={0.5} fontSize="10px">
                          {STATUS[row.status].label}
                        </MerchantBadge>
                        <Text fontSize="xs" color="var(--color-text-muted)">
                          {describeStock(row)}
                        </Text>
                      </HStack>
                    </Box>
                    <HStack spacing={4} fontSize="xs" color="var(--color-text-muted)" flexShrink={0}>
                      <Text>
                        Stock <b>{row.stock}</b>
                      </Text>
                      <Text>
                        Sold 30 days <b>{row.sold30}</b>
                      </Text>
                      {row.onOrder > 0 && (
                        <Text>
                          Coming <b>{row.onOrder}</b>
                        </Text>
                      )}
                    </HStack>
                    <Text fontSize="sm" fontWeight="800" minW={{ md: "92px" }} textAlign={{ md: "right" }} color={row.suggestedQuantity > 0 ? "var(--color-primary)" : "var(--color-text-muted)"}>
                      {row.suggestedQuantity > 0 ? `Order ${row.suggestedQuantity}` : "No need"}
                    </Text>
                  </Flex>
                </Flex>
              );
            })}
          </VStack>
        )}

        {data?.totalPages > 1 && (
          <Flex justify="center" align="center" gap={3} mt={4}>
            <Button {...merchantGhostButtonProps} size="sm" isDisabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Text fontSize="sm">
              {page} / {data.totalPages}
            </Text>
            <Button {...merchantGhostButtonProps} size="sm" isDisabled={page >= data.totalPages || loading} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </Flex>
        )}
        <Text mt={4} fontSize="xs" color="var(--color-text-muted)">
          Based on your last 7 and 30 days of app orders and khata sales. Festivals and seasons are not counted, so change the quantity if you expect more.
        </Text>
      </MerchantPanel>
    </Box>
  );
};

export default StockPlanTab;

import {
  Badge,
  Box,
  Button,
  Center,
  Circle,
  Flex,
  Grid,
  Heading,
  Icon,
  Image,
  Input,
  Select,
  Spinner,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { format } from "date-fns";
import { observer } from "mobx-react-lite";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaRupeeSign } from "react-icons/fa";
import { FiCheckCircle, FiChevronRight, FiClipboard, FiClock, FiCreditCard, FiDollarSign, FiMapPin, FiPackage, FiTruck } from "react-icons/fi";
import { dashboardPalette } from "../../../../layouts/dashboardLayout/dashboardPalette";
import stores from "../../../../store/stores";
import {
  COMPANY_ORDER_FILTER_TABS,
  COMPANY_ORDER_STATUS_QUERY_MAP,
  getOrderStatusMeta,
} from "../../../../utils/orderStatus";
import DashboardMetricCard from "../../common/DashboardCard/DashboardMetricCard";
import OrderDrawer from "./OrderDrawer";

const formatCurrency = (amount: any) => {
  const numericAmount = Number(amount || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericAmount);
};



const OrderCard = ({ order, onClick, bg, borderColor, textColor, textMuted, getStatusMeta }: any) => {
  const itemChipBg = useColorModeValue("gray.100", "gray.700");
  const meta = getStatusMeta(order.orderStatus);
  const initials = (order.user?.name || "U K").split(" ").map((n: string) => n[0]).slice(0, 2).join("");

  const addressStr = [
    order.shippingAddress?.city,
    order.shippingAddress?.state,
    order.shippingAddress?.postalCode,
  ].filter(Boolean).join(", ") || "Location hidden";

  return (
    <Box
      as="button"
      w="full"
      onClick={onClick}
      borderRadius={{ base: "2xl", sm: "3xl" }}
      border={{ base: "1px solid", sm: "1px solid" }}
      borderColor={borderColor}
      bg={bg}
      p={4}
      textAlign="left"
      boxShadow={{ base: "none", sm: "sm" }}
      transition="all 0.2s"
      _active={{ transform: "scale(0.985)" }}
      _hover={{ transform: "translateY(-2px)", boxShadow: "md" }}
      display="block"
    >
      <Flex align="start" justify="space-between" gap={3}>
        <Flex minW={0} align="center" gap={3}>
          <Flex h={11} w={11} flexShrink={0} align="center" justify="center" borderRadius="2xl" bg="blue.500" color="white" fontSize="sm" fontWeight="bold" boxShadow={{ base: "none", sm: "sm" }}>
            {initials}
          </Flex>
          <Box minW={0}>
            <Text isTruncated fontFamily="heading" fontSize="15px" fontWeight="semibold" color={textColor}>
              {order.user?.name || "Unknown"}
            </Text>
            <Text mt={0.5} isTruncated maxW={{base:"140px",md:"100%"}} fontSize="xs" color={textMuted}>
              {order.orderId} · {order.createdAt ? format(new Date(order.createdAt), "MMM d, yyyy") : ""}
            </Text>
          </Box>
        </Flex>
        <Badge colorScheme={meta.colorScheme} borderRadius="full" px={2.5} py={1} fontSize="11px" fontWeight="semibold" display="inline-flex" alignItems="center" gap={1.5} textTransform="capitalize">
          <Circle size={1.5} bg={meta.dot} />
          {meta.label}
        </Badge>
      </Flex>

      <Flex mt={2} align="center" justify="space-between" gap={2} fontSize="xs" color={textMuted}>
        <Flex align="center" gap={2} minW={0}>
          <Icon as={FiMapPin} boxSize={3.5} flexShrink={0} />
          <Text isTruncated>{order.fulfillmentMode === "pickup" ? "Store Pickup" : addressStr}</Text>
        </Flex>
        {order.deliverySlot?.label && (
          <Badge colorScheme={order.fulfillmentMode === "pickup" ? "purple" : "blue"} borderRadius="full" fontSize="10px" px={2} flexShrink={0}>
            {order.deliverySlot.label}
          </Badge>
        )}
      </Flex>

      <Flex mt={1} align="flex-end" justify="space-between" gap={3} borderTop="1px dashed" borderColor={borderColor} pt={3}>
        <Flex align="center" gap={2.5} fontSize="xs" minW={0} flex={1}>
          {order.items?.[0]?.productImage ? (
            <Image
              src={order.items[0].productImage}
              alt={order.items[0].productName || "Product"}
              boxSize="32px"
              borderRadius="lg"
              objectFit="cover"
              flexShrink={0}
              border="1px solid"
              borderColor={borderColor}
            />
          ) : (
            <Flex
              boxSize="32px"
              borderRadius="lg"
              bg={itemChipBg}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={FiPackage} boxSize={3.5} color={textMuted} />
            </Flex>
          )}
          <Box minW={0} flex={1}>
            <Text fontWeight="semibold" color={textColor} noOfLines={1}>
              {order.items?.[0]?.productName || order.items?.[0]?.product?.name || "Order Item"}
            </Text>
            <Text fontSize="11px" color={textMuted}>
              {order.items?.length || 0} {order.items?.length === 1 ? "item" : "items"} ·{" "}
              {order.paymentMethod || "COD"}
            </Text>
          </Box>
        </Flex>
        <Flex align="center" gap={1} flexShrink={0}>
          <Text fontFamily="heading" fontSize="lg" fontWeight="bold" letterSpacing="tight" color={textColor}>
            {formatCurrency(order.quote?.price?.value || order.total)}
          </Text>
          <Icon as={FiChevronRight} boxSize={4} color={textMuted} transition="transform 0.2s" _groupHover={{ transform: "translateX(2px)" }} />
        </Flex>
      </Flex>
    </Box>
  );
};

const OrdersTab = observer(() => {
  const bg = useColorModeValue("white", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const textColor = useColorModeValue("gray.900", "white");
  const textMuted = useColorModeValue("gray.500", "gray.400");
  const mutedBg = useColorModeValue("gray.100", "gray.700");
  const tableHeadBg = useColorModeValue("gray.50", "gray.800");
  const tableRowHoverBg = useColorModeValue("gray.50", "gray.700");

  const { orderStore, auth } = stores;
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [hasOrderChanges, setHasOrderChanges] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();

  const companyId = auth.user?.company?._id || auth.user?.company;

  const fetchOrders = useCallback(async () => {
    if (!companyId) return;
    try {
      await orderStore.fetchCompanyOrders(companyId);
    } catch (error: any) {
      toast({
        title: "Error fetching orders",
        status: "error",
      });
    }
  }, [companyId, toast, orderStore]);

  useEffect(() => {
    if (auth.token && companyId) {
      fetchOrders();
    }
  }, [fetchOrders, auth.token, companyId]);

  const handleSearchChange = (e: any) => {
    orderStore.setFilter("search", e.target.value);
  };

  const handleTabChange = (key: string) => {
    orderStore.setFilter("status", key === "all" ? "" : COMPANY_ORDER_STATUS_QUERY_MAP[key].join(","));
  };

  const handleDateChange = (field: "startDate" | "endDate", value: string) => {
    orderStore.setFilter("date", {
      ...(orderStore.filters.date || { startDate: null, endDate: null }),
      [field]: value || null,
    });
  };

  const handleClearDateFilter = () => {
    orderStore.setFilter("date", { startDate: null, endDate: null });
  };

  const filterDebounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePageChange = async (nextPage: number) => {
    if (!companyId) return;

    if (filterDebounceTimerRef.current) {
      clearTimeout(filterDebounceTimerRef.current);
      filterDebounceTimerRef.current = null;
    }

    const safePage = Math.max(1, Math.min(nextPage, orderStore.pagination.totalPages || 1));
    if (safePage === orderStore.pagination.page) {
      return;
    }

    orderStore.setPage(safePage);
    try {
      await orderStore.fetchCompanyOrders(companyId);
    } catch (error: any) {
      toast({
        title: "Error fetching orders",
        status: "error",
      });
    }
  };

  const isMounted = React.useRef(false);
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    filterDebounceTimerRef.current = setTimeout(() => {
      if (companyId) fetchOrders();
    }, 800);
    return () => {
      if (filterDebounceTimerRef.current) {
        clearTimeout(filterDebounceTimerRef.current);
        filterDebounceTimerRef.current = null;
      }
    };
  }, [
    orderStore.filters.search,
    orderStore.filters.status,
    orderStore.filters.date?.startDate,
    orderStore.filters.date?.endDate,
    companyId,
    fetchOrders,
  ]);

  const metrics = useMemo(() => {
    const total = orderStore.statusCounts.all || 0;
    const pending =
      Number(orderStore.statusCounts.created || 0) +
      Number(orderStore.statusCounts.processing || 0);
    const inTransit = Number(orderStore.statusCounts.shipped || 0);
    const delivered = Number(orderStore.statusCounts.delivered || 0);
    const revenue = Number(orderStore.summary?.revenueTotal || 0);

    return { total, pending, inTransit, delivered, revenue };
  }, [orderStore.statusCounts, orderStore.summary]);

  const counts = useMemo(() => {
    return {
      all: Number(orderStore.statusCounts.all || 0),
      created: Number(orderStore.statusCounts.created || 0),
      processing: Number(orderStore.statusCounts.processing || 0),
      shipped: Number(orderStore.statusCounts.shipped || 0),
      delivered: Number(orderStore.statusCounts.delivered || 0),
      cancelled: Number(orderStore.statusCounts.cancelled || 0),
    };
  }, [orderStore.statusCounts]);

  const currentPage = Number(orderStore.pagination.page || 1);
  const totalPages = Number(orderStore.pagination.totalPages || 1);
  const totalOrders = Number(orderStore.pagination.total || 0);

  const handleRowClick = (row: any) => {
    setSelectedOrderId(row._id || row.orderId);
    setHasOrderChanges(false);
    onOpen();
  };

  const handleCloseDrawer = () => {
    onClose();
    setSelectedOrderId(null);
    if (hasOrderChanges) {
      fetchOrders();
      setHasOrderChanges(false);
    }
  };

  const selectedOrder = orderStore.companyOrders.find(
    (o: any) => o._id === selectedOrderId || o.orderId === selectedOrderId
  );

  const currentStatusTab =
    COMPANY_ORDER_FILTER_TABS.find((tab) => {
      if (tab.key === "all") {
        return !orderStore.filters.status;
      }

      return orderStore.filters.status === COMPANY_ORDER_STATUS_QUERY_MAP[tab.key].join(",");
    })?.key || "all";

  return (
    <Box fontFamily="body">
      <Box
        mx="auto"
        px={{ base: 3, sm: 4, md: 5 }}
        pb={{ base: 4, md: 6 }}
        pt={{ base: 2, md: 3 }}
      >
        <Box
          mb={{ base: 3, sm: 4 }}
          borderRadius={{ base: "xl", sm: "20px" }}
          border="1px solid"
          borderColor={borderColor}
          bg={cardBg}
          px={{ base: 3, md: 5 }}
          py={{ base: 2.5, md: 4 }}
          boxShadow={{ base: "none", sm: "sm" }}
        >
  <Flex
    direction={{ base: "column", sm: "row" }}
    align={{ sm: "center" }}
    justify={{ sm: "space-between" }}
    gap={{ base: 3, sm: 4 }}
  >
    <Box minW={0} w="full">
      {/* Top Meta Row: Badge + Mobile Revenue */}
      <Flex justify="space-between" align="center" mb={{ sm: 2 }}>
        <Badge
          display="inline-flex"
          alignItems="center"
          gap={1.5}
          borderRadius="full"
          bg="green.100"
          color="green.700"
          px={2.5}
          py={{base:0.5,md:1}}
          fontSize={{base:"10px",md:"11px"}}
          fontWeight="semibold"
          textTransform="none"
        >
          <Circle size={1.5} bg="green.600" />
          Live
        </Badge>

        {/* 📱 MOBILE ONLY: Revenue sits top right to save vertical space */}
        <Box display={{ base: "block", sm: "none" }} textAlign="right">
          <Text fontSize="10px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color={textMuted}>
            Revenue
          </Text>
          <Text fontFamily="heading" fontSize="md" fontWeight="bold" letterSpacing="tight" color={textColor}>
            {formatCurrency(metrics.revenue)}
          </Text>
        </Box>
      </Flex>

      <Heading
        fontFamily="heading"
        fontSize={{ sm: "2xl" }}
        fontWeight="bold"
        letterSpacing="tight"
        color={textColor}
      >
        Good day, Merchant 👋
      </Heading>
      <Text mt={{md:1}} fontSize={{ base: "xs", sm: "md" }} color={textMuted}>
        You have <Text as="span" fontWeight="semibold" color={textColor}>{metrics.pending}</Text> placed orders awaiting processing.
      </Text>
    </Box>

    {/* 💻 DESKTOP ONLY: Preserves your original boxed design */}
    <Flex display={{ base: "none", sm: "flex" }} align="center" gap={2} shrink={0}>
      <Box borderRadius="2xl" bg={mutedBg} px={4} py={3} minW="120px" textAlign="right">
        <Text fontSize="10px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color={textMuted}>
          Revenue
        </Text>
        <Text fontFamily="heading" fontSize="lg" fontWeight="bold" letterSpacing="tight" color={textColor}>
          {formatCurrency(metrics.revenue)}
        </Text>
      </Box>
    </Flex>
  </Flex>
</Box>

        {/* Stat grid using common DashboardMetricCard */}
        <Grid templateColumns={{ base: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }} gap={{ base: 2, sm: 4 }} mb={{ base: 5, sm: 6 }}>
          <DashboardMetricCard
            label="Total"
            value={metrics.total}
            icon={FiClipboard}
            iconColor={dashboardPalette.accentStrong}
            iconBg="rgba(59, 130, 246, 0.12)"
            delta="All time"
            variant="panel"
          />
          <DashboardMetricCard
            label="Placed"
            value={metrics.pending}
            icon={FiClock}
            iconColor={dashboardPalette.warning}
            iconBg="rgba(245, 158, 11, 0.14)"
            delta="Needs action"
            variant="panel"
          />
          <DashboardMetricCard
            label="In transit"
            value={metrics.inTransit}
            icon={FiTruck}
            iconColor={dashboardPalette.danger}
            iconBg="rgba(239, 107, 107, 0.14)"
            delta="On the way"
            variant="panel"
          />
          <DashboardMetricCard
            label="Delivered"
            value={metrics.delivered}
            icon={FiCheckCircle}
            iconColor={dashboardPalette.success}
            iconBg="rgba(70, 201, 139, 0.14)"
            delta="Completed"
            variant="panel"
          />
        </Grid>

        {/* Search + Filters */}
        <Box mb={4}>
          <Flex align="center" gap={2} mb={3}>
            <Input
              value={orderStore.filters.search || ""}
              onChange={handleSearchChange}
              placeholder="Search order ID, customer, address…"
              flex={1}
              borderRadius="2xl"
              bg={cardBg}
              borderColor={borderColor}
              h={{base:"38px",md:"40px"}}
              px={4}
              fontSize="sm"
              _focus={{ borderColor: "blue.400", boxShadow: "0 0 0 1px blue.400" }}
            />
          </Flex>

          <Flex
            direction={{ base: "column", md: "row" }}
            align={{ md: "center" }}
            gap={2}
            mb={3}
          >
            <Input
              type="date"
              value={orderStore.filters.date?.startDate || ""}
              onChange={(event) => handleDateChange("startDate", event.target.value)}
              borderRadius="2xl"
              bg={cardBg}
              borderColor={borderColor}
              h={{ base: "38px", md: "40px" }}
              maxW={{ md: "190px" }}
              fontSize="sm"
              color={textColor}
              _focus={{ borderColor: "blue.400", boxShadow: "0 0 0 1px blue.400" }}
            />
            <Input
              type="date"
              value={orderStore.filters.date?.endDate || ""}
              onChange={(event) => handleDateChange("endDate", event.target.value)}
              borderRadius="2xl"
              bg={cardBg}
              borderColor={borderColor}
              h={{ base: "38px", md: "40px" }}
              maxW={{ md: "190px" }}
              fontSize="sm"
              color={textColor}
              _focus={{ borderColor: "blue.400", boxShadow: "0 0 0 1px blue.400" }}
            />
            {(orderStore.filters.date?.startDate || orderStore.filters.date?.endDate) ? (
              <Button
                variant="outline"
                borderRadius="2xl"
                h={{ base: "38px", md: "40px" }}
                px={4}
                fontSize="sm"
                borderColor={borderColor}
                bg={cardBg}
                color={textMuted}
                _hover={{ bg: mutedBg, color: textColor }}
                onClick={handleClearDateFilter}
                alignSelf={{ base: "stretch", md: "auto" }}
              >
                Clear dates
              </Button>
            ) : null}
            <Select
              value={orderStore.filters.fulfillmentMode || ""}
              onChange={(e) => {
                orderStore.setFilter("fulfillmentMode", e.target.value);
                if (companyId) void orderStore.fetchCompanyOrders(companyId);
              }}
              borderRadius="2xl"
              bg={cardBg}
              borderColor={borderColor}
              h={{ base: "38px", md: "40px" }}
              maxW={{ md: "165px" }}
              fontSize="sm"
              color={textColor}
            >
              <option value="">All Modes</option>
              <option value="delivery">Home Delivery</option>
              <option value="pickup">Store Pickup</option>
            </Select>
            <Select
              value={orderStore.filters.slotId || ""}
              onChange={(e) => {
                orderStore.setFilter("slotId", e.target.value);
                if (companyId) void orderStore.fetchCompanyOrders(companyId);
              }}
              borderRadius="2xl"
              bg={cardBg}
              borderColor={borderColor}
              h={{ base: "38px", md: "40px" }}
              maxW={{ md: "175px" }}
              fontSize="sm"
              color={textColor}
            >
              <option value="">All Time Slots</option>
              <option value="morning">Morning (9-12)</option>
              <option value="afternoon">Afternoon (12-4)</option>
              <option value="evening">Evening (4-8)</option>
            </Select>
          </Flex>

          <Box mx={{ base: -4, sm: 0 }} px={{ base: 4, sm: 0 }} overflowX="auto" css={{ "&::-webkit-scrollbar": { display: "none" } }}>
            <Flex gap={2} pb={1} w="max-content">
              {COMPANY_ORDER_FILTER_TABS.map((t) => {
                const active = currentStatusTab === t.key;
                return (
                  <Flex
                    as="button"
                    key={t.key}
                    onClick={() => handleTabChange(t.key)}
                    align="center"
                    gap={2}
                    flexShrink={0}
                    borderRadius="full"
                    border="1px solid"
                    borderColor={active ? "transparent" : borderColor}
                    bg={active ? dashboardPalette.accent : cardBg}
                    color={active ? bg : textMuted}
                    px={3.5}
                    py={2}
                    fontSize="xs"
                    fontWeight="semibold"
                    transition="all 0.2s"
                    boxShadow={active ? "sm" : "none"}
                  >
                    {t.label}
                    <Badge bg={active ? "whiteAlpha.200" : mutedBg} color={active ? bg : textMuted} borderRadius="full" px={1.5} py={0.5} fontSize="10px">
                      {counts[t.key] || 0}
                    </Badge>
                  </Flex>
                );
              })}
            </Flex>
          </Box>
        </Box>

        {/* Mobile List */}
        <Grid display={{ base: "grid", lg: "none" }} templateColumns="1fr" gap={3}>
          {orderStore.isLoading ? (
            <Center py={10}><Spinner size="xl" color="var(--color-primary)" /></Center>
          ) : orderStore.companyOrders.length === 0 ? (
            <EmptyState />
          ) : (
            orderStore.companyOrders.map((o: any) => (
              <OrderCard key={o._id} order={o} onClick={() => handleRowClick(o)} bg={cardBg} borderColor={borderColor} textColor={textColor} textMuted={textMuted} getStatusMeta={getOrderStatusMeta} />
            ))
          )}
        </Grid>

        {/* Desktop Table */}
        <Box display={{ base: "none", lg: "block" }} overflow="hidden" borderRadius="3xl" border="1px solid" borderColor={borderColor} bg={cardBg} boxShadow="sm">
          {orderStore.isLoading ? (
            <Center py={20}><Spinner size="xl" color="var(--color-primary)" /></Center>
          ) : orderStore.companyOrders.length === 0 ? (
            <EmptyState />
          ) : (
            <TableContainer>
              <Table variant="unstyled">
                <Thead bg={tableHeadBg}>
                  <Tr borderBottom="1px solid" borderColor={borderColor}>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5}>Order</Th>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5}>Customer</Th>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5}>Date</Th>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5}>Items</Th>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5}>Status</Th>
                    <Th color={textMuted} fontSize="11px" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" py={3} px={5} isNumeric>Amount</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {orderStore.companyOrders.map((o: any) => {
                    const meta = getOrderStatusMeta(o.orderStatus);
                    const initials = (o.user?.name || "U K").split(" ").map((n: string) => n[0]).slice(0, 2).join("");
                    const addressStr = [
                      o.shippingAddress?.addressLine1,
                      o.shippingAddress?.city,
                      o.shippingAddress?.state,
                      o.shippingAddress?.postalCode,
                    ].filter(Boolean).join(", ") || "Location hidden";

                    return (
                      <Tr key={o._id} onClick={() => handleRowClick(o)} cursor="pointer" borderBottom="1px solid" borderColor={borderColor} transition="all 0.2s" _hover={{ bg: tableRowHoverBg }} _last={{ borderBottom: "none" }}>
                        <Td px={5} py={4}>
                          <Text fontWeight="semibold" color={textColor}>{o.orderId}</Text>
                          <Flex align="center" gap={1.5} mt={0.5}>
                            <Text fontSize="xs" color={textMuted} textTransform="capitalize">{o.paymentMethod || "COD"}</Text>
                            {o.isReplacementOrder && (
                              <Badge colorScheme="purple" borderRadius="full" fontSize="9px" px={1.5}>
                                Exchange
                              </Badge>
                            )}
                          </Flex>
                        </Td>
                        <Td px={5} py={4}>
                          <Flex align="center" gap={3}>
                            <Flex h={9} w={9} align="center" justify="center" borderRadius="xl" bg="blue.500" color="white" fontSize="xs" fontWeight="bold">
                              {initials}
                            </Flex>
                            <Box minW={0}>
                              <Text isTruncated fontWeight="medium" color={textColor}>{o.user?.name || "Unknown"}</Text>
                              <Text mt={0.5} isTruncated fontSize="xs" color={textMuted} maxW="200px">{addressStr}</Text>
                            </Box>
                          </Flex>
                        </Td>
                        <Td px={5} py={4} fontSize="sm" color={textMuted}>
                          {o.createdAt ? format(new Date(o.createdAt), "MMM d, yyyy") : ""}
                        </Td>
                        <Td px={5} py={4}>
                          <Flex align="center" gap={2.5} maxW="230px">
                            {o.items?.[0]?.productImage ? (
                              <Image
                                src={o.items[0].productImage}
                                alt={o.items[0].productName || "Product"}
                                boxSize="38px"
                                borderRadius="lg"
                                objectFit="cover"
                                flexShrink={0}
                                border="1px solid"
                                borderColor={borderColor}
                              />
                            ) : (
                              <Flex
                                boxSize="38px"
                                borderRadius="lg"
                                bg={tableRowHoverBg}
                                align="center"
                                justify="center"
                                flexShrink={0}
                              >
                                <Icon as={FiPackage} boxSize={4} color={textMuted} />
                              </Flex>
                            )}
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="semibold" color={textColor} noOfLines={1}>
                                {o.items?.[0]?.productName || o.items?.[0]?.product?.name || "Order Item"}
                              </Text>
                              <Text fontSize="xs" color={textMuted}>
                                {o.items?.length || 0} {o.items?.length === 1 ? "item" : "items"}
                                {(o.items?.length || 0) > 1 ? ` (+${o.items.length - 1} more)` : ""}
                              </Text>
                            </Box>
                          </Flex>
                        </Td>
                        <Td px={5} py={4}>
                          <Badge colorScheme={meta.colorScheme} borderRadius="full" px={2.5} py={1} fontSize="11px" fontWeight="semibold" display="inline-flex" alignItems="center" gap={1.5} textTransform="capitalize">
                            <Circle size={1.5} bg={meta.dot} />
                            {meta.label}
                          </Badge>
                        </Td>
                        <Td px={5} py={4} isNumeric>
                          <Text fontFamily="heading" fontWeight="bold" letterSpacing="tight" color={textColor}>
                            {formatCurrency(o.quote?.price?.value || o.total)}
                          </Text>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {totalPages > 1 ? (
          <Flex
            mt={4}
            align={{ base: "stretch", sm: "center" }}
            justify="space-between"
            direction={{ base: "column", sm: "row" }}
            gap={3}
          >
            <Text fontSize="sm" color={textMuted} fontWeight="medium">
              Page {currentPage} of {totalPages}
              {totalOrders > 0 ? ` - ${totalOrders} orders` : ""}
            </Text>
            <Flex gap={2} align="center" justify={{ base: "space-between", sm: "flex-end" }}>
              <Button
                variant="outline"
                borderRadius="2xl"
                borderColor={borderColor}
                bg={cardBg}
                color={textMuted}
                _hover={{ bg: mutedBg, color: textColor }}
                isDisabled={currentPage <= 1 || orderStore.isLoading}
                onClick={() => void handlePageChange(currentPage - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                borderRadius="2xl"
                borderColor={borderColor}
                bg={cardBg}
                color={textMuted}
                _hover={{ bg: mutedBg, color: textColor }}
                isDisabled={currentPage >= totalPages || orderStore.isLoading}
                onClick={() => void handlePageChange(currentPage + 1)}
              >
                Next
              </Button>
            </Flex>
          </Flex>
        ) : null}
      </Box>

      {selectedOrder ? (
        <OrderDrawer
          isOpen={isOpen}
          onClose={handleCloseDrawer}
          order={selectedOrder}
          onOrderUpdated={() => {
            setHasOrderChanges(true);
            fetchOrders();
          }}
        />
      ) : null}
    </Box>
  );
});

function EmptyState() {
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const textColor = useColorModeValue("gray.900", "white");
  const textMuted = useColorModeValue("gray.500", "gray.400");

  return (
    <Flex direction="column" align="center" justify="center" borderRadius="3xl" border="1px dashed" borderColor={borderColor} bg={useColorModeValue("gray.50", "gray.800")} px={6} py={12} textAlign="center">
      <Flex h={14} w={14} align="center" justify="center" borderRadius="2xl" bg={useColorModeValue("blue.50", "blue.900")} color="var(--color-primary)">
        <Icon as={FaRupeeSign} boxSize={6} />
      </Flex>
      <Heading mt={3} fontFamily="heading" fontSize="base" fontWeight="semibold" color={textColor}>
        No orders match your filters
      </Heading>
      <Text mt={1} maxW="xs" fontSize="sm" color={textMuted}>
        Try clearing your search or switching to another status tab.
      </Text>
    </Flex>
  );
}
export default OrdersTab;

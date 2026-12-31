"use client";

import { Box, Button, Flex, HStack, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import LoadError from "../../../component/common/LoadError/LoadError";
import { MerchantBadge, MerchantPanel, merchantGhostButtonProps, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";
import { openExternalLink } from "../../components/Dashboard/tabs/customers/utils";
import { formatRupees, getErrorMessage, getLineName, getOrderTotal, getSupplierWhatsAppLink, SupplierOrder } from "../utils/supplierOrders";
import ReceiveStockDrawer from "./ReceiveStockDrawer";

const STATUS: Record<SupplierOrder["status"], { label: string; tone: any }> = {
  draft: { label: "Draft", tone: "soft" },
  ordered: { label: "Ordered", tone: "info" },
  partially_received: { label: "Partly arrived", tone: "warning" },
  received: { label: "Arrived", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

interface SupplierOrdersTabProps {
  companyId: string;
  shopName?: string;
  refreshKey: number;
  onEdit: (order: SupplierOrder) => void;
  onStockChanged: () => void;
}

const SupplierOrdersTab = ({ companyId, shopName, refreshKey, onEdit, onStockChanged }: SupplierOrdersTabProps) => {
  const toast = useToast();
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [receiving, setReceiving] = useState<SupplierOrder | null>(null);
  const [confirmCancel, setConfirmCancel] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const res = await axios.get(`/inventory/${companyId}/purchase-orders`, { params: { status: filter, page, limit: 10 } });
      if (current === requestId.current) setData(res.data.data);
    } catch {
      if (current === requestId.current) setFailed(true);
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [companyId, filter, page]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const cancel = async (order: SupplierOrder) => {
    setCancelling(true);
    try {
      await axios.post(`/inventory/${companyId}/purchase-orders/${order._id}/cancel`);
      toast({ title: "Order cancelled", status: "info", duration: 2500, isClosable: true });
      setConfirmCancel("");
      onStockChanged();
    } catch (error: any) {
      toast({ title: "Could not cancel", description: getErrorMessage(error), status: "error", duration: 3500, isClosable: true });
    } finally {
      setCancelling(false);
    }
  };

  const orders: SupplierOrder[] = data?.orders || [];

  return (
    <MerchantPanel p={{ base: 3, md: 5 }}>
      <HStack spacing={2} mb={4}>
        {(["open", "all"] as const).map((item) => (
          <Button
            key={item}
            size="sm"
            {...(filter === item ? merchantPrimaryButtonProps : merchantGhostButtonProps)}
            aria-pressed={filter === item}
            onClick={() => {
              setFilter(item);
              setPage(1);
            }}
          >
            {item === "open" ? "Pending" : "All orders"}
          </Button>
        ))}
      </HStack>

      {failed ? (
        <LoadError onRetry={load} />
      ) : loading && !data ? (
        <VStack align="stretch" spacing={3}>
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} h="120px" borderRadius="xl" />
          ))}
        </VStack>
      ) : orders.length === 0 ? (
        <Box textAlign="center" py={10}>
          <Text fontWeight="800">No supplier order here</Text>
          <Text fontSize="sm" color="var(--color-text-muted)" mt={1}>
            Choose products in &quot;What to order&quot; and the order is prepared for you.
          </Text>
        </Box>
      ) : (
        <VStack align="stretch" spacing={3} opacity={loading ? 0.6 : 1}>
          {orders.map((order) => {
            const total = getOrderTotal(order);
            const canReceive = order.status === "ordered" || order.status === "partially_received";
            const canEdit = order.status === "draft" || order.status === "ordered";
            return (
              <Box key={order._id} data-testid="supplier-order" border="1px solid" borderColor="var(--merchant-border)" borderRadius="xl" p={{ base: 3, md: 4 }}>
                <Flex justify="space-between" gap={3} align="flex-start">
                  <Box minW={0}>
                    <Text fontWeight="800" noOfLines={1}>
                      {order.supplier.name}
                    </Text>
                    <Text fontSize="xs" color="var(--color-text-muted)">
                      {order.poNumber}
                      {order.createdAt ? ` · ${new Date(order.createdAt).toLocaleDateString("en-IN")}` : ""}
                      {order.expectedDate ? ` · needed by ${new Date(order.expectedDate).toLocaleDateString("en-IN")}` : ""}
                    </Text>
                  </Box>
                  <MerchantBadge tone={STATUS[order.status].tone} px={2.5} py={1} fontSize="10px" flexShrink={0}>
                    {STATUS[order.status].label}
                  </MerchantBadge>
                </Flex>

                <VStack align="stretch" spacing={1} mt={3} fontSize="sm">
                  {order.items.map((line) => (
                    <Flex key={String(line._id)} justify="space-between" gap={3}>
                      <Text noOfLines={1}>{getLineName(line)}</Text>
                      <Text flexShrink={0} fontWeight="700">
                        {order.status === "draft" ? line.quantity : `${line.receivedQuantity || 0} / ${line.quantity}`}
                      </Text>
                    </Flex>
                  ))}
                </VStack>
                {total > 0 && (
                  <Text mt={2} fontSize="sm" fontWeight="800">
                    Total {formatRupees(total)}
                  </Text>
                )}

                {confirmCancel === order._id ? (
                  <Flex mt={3} gap={2} align="center" wrap="wrap">
                    <Text fontSize="sm">Cancel this order?</Text>
                    <Button size="sm" colorScheme="red" isLoading={cancelling} onClick={() => cancel(order)}>
                      Yes, cancel
                    </Button>
                    <Button size="sm" {...merchantGhostButtonProps} onClick={() => setConfirmCancel("")}>
                      No
                    </Button>
                  </Flex>
                ) : (
                  (canReceive || canEdit) && (
                    <Flex mt={3} gap={2} wrap="wrap">
                      {canReceive && (
                        <Button size="sm" {...merchantPrimaryButtonProps} onClick={() => setReceiving(order)}>
                          Goods arrived
                        </Button>
                      )}
                      <Button size="sm" {...merchantGhostButtonProps} leftIcon={<FaWhatsapp />} onClick={() => openExternalLink(getSupplierWhatsAppLink(order, shopName))}>
                        Send on WhatsApp
                      </Button>
                      {canEdit && (
                        <Button size="sm" {...merchantGhostButtonProps} onClick={() => onEdit(order)}>
                          Edit
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" colorScheme="red" onClick={() => setConfirmCancel(order._id)}>
                        Cancel
                      </Button>
                    </Flex>
                  )
                )}
              </Box>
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

      <ReceiveStockDrawer
        order={receiving}
        companyId={companyId}
        onClose={() => setReceiving(null)}
        onReceived={() => {
          setReceiving(null);
          onStockChanged();
        }}
      />
    </MerchantPanel>
  );
};

export default SupplierOrdersTab;

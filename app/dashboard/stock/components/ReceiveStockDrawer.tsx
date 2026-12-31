"use client";

import { Box, Button, Flex, Input, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { FiPackage } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import { merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";
import { getErrorMessage, getLineName, newReceiptId, SupplierOrder } from "../utils/supplierOrders";

interface ReceiveStockDrawerProps {
  order: SupplierOrder | null;
  onClose: () => void;
  companyId: string;
  onReceived: () => void;
}

const ReceiveStockDrawer = ({ order, onClose, companyId, onReceived }: ReceiveStockDrawerProps) => {
  const toast = useToast({ position: "top" });
  const receiptId = useRef("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const lines = (order?.items || [])
    .map((line) => ({ ...line, left: line.quantity - Number(line.receivedQuantity || 0) }))
    .filter((line) => line.left > 0);

  useEffect(() => {
    if (!order) return;
    // Kept while the drawer is open, so pressing the button again after a network error is safe
    receiptId.current = newReceiptId();
    setQuantities(
      Object.fromEntries(order.items.map((line) => [String(line._id), String(line.quantity - Number(line.receivedQuantity || 0))]))
    );
  }, [order]);

  const save = async () => {
    if (!order || saving) return;
    const items = lines
      .map((line) => ({ line: String(line._id), quantity: Number(quantities[String(line._id)] || 0), left: line.left, name: getLineName(line) }))
      .filter((item) => item.quantity !== 0);
    const wrong = items.find((item) => !Number.isInteger(item.quantity) || item.quantity < 0 || item.quantity > item.left);
    if (wrong || items.length === 0) {
      toast({
        title: wrong ? `${wrong.name}: enter a number from 0 to ${wrong.left}` : "Enter how many pieces arrived",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }
    setSaving(true);
    try {
      const { data } = await axios.post(`/inventory/${companyId}/purchase-orders/${order._id}/receive`, {
        receiptId: receiptId.current,
        items: items.map(({ line, quantity }) => ({ line, quantity })),
      });
      const skipped = data?.data?.skipped?.length > 0;
      toast({
        title: skipped ? data.message : "Stock updated",
        status: skipped ? "warning" : "success",
        duration: skipped ? 6000 : 2500,
        isClosable: true,
      });
      onReceived();
    } catch (error: any) {
      // A refused delivery was not saved, so the next try is a new one. After a server error it may have been.
      if (error?.response?.status < 500) receiptId.current = newReceiptId();
      toast({ title: "Could not update the stock", description: getErrorMessage(error), status: "error", duration: 4000, isClosable: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomDrawer
      open={Boolean(order)}
      close={onClose}
      icon={FiPackage}
      title="Goods arrived"
      subtitle={order ? `${order.poNumber} · ${order.supplier.name}` : ""}
      width={{ base: "100%", md: "480px" }}
      footer={
        <Button {...merchantPrimaryButtonProps} w="full" isLoading={saving} onClick={save}>
          Add to stock
        </Button>
      }
    >
      <VStack align="stretch" spacing={2.5} p={{ base: 1, md: 2 }}>
        <Text fontSize="sm" color="var(--color-text-muted)">
          Write how many pieces really came. The rest stays pending.
        </Text>
        {lines.map((line) => (
          <Flex key={String(line._id)} align="center" justify="space-between" gap={3} border="1px solid" borderColor="var(--color-border)" borderRadius="xl" p={3}>
            <Box minW={0}>
              <Text fontSize="sm" fontWeight="700" noOfLines={2}>
                {getLineName(line)}
              </Text>
              <Text fontSize="xs" color="var(--color-text-muted)">
                {line.left} pending of {line.quantity}
              </Text>
            </Box>
            <Input
              type="number"
              aria-label={`Arrived: ${getLineName(line)}`}
              min={0}
              max={line.left}
              step={1}
              w="96px"
              flexShrink={0}
              value={quantities[String(line._id)] ?? ""}
              onChange={(e) => setQuantities((current) => ({ ...current, [String(line._id)]: e.target.value }))}
            />
          </Flex>
        ))}
      </VStack>
    </CustomDrawer>
  );
};

export default ReceiveStockDrawer;

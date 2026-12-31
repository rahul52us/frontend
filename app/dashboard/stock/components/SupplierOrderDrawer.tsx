"use client";

import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Text,
  Textarea,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useState } from "react";
import { FiClipboard, FiTrash2 } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import { merchantGhostButtonProps, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";
import {
  formatRupees,
  getErrorMessage,
  getLineName,
  getOrderTotal,
  rowKey,
  SupplierOrder,
  SupplierOrderLine,
} from "../utils/supplierOrders";

interface SupplierOrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: string;
  /** Lines and supplier the drawer starts with; an `_id` means an existing order is edited */
  initial: Partial<SupplierOrder> | null;
  onSaved: (order: SupplierOrder) => void;
}

const SupplierOrderDrawer = ({ isOpen, onClose, companyId, initial, onSaved }: SupplierOrderDrawerProps) => {
  const toast = useToast({ position: "top" });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [lines, setLines] = useState<(Omit<SupplierOrderLine, "quantity" | "costPrice"> & { quantity: string; costPrice: string })[]>([]);
  const [saving, setSaving] = useState<"" | "draft" | "ordered">("");

  useEffect(() => {
    if (!isOpen || !initial) return;
    setName(initial.supplier?.name || "");
    setPhone(initial.supplier?.phone || "");
    setNotes(initial.notes || "");
    setExpectedDate(initial.expectedDate ? String(initial.expectedDate).slice(0, 10) : "");
    setLines(
      (initial.items || []).map((line) => ({
        ...line,
        quantity: String(line.quantity || 1),
        costPrice: line.costPrice ? String(line.costPrice) : "",
      }))
    );
  }, [initial, isOpen]);

  const updateLine = (index: number, change: { quantity?: string; costPrice?: string }) =>
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...change } : line)));

  const numericLines = lines.map((line) => ({ ...line, quantity: Number(line.quantity), costPrice: Number(line.costPrice || 0) }));

  const save = async (status: "draft" | "ordered") => {
    const problem = !name.trim()
      ? "Enter the supplier's name"
      : phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())
      ? "Enter a valid 10-digit supplier mobile number"
      : numericLines.length === 0
      ? "Add at least one product"
      : numericLines.some((line) => !Number.isInteger(line.quantity) || line.quantity < 1)
      ? "Quantity must be a whole number, 1 or more"
      : numericLines.some((line) => !Number.isFinite(line.costPrice) || line.costPrice < 0)
      ? "Buying price is not valid"
      : "";
    if (problem) {
      toast({ title: problem, status: "warning", duration: 2500, isClosable: true });
      return;
    }
    setSaving(status);
    try {
      const payload = {
        supplier: { name: name.trim(), phone: phone.trim() },
        items: numericLines.map((line) => ({
          product: line.product,
          skuKey: line.skuKey,
          quantity: line.quantity,
          costPrice: line.costPrice,
        })),
        notes: notes.trim(),
        expectedDate: expectedDate || null,
        status,
      };
      const url = `/inventory/${companyId}/purchase-orders`;
      const { data } = initial?._id ? await axios.put(`${url}/${initial._id}`, payload) : await axios.post(url, payload);
      toast({ title: status === "ordered" ? "Order ready to send" : "Draft saved", status: "success", duration: 2500, isClosable: true });
      onSaved(data.data);
    } catch (error: any) {
      toast({ title: "Could not save the order", description: getErrorMessage(error), status: "error", duration: 4000, isClosable: true });
    } finally {
      setSaving("");
    }
  };

  return (
    <CustomDrawer
      open={isOpen}
      close={onClose}
      icon={FiClipboard}
      title={initial?._id ? `Edit ${initial.poNumber || "order"}` : "New supplier order"}
      subtitle="Check the quantities before you send it"
      width={{ base: "100%", md: "560px" }}
      footer={
        <Flex w="full" gap={2}>
          <Button {...merchantGhostButtonProps} flex={1} isLoading={saving === "draft"} isDisabled={Boolean(saving)} onClick={() => save("draft")}>
            Save draft
          </Button>
          <Button {...merchantPrimaryButtonProps} flex={1} isLoading={saving === "ordered"} isDisabled={Boolean(saving)} onClick={() => save("ordered")}>
            Mark as ordered
          </Button>
        </Flex>
      }
    >
      <VStack align="stretch" spacing={4} p={{ base: 1, md: 2 }}>
        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
          <FormControl isRequired>
            <FormLabel fontSize="sm">Supplier name</FormLabel>
            <Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sharma Traders" />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Mobile number (for WhatsApp)</FormLabel>
            <Input
              value={phone}
              inputMode="numeric"
              maxLength={10}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10 digits"
            />
          </FormControl>
        </SimpleGrid>

        <VStack align="stretch" spacing={2.5}>
          {lines.map((line, index) => (
            <Box key={rowKey(line)} border="1px solid" borderColor="var(--color-border)" borderRadius="xl" p={3}>
              <HStack justify="space-between" mb={2}>
                <Text fontSize="sm" fontWeight="700" noOfLines={2}>
                  {getLineName(line as any)}
                </Text>
                <IconButton
                  aria-label={`Remove ${line.productName}`}
                  icon={<FiTrash2 />}
                  size="sm"
                  variant="ghost"
                  colorScheme="red"
                  onClick={() => setLines((current) => current.filter((_, i) => i !== index))}
                />
              </HStack>
              <SimpleGrid columns={2} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="xs">Quantity</FormLabel>
                  <Input type="number" min={1} step={1} value={line.quantity} onChange={(e) => updateLine(index, { quantity: e.target.value })} />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="xs">Buying price each (₹)</FormLabel>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Optional"
                    value={line.costPrice}
                    onChange={(e) => updateLine(index, { costPrice: e.target.value })}
                  />
                </FormControl>
              </SimpleGrid>
            </Box>
          ))}
        </VStack>

        <Flex justify="space-between" fontWeight="800">
          <Text>Estimated total</Text>
          <Text>{formatRupees(getOrderTotal({ items: numericLines as any }))}</Text>
        </Flex>

        <FormControl>
          <FormLabel fontSize="sm">Needed by</FormLabel>
          <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
        </FormControl>
        <FormControl>
          <FormLabel fontSize="sm">Note for the supplier</FormLabel>
          <Textarea value={notes} maxLength={500} rows={2} onChange={(e) => setNotes(e.target.value)} />
        </FormControl>
      </VStack>
    </CustomDrawer>
  );
};

export default SupplierOrderDrawer;

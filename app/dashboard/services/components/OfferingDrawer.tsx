"use client";

import { Button, Flex, FormControl, FormHelperText, FormLabel, IconButton, Input, Select, SimpleGrid, Switch, Text, Textarea, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useState } from "react";
import { FiTool, FiX } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import { formatMinutes, formatRupees, getErrorMessage, SERVICE_CATEGORIES } from "../../../utils/serviceBooking";
import { merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

type Part = { product: string; skuKey: string; quantity: number; title: string };
const EMPTY = {
  category: "electrician", name: "", description: "", priceType: "fixed", price: "", durationMinutes: 60, guaranteeDays: "7", reminderMonths: 0, isActive: true,
};

const OfferingDrawer = ({ companyId, offering, onClose, onSaved }: { companyId: string; offering: any | null; onClose: () => void; onSaved: () => void }) => {
  const toast = useToast({ position: "top" });
  const [form, setForm] = useState<any>(EMPTY);
  const [parts, setParts] = useState<Part[]>([]);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!offering) return;
    setSearch("");
    setFound([]);
    if (!offering._id) {
      setForm(EMPTY);
      setParts([]);
      return;
    }
    setForm({ ...EMPTY, ...offering, price: String(offering.price), guaranteeDays: String(offering.guaranteeDays) });
    setParts((offering.parts || []).filter((part: any) => part.product?._id).map((part: any) => ({
      product: part.product._id, skuKey: part.skuKey || "", quantity: part.quantity, title: `${part.product.name}${part.skuKey ? ` (${part.skuKey.split("|").map((item: string) => item.split(":")[1]).join(", ").toUpperCase()})` : ""}`,
    })));
  }, [offering]);

  useEffect(() => {
    if (search.trim().length < 2) {
      setFound([]);
      return;
    }
    let isLive = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get(`/services/shop/${companyId}/products`, { params: { search: search.trim() } });
        if (isLive) setFound(data.data);
      } catch {
        if (isLive) setFound([]);
      }
    }, 300);
    return () => {
      isLive = false;
      clearTimeout(timer);
    };
  }, [search, companyId]);

  const set = (key: string) => (event: any) => setForm((current: any) => ({ ...current, [key]: event.target.value }));
  const save = async () => {
    const price = Number(form.price);
    if (form.name.trim().length < 3) return void toast({ title: "Write the name of the service", status: "warning", duration: 3000 });
    if (form.price === "" || !(price >= 0)) return void toast({ title: "Enter a price", status: "warning", duration: 3000 });
    setIsSaving(true);
    try {
      const body = {
        category: form.category, name: form.name.trim(), description: form.description.trim(), priceType: form.priceType, price,
        durationMinutes: Number(form.durationMinutes), guaranteeDays: Number(form.guaranteeDays) || 0, reminderMonths: Number(form.reminderMonths), isActive: form.isActive,
        parts: parts.map(({ product, skuKey, quantity }) => ({ product, skuKey, quantity: Number(quantity) || 1 })),
      };
      const base = `/services/shop/${companyId}/offerings`;
      const { data } = offering._id ? await axios.put(`${base}/${offering._id}`, body) : await axios.post(base, body);
      toast({ title: data.message, status: "success", duration: 2500 });
      onSaved();
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <CustomDrawer open={Boolean(offering)} close={onClose} icon={FiTool} title={offering?._id ? "Edit service" : "Add service"} width={{ base: "100%", md: "560px" }}
      footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={isSaving} onClick={save}>Save service</Button>}>
      <VStack align="stretch" spacing={4} p={{ base: 1, md: 2 }}>
        <FormControl isRequired><FormLabel fontSize="sm">Service name</FormLabel><Input value={form.name} maxLength={100} placeholder="Fan repair" onChange={set("name")} /></FormControl>
        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
          <FormControl><FormLabel fontSize="sm">Kind of work</FormLabel><Select value={form.category} onChange={set("category")}>{SERVICE_CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}</Select></FormControl>
          <FormControl><FormLabel fontSize="sm">Time needed</FormLabel><Select value={form.durationMinutes} onChange={set("durationMinutes")}>{[30, 60, 90, 120, 180, 240, 360, 480].map((minutes) => <option key={minutes} value={minutes}>{formatMinutes(minutes)}</option>)}</Select></FormControl>
          <FormControl><FormLabel fontSize="sm">Price type</FormLabel><Select value={form.priceType} onChange={set("priceType")}><option value="fixed">Full price of the work</option><option value="visit">Only visit charge</option></Select></FormControl>
          <FormControl isRequired><FormLabel fontSize="sm">Price (₹)</FormLabel><Input type="number" min={0} value={form.price} onChange={set("price")} /></FormControl>
          <FormControl><FormLabel fontSize="sm">Guarantee (days)</FormLabel><Input type="number" min={0} max={365} value={form.guaranteeDays} onChange={set("guaranteeDays")} /></FormControl>
          <FormControl><FormLabel fontSize="sm">Remind the customer</FormLabel><Select value={form.reminderMonths} onChange={set("reminderMonths")}>{[0, 1, 3, 6, 12, 24].map((months) => <option key={months} value={months}>{months ? `After ${months} month${months > 1 ? "s" : ""}` : "No reminder"}</option>)}</Select></FormControl>
        </SimpleGrid>
        <FormControl><FormLabel fontSize="sm">What is included (optional)</FormLabel><Textarea rows={3} maxLength={600} value={form.description} onChange={set("description")} /></FormControl>
        <FormControl>
          <FormLabel fontSize="sm">Parts usually needed (optional)</FormLabel>
          {parts.map((part, index) => (
            <Flex key={part.product + part.skuKey} align="center" gap={2} mb={2}>
              <Text fontSize="sm" flex={1} noOfLines={2}>{part.title}</Text>
              <Input aria-label={`Quantity of ${part.title}`} type="number" min={1} max={50} w="72px" size="sm" value={part.quantity} onChange={(event) => setParts(parts.map((row, at) => (at === index ? { ...row, quantity: event.target.value as any } : row)))} />
              <IconButton aria-label={`Remove ${part.title}`} icon={<FiX />} size="sm" variant="ghost" onClick={() => setParts(parts.filter((_, at) => at !== index))} />
            </Flex>
          ))}
          <Input aria-label="Search your products" placeholder="Search your products" value={search} onChange={(event) => setSearch(event.target.value)} />
          {found.filter((row) => !parts.some((part) => part.product === row.product && part.skuKey === row.skuKey)).slice(0, 6).map((row) => (
            <Button key={row.product + row.skuKey} size="sm" variant="ghost" w="full" justifyContent="space-between" fontWeight="500" onClick={() => { setParts([...parts, { product: row.product, skuKey: row.skuKey, quantity: 1, title: row.title }]); setSearch(""); }} isDisabled={parts.length >= 10}>
              <Text noOfLines={1}>{row.title}</Text><Text flexShrink={0}>{formatRupees(row.price)}</Text>
            </Button>
          ))}
          <FormHelperText>Set aside from your stock for every booking. Unused parts go back by themselves.</FormHelperText>
        </FormControl>
        <Flex justify="space-between" align="center"><Text fontSize="sm" fontWeight="600">Show to customers</Text><Switch aria-label="Show to customers" isChecked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /></Flex>
      </VStack>
    </CustomDrawer>
  );
};

export default OfferingDrawer;

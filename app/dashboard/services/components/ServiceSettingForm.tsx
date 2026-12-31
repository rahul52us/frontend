"use client";

import { Button, Flex, FormControl, FormHelperText, FormLabel, HStack, Input, Select, SimpleGrid, Switch, Tag, TagCloseButton, TagLabel, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useState } from "react";
import { formatDay, getErrorMessage, indianDay } from "../../../utils/serviceBooking";
import { MerchantPanel, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

const HALF_HOURS = Array.from({ length: 49 }, (_, index) => index * 30);
const showMinute = (minute: number) => {
  if (minute === 1440) return "12:00 am (night)";
  const hour = Math.floor(minute / 60);
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
};
const KEYS = ["isOpen", "radiusKm", "openMinute", "closeMinute", "gapMinutes", "urgentEnabled", "urgentCharge", "lateCancelFee", "acceptsCash", "closedDates"];

const ServiceSettingForm = ({ companyId, setting, onSaved }: { companyId: string; setting: any; onSaved: () => void }) => {
  const toast = useToast({ position: "top" });
  const [form, setForm] = useState<any>(setting);
  const [holiday, setHoliday] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => setForm(setting), [setting]);

  const save = async () => {
    setIsSaving(true);
    try {
      const body = Object.fromEntries(KEYS.map((key) => [key, form[key]]));
      for (const key of ["radiusKm", "openMinute", "closeMinute", "gapMinutes", "urgentCharge", "lateCancelFee"]) body[key] = Number(body[key]);
      body.closedDates = body.closedDates.filter((day: string) => day >= indianDay());
      const { data } = await axios.put(`/services/shop/${companyId}/setting`, body);
      toast({ title: data.message, status: "success", duration: 2500 });
      onSaved();
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    } finally {
      setIsSaving(false);
    }
  };
  const set = (key: string) => (event: any) => setForm({ ...form, [key]: event.target.value });
  const toggle = (key: string, label: string, note: string) => (
    <Flex justify="space-between" align="center" gap={4}>
      <VStack align="stretch" spacing={0}><Text fontSize="sm" fontWeight="700">{label}</Text><Text fontSize="xs" color="var(--color-text-muted)">{note}</Text></VStack>
      <Switch aria-label={label} isChecked={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} />
    </Flex>
  );

  return (
    <MerchantPanel maxW="760px">
      <VStack align="stretch" spacing={5}>
        {toggle("isOpen", "Take service bookings", "Customers near you can book your services")}
        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
          <FormControl><FormLabel fontSize="sm">Start time</FormLabel><Select value={form.openMinute} onChange={set("openMinute")}>{HALF_HOURS.slice(0, -1).map((minute) => <option key={minute} value={minute}>{showMinute(minute)}</option>)}</Select></FormControl>
          <FormControl><FormLabel fontSize="sm">End time</FormLabel><Select value={form.closeMinute} onChange={set("closeMinute")}>{HALF_HOURS.slice(1).map((minute) => <option key={minute} value={minute}>{showMinute(minute)}</option>)}</Select></FormControl>
          <FormControl><FormLabel fontSize="sm">How far you go (km)</FormLabel><Input type="number" min={1} max={50} value={form.radiusKm} onChange={set("radiusKm")} /></FormControl>
          <FormControl><FormLabel fontSize="sm">Travel time between jobs</FormLabel><Select value={form.gapMinutes} onChange={set("gapMinutes")}>{[0, 30, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes ? `${minutes} min` : "None"}</option>)}</Select></FormControl>
        </SimpleGrid>
        {toggle("urgentEnabled", "Urgent visits", "Someone comes within 2 hours when free")}
        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
          <FormControl><FormLabel fontSize="sm">Extra charge for urgent (₹)</FormLabel><Input type="number" min={0} value={form.urgentCharge} isDisabled={!form.urgentEnabled} onChange={set("urgentCharge")} /></FormControl>
          <FormControl><FormLabel fontSize="sm">Late cancel charge (₹)</FormLabel><Input type="number" min={0} value={form.lateCancelFee} onChange={set("lateCancelFee")} /><FormHelperText>When the customer cancels after the technician left. Only for online payments.</FormHelperText></FormControl>
        </SimpleGrid>
        {toggle("acceptsCash", "Allow payment after the work", "Cash to the technician, or online later")}
        <FormControl>
          <FormLabel fontSize="sm">Holidays</FormLabel>
          <HStack><Input type="date" min={indianDay()} value={holiday} onChange={(event) => setHoliday(event.target.value)} />
            <Button size="sm" isDisabled={!holiday || holiday < indianDay() || form.closedDates.includes(holiday) || form.closedDates.length >= 60} onClick={() => { setForm({ ...form, closedDates: [...form.closedDates, holiday].sort() }); setHoliday(""); }}>Add</Button></HStack>
          <HStack flexWrap="wrap" mt={2}>{form.closedDates.filter((day: string) => day >= indianDay()).map((day: string) => <Tag key={day}><TagLabel>{formatDay(`${day}T06:00:00Z`)}</TagLabel><TagCloseButton aria-label={`Remove holiday ${day}`} onClick={() => setForm({ ...form, closedDates: form.closedDates.filter((item: string) => item !== day) })} /></Tag>)}</HStack>
          <FormHelperText>Jobs already booked on that day are not cancelled.</FormHelperText>
        </FormControl>
        <Button {...merchantPrimaryButtonProps} isLoading={isSaving} onClick={save}>Save settings</Button>
      </VStack>
    </MerchantPanel>
  );
};

export default ServiceSettingForm;

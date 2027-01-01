"use client";

import { Box, Button, Flex, FormControl, FormHelperText, FormLabel, HStack, Input, InputGroup, InputLeftElement, InputRightElement, Select, SimpleGrid, Switch, Tag, TagCloseButton, TagLabel, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useState } from "react";
import { formatDay, getErrorMessage, indianDay } from "../../../utils/serviceBooking";
import { MerchantPanel, merchantPrimaryButtonProps, MerchantSectionHeader } from "../../components/common/merchantDashboardUI";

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
      <Switch aria-label={label} colorScheme="brand" isChecked={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} />
    </Flex>
  );

  return (
    <VStack align="stretch" spacing={4}>
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 4, md: 5 }} alignItems="stretch">
        <MerchantPanel p={{ base: 4, md: 5 }} h="full">
          <MerchantSectionHeader title="Availability & Hours" subtitle="When and where your team accepts bookings" mb={4} />
          <VStack align="stretch" spacing={4}>
            <Box p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
              {toggle("isOpen", "Take service bookings", "Customers near you can book your services")}
            </Box>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
              <FormControl><FormLabel fontSize="sm" fontWeight="600">Start time</FormLabel><Select h="42px" borderRadius="12px" value={form.openMinute} onChange={set("openMinute")}>{HALF_HOURS.slice(0, -1).map((minute) => <option key={minute} value={minute}>{showMinute(minute)}</option>)}</Select></FormControl>
              <FormControl><FormLabel fontSize="sm" fontWeight="600">End time</FormLabel><Select h="42px" borderRadius="12px" value={form.closeMinute} onChange={set("closeMinute")}>{HALF_HOURS.slice(1).map((minute) => <option key={minute} value={minute}>{showMinute(minute)}</option>)}</Select></FormControl>
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Service radius</FormLabel>
                <InputGroup>
                  <Input h="42px" pr={12} borderRadius="12px" type="number" min={1} max={50} value={form.radiusKm} onChange={set("radiusKm")} />
                  <InputRightElement h="42px" w="44px" pointerEvents="none" fontSize="xs" fontWeight="700" color="var(--merchant-text-muted)">km</InputRightElement>
                </InputGroup>
              </FormControl>
              <FormControl><FormLabel fontSize="sm" fontWeight="600">Travel time between jobs</FormLabel><Select h="42px" borderRadius="12px" value={form.gapMinutes} onChange={set("gapMinutes")}>{[0, 30, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes ? `${minutes} min` : "None"}</option>)}</Select></FormControl>
            </SimpleGrid>
            <FormControl>
              <FormLabel fontSize="sm" fontWeight="600">Holidays & closed days</FormLabel>
              <HStack>
                <Input h="40px" borderRadius="12px" type="date" min={indianDay()} value={holiday} onChange={(event) => setHoliday(event.target.value)} />
                <Button h="40px" px={4} borderRadius="12px" size="sm" isDisabled={!holiday || holiday < indianDay() || form.closedDates.includes(holiday) || form.closedDates.length >= 60} onClick={() => { setForm({ ...form, closedDates: [...form.closedDates, holiday].sort() }); setHoliday(""); }}>Add</Button>
              </HStack>
              <HStack flexWrap="wrap" mt={2}>{form.closedDates.filter((day: string) => day >= indianDay()).map((day: string) => <Tag key={day} borderRadius="full" colorScheme="brand"><TagLabel>{formatDay(`${day}T06:00:00Z`)}</TagLabel><TagCloseButton aria-label={`Remove holiday ${day}`} onClick={() => setForm({ ...form, closedDates: form.closedDates.filter((item: string) => item !== day) })} /></Tag>)}</HStack>
              <FormHelperText>Jobs already booked on that day are not cancelled.</FormHelperText>
            </FormControl>
          </VStack>
        </MerchantPanel>

        <MerchantPanel p={{ base: 4, md: 5 }} h="full" display="flex" flexDirection="column" justifyContent="space-between">
          <Box>
            <MerchantSectionHeader title="Charges & Payments" subtitle="Urgent fees, cancellation rules, and cash option" mb={4} />
            <VStack align="stretch" spacing={4}>
              <Box p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
                {toggle("urgentEnabled", "Urgent visits", "Someone comes within 2 hours when free")}
              </Box>
              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">Extra charge for urgent</FormLabel>
                  <InputGroup>
                    <InputLeftElement h="42px" pointerEvents="none" fontSize="sm" fontWeight="700" color="var(--merchant-text-muted)">₹</InputLeftElement>
                    <Input h="42px" pl={8} borderRadius="12px" type="number" min={0} value={form.urgentCharge} isDisabled={!form.urgentEnabled} onChange={set("urgentCharge")} />
                  </InputGroup>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">Late cancel charge</FormLabel>
                  <InputGroup>
                    <InputLeftElement h="42px" pointerEvents="none" fontSize="sm" fontWeight="700" color="var(--merchant-text-muted)">₹</InputLeftElement>
                    <Input h="42px" pl={8} borderRadius="12px" type="number" min={0} value={form.lateCancelFee} onChange={set("lateCancelFee")} />
                  </InputGroup>
                  <FormHelperText>When customer cancels after technician left (online payments).</FormHelperText>
                </FormControl>
              </SimpleGrid>
              <Box p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
                {toggle("acceptsCash", "Allow payment after the work", "Cash to the technician, or online later")}
              </Box>
            </VStack>
          </Box>
          <Flex justify="flex-end" pt={5} mt={5} borderTop="1px solid" borderColor="var(--merchant-border)">
            <Button h="42px" px={7} borderRadius="12px" {...merchantPrimaryButtonProps} isLoading={isSaving} onClick={save}>
              Save settings
            </Button>
          </Flex>
        </MerchantPanel>
      </SimpleGrid>
    </VStack>
  );
};

export default ServiceSettingForm;

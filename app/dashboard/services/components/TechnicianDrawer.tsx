"use client";

import { Box, Button, Checkbox, CheckboxGroup, Flex, FormControl, FormHelperText, FormLabel, Input, SimpleGrid, Switch, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useEffect, useState } from "react";
import { FiUser } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import { getErrorMessage, SERVICE_CATEGORIES } from "../../../utils/serviceBooking";
import { merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMPTY = { name: "", phone: "", skills: [] as string[], workingDays: ["1", "2", "3", "4", "5", "6"], isActive: true };

const TechnicianDrawer = ({ companyId, technician, onClose, onSaved }: { companyId: string; technician: any | null; onClose: () => void; onSaved: () => void }) => {
  const toast = useToast({ position: "top" });
  const [form, setForm] = useState(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (!technician) return;
    setForm(technician._id ? { name: technician.name, phone: technician.phone, skills: technician.skills, workingDays: technician.workingDays.map(String), isActive: technician.isActive } : EMPTY);
  }, [technician]);

  const save = async () => {
    setIsSaving(true);
    try {
      const body = { ...form, name: form.name.trim(), workingDays: form.workingDays.map(Number) };
      const base = `/services/shop/${companyId}/technicians`;
      const { data } = technician._id ? await axios.put(`${base}/${technician._id}`, body) : await axios.post(base, body);
      toast({ title: data.message, status: "success", duration: 2500 });
      onSaved();
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <CustomDrawer open={Boolean(technician)} close={onClose} icon={FiUser} title={technician?._id ? "Edit technician" : "Add technician"} width={{ base: "100%", md: "480px" }}
      footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={isSaving} isDisabled={form.name.trim().length < 2 || form.phone.length !== 10 || !form.skills.length || !form.workingDays.length} onClick={save}>Save technician</Button>}>
      <VStack align="stretch" spacing={5} p={{ base: 1, md: 2 }}>
        <FormControl isRequired><FormLabel fontSize="sm">Name</FormLabel><Input value={form.name} maxLength={80} onChange={(event) => setForm({ ...form, name: event.target.value })} /></FormControl>
        <FormControl isRequired><FormLabel fontSize="sm">Mobile number</FormLabel>
          <Input inputMode="numeric" value={form.phone} maxLength={10} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, "") })} />
          <FormHelperText>They log in to the app with this number and see their jobs under Home Services.</FormHelperText></FormControl>
        {/* Not a FormControl: it would give every checkbox the same id, and a tap would tick the first one */}
        <Box role="group" aria-label="Work they can do"><Text fontSize="sm" fontWeight="500" mb={2}>Work they can do <Text as="span" color="red.500">*</Text></Text>
          <CheckboxGroup value={form.skills} onChange={(skills) => setForm({ ...form, skills: skills as string[] })}><SimpleGrid columns={2} spacing={2}>{SERVICE_CATEGORIES.map((item) => <Checkbox key={item.key} value={item.key}><Text fontSize="sm">{item.name}</Text></Checkbox>)}</SimpleGrid></CheckboxGroup></Box>
        <Box role="group" aria-label="Working days"><Text fontSize="sm" fontWeight="500" mb={2}>Working days <Text as="span" color="red.500">*</Text></Text>
          <CheckboxGroup value={form.workingDays} onChange={(workingDays) => setForm({ ...form, workingDays: workingDays as string[] })}><SimpleGrid columns={4} spacing={2}>{DAYS.map((day, index) => <Checkbox key={day} value={String(index)}><Text fontSize="sm">{day}</Text></Checkbox>)}</SimpleGrid></CheckboxGroup></Box>
        <Flex justify="space-between" align="center"><Text fontSize="sm" fontWeight="600">Can take jobs now</Text><Switch aria-label="Can take jobs now" isChecked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /></Flex>
      </VStack>
    </CustomDrawer>
  );
};

export default TechnicianDrawer;

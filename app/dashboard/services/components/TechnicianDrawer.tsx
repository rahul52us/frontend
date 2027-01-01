"use client";

import { Avatar, Badge, Box, Button, Checkbox, CheckboxGroup, Flex, FormControl, FormHelperText, FormLabel, HStack, Icon, Image, Input, Select, SimpleGrid, Spinner, Switch, Text, useToast, VStack } from "@chakra-ui/react";
import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { FiCamera, FiShield, FiUpload, FiUser } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import { buildBase64ImageUpload } from "../../../config/utils/imageUpload";
import { getErrorMessage, SERVICE_CATEGORIES } from "../../../utils/serviceBooking";
import { merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ID_TYPES = [
  { value: "", label: "Select ID type" },
  { value: "aadhaar", label: "Aadhaar Card" },
  { value: "pan", label: "PAN Card" },
  { value: "driving_license", label: "Driving License" },
  { value: "shop_id", label: "Shop / Company ID" },
];
const EMPTY = {
  name: "",
  phone: "",
  photo: "",
  idType: "",
  idLast4: "",
  idDocument: "",
  skills: [] as string[],
  workingDays: ["1", "2", "3", "4", "5", "6"],
  isActive: true,
};

const TechnicianDrawer = ({ companyId, technician, onClose, onSaved }: { companyId: string; technician: any | null; onClose: () => void; onSaved: () => void }) => {
  const toast = useToast({ position: "top" });
  const [form, setForm] = useState(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [lookup, setLookup] = useState<{ status: "idle" | "loading" | "found" | "not_found"; name?: string; role?: string }>({ status: "idle" });
  const faceInputRef = useRef<HTMLInputElement>(null);
  const idInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!technician) return;
    setLookup({ status: "idle" });
    setForm(
      technician._id
        ? {
            name: technician.name,
            phone: String(technician.phone || "").replace(/\D/g, "").slice(-10),
            photo: technician.photo || "",
            idType: technician.idType || "",
            idLast4: technician.idLast4 || "",
            idDocument: technician.idDocumentUrl || "",
            skills: technician.skills,
            workingDays: technician.workingDays.map(String),
            isActive: technician.isActive,
          }
        : EMPTY
    );
  }, [technician]);

  const pickImage = async (event: React.ChangeEvent<HTMLInputElement>, field: "photo" | "idDocument") => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const payload = await buildBase64ImageUpload(file);
      setForm((prev) => ({ ...prev, [field]: String(payload.buffer || "") }));
    } catch {
      toast({ title: "Could not read image", status: "error", duration: 3000 });
    } finally {
      event.target.value = "";
    }
  };

  const openMediaPicker = async (field: "photo" | "idDocument") => {
    const triggerWeb = () => {
      if (field === "photo") faceInputRef.current?.click();
      else idInputRef.current?.click();
    };

    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("Camera")) {
      triggerWeb();
      return;
    }

    try {
      const perms = await Camera.checkPermissions();
      if (perms.camera !== "granted" || (perms.photos !== "granted" && perms.photos !== "limited")) {
        const req = await Camera.requestPermissions({ permissions: ["camera", "photos"] });
        if (req.camera !== "granted" && req.photos !== "granted" && req.photos !== "limited") {
          toast({
            title: "Camera/Gallery permission required",
            description: "Please allow permission in App Settings to upload technician KYC.",
            status: "warning",
            duration: 3500,
          });
          return;
        }
      }

      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Prompt,
      });
      if (!photo?.base64String) return;
      const format = (photo.format || "jpeg").toLowerCase();
      const dataUrl = `data:image/${format};base64,${photo.base64String}`;
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `kyc_${field}_${Date.now()}.${format}`, {
        type: blob.type || `image/${format}`,
      });
      const payload = await buildBase64ImageUpload(file);
      setForm((prev) => ({ ...prev, [field]: String(payload.buffer || "") }));
    } catch (error: any) {
      const msg = String(error?.message || "").toLowerCase();
      if (msg.includes("cancel")) return;
      if (msg.includes("not implemented") || msg.includes("unimplemented")) {
        triggerWeb();
        return;
      }
      toast({ title: "Could not open camera/gallery", description: error?.message, status: "error", duration: 3000 });
    }
  };

  useEffect(() => {
    if (!technician) return;
    const phone = form.phone.replace(/\D/g, "");
    if (phone.length !== 10) {
      setLookup({ status: "idle" });
      setForm((prev) => ({ ...prev, name: "" }));
      return;
    }
    let alive = true;
    setLookup({ status: "loading" });
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get(`/services/shop/${companyId}/technicians/lookup`, { params: { phone } });
        if (!alive) return;
        const info = data?.data;
        if (info?.found) {
          setLookup({ status: "found", name: info.name, role: info.role });
          setForm((prev) => ({ ...prev, name: String(info.name || "").trim() }));
        } else {
          setLookup({ status: "not_found" });
          setForm((prev) => ({ ...prev, name: "" }));
        }
      } catch {
        if (alive) setLookup({ status: "idle" });
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [form.phone, companyId, technician]);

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
    <CustomDrawer
      open={Boolean(technician)}
      close={onClose}
      icon={FiUser}
      title={technician?._id ? "Edit technician" : "Add technician"}
      subtitle="Add a team member to assign home service jobs"
      width={{ base: "100%", md: "480px" }}
      footer={
        <Button
          {...merchantPrimaryButtonProps}
          h="42px"
          borderRadius="12px"
          w="full"
          isLoading={isSaving}
          loadingText="Verifying & saving..."
          isDisabled={form.name.trim().length < 2 || form.phone.length !== 10 || !form.skills.length || !form.workingDays.length || lookup.status === "not_found" || lookup.status === "loading"}
          onClick={save}
        >
          Save technician
        </Button>
      }
    >
      <VStack align="stretch" spacing={4} p={{ base: 1, md: 2 }}>
        <FormControl isRequired>
          <FormLabel fontSize="sm" fontWeight="600">Mobile number</FormLabel>
          <Input h="42px" borderRadius="12px" inputMode="numeric" placeholder="Registered 10-digit mobile number" value={form.phone} maxLength={10} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, "") })} />
          {lookup.status === "loading" ? (
            <HStack spacing={1.5} mt={1.5} fontSize="xs" color="var(--merchant-text-muted)">
              <Spinner size="xs" />
              <Text>Checking account...</Text>
            </HStack>
          ) : lookup.status === "found" ? (
            <Text mt={1.5} fontSize="xs" fontWeight="700" color="green.500">
              ✓ Account found: {lookup.name || "Registered user"} ({lookup.role || "user"})
            </Text>
          ) : lookup.status === "not_found" ? (
            <Text mt={1.5} fontSize="xs" fontWeight="700" color="red.500">
              No account found with this number. Ask them to sign up first.
            </Text>
          ) : (
            <FormHelperText>Only registered accounts (buyer, seller, or user) can be added as a technician.</FormHelperText>
          )}
        </FormControl>
        <FormControl isRequired>
          <FormLabel fontSize="sm" fontWeight="600">Name (from account)</FormLabel>
          <Input
            h="42px"
            borderRadius="12px"
            placeholder="Auto-fills from registered account"
            value={form.name}
            isReadOnly
            bg="var(--merchant-surface-alt)"
            cursor="not-allowed"
            opacity={0.85}
          />
        </FormControl>
        <Box p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
          <Flex justify="space-between" align="center" mb={3} gap={2} flexWrap="wrap">
            <HStack spacing={1.5}>
              <Icon as={FiShield} color="brand.500" boxSize={4} />
              <Text fontSize="sm" fontWeight="700">Trust & ID Verification (Optional)</Text>
            </HStack>
            {technician?.verificationStatus ? (
              <Badge
                borderRadius="full"
                px={2.5}
                fontSize="10px"
                colorScheme={
                  technician.verificationStatus === "verified"
                    ? "green"
                    : technician.verificationStatus === "pending"
                      ? "orange"
                      : technician.verificationStatus === "rejected"
                        ? "red"
                        : "gray"
                }
              >
                {technician.verificationStatus === "verified"
                  ? "Verified"
                  : technician.verificationStatus === "pending"
                    ? "Pending Review"
                    : technician.verificationStatus === "rejected"
                      ? "Rejected"
                      : "Unverified"}
              </Badge>
            ) : null}
          </Flex>
          {technician?.verificationStatus === "rejected" && technician?.verificationNote ? (
            <Text fontSize="xs" color="red.500" mb={2.5}>
              Reason: {technician.verificationNote}
            </Text>
          ) : (
            <Text fontSize="xs" color="var(--merchant-text-muted)" mb={2.5}>
              Optional for you — if left blank, the technician gets a notification to complete their own KYC.
            </Text>
          )}

          <Input ref={faceInputRef} type="file" accept="image/*" display="none" onChange={(e) => pickImage(e, "photo")} />
          <Input ref={idInputRef} type="file" accept="image/*" display="none" onChange={(e) => pickImage(e, "idDocument")} />

          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} mb={3}>
            <Flex
              as="button"
              type="button"
              align="center"
              gap={3}
              p={2.5}
              borderRadius="12px"
              bg="var(--merchant-surface)"
              border="1px solid"
              borderColor="var(--merchant-border)"
              onClick={() => openMediaPicker("photo")}
            >
              <Avatar size="sm" name={form.name || "T"} src={form.photo || undefined} />
              <Box textAlign="left" minW={0}>
                <Text fontSize="xs" fontWeight="700" noOfLines={1}>{form.photo ? "Change Face Photo" : "Upload Face Photo"}</Text>
                <Text fontSize="10px" color="var(--merchant-text-muted)">Shown to customer</Text>
              </Box>
              <Icon as={FiCamera} ml="auto" boxSize={3.5} color="brand.500" />
            </Flex>

            <Flex
              as="button"
              type="button"
              align="center"
              gap={3}
              p={2.5}
              borderRadius="12px"
              bg="var(--merchant-surface)"
              border="1px solid"
              borderColor="var(--merchant-border)"
              onClick={() => openMediaPicker("idDocument")}
            >
              {form.idDocument ? (
                <Image src={form.idDocument} alt="ID Proof" boxSize="32px" borderRadius="8px" objectFit="cover" />
              ) : (
                <Flex boxSize="32px" borderRadius="8px" bg="rgba(124, 58, 237, 0.1)" color="brand.500" align="center" justify="center" flexShrink={0}>
                  <Icon as={FiUpload} boxSize={3.5} />
                </Flex>
              )}
              <Box textAlign="left" minW={0}>
                <Text fontSize="xs" fontWeight="700" noOfLines={1}>{form.idDocument ? "Change ID Photo" : "Upload ID Proof"}</Text>
                <Text fontSize="10px" color="var(--merchant-text-muted)">Aadhaar / PAN / DL</Text>
              </Box>
            </Flex>
          </SimpleGrid>

          <SimpleGrid columns={2} spacing={3}>
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="600">ID Type</FormLabel>
              <Select h="38px" fontSize="xs" borderRadius="10px" bg="var(--merchant-surface)" value={form.idType} onChange={(e) => setForm({ ...form, idType: e.target.value })}>
                {ID_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="600">Last 4 digits</FormLabel>
              <Input h="38px" fontSize="xs" borderRadius="10px" bg="var(--merchant-surface)" inputMode="numeric" maxLength={4} placeholder="e.g. 4821" value={form.idLast4} onChange={(e) => setForm({ ...form, idLast4: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
            </FormControl>
          </SimpleGrid>
        </Box>
        {/* Not a FormControl: it would give every checkbox the same id, and a tap would tick the first one */}
        <Box role="group" aria-label="Work they can do" p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
          <Text fontSize="sm" fontWeight="600" mb={2.5}>Work they can do <Text as="span" color="red.500">*</Text></Text>
          <CheckboxGroup colorScheme="brand" value={form.skills} onChange={(skills) => setForm({ ...form, skills: skills as string[] })}>
            <SimpleGrid columns={2} spacing={2.5}>{SERVICE_CATEGORIES.map((item) => <Checkbox key={item.key} value={item.key}><Text fontSize="sm">{item.name}</Text></Checkbox>)}</SimpleGrid>
          </CheckboxGroup>
        </Box>
        <Box role="group" aria-label="Working days" p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
          <Text fontSize="sm" fontWeight="600" mb={2.5}>Working days <Text as="span" color="red.500">*</Text></Text>
          <CheckboxGroup colorScheme="brand" value={form.workingDays} onChange={(workingDays) => setForm({ ...form, workingDays: workingDays as string[] })}>
            <SimpleGrid columns={4} spacing={2.5}>{DAYS.map((day, index) => <Checkbox key={day} value={String(index)}><Text fontSize="sm">{day}</Text></Checkbox>)}</SimpleGrid>
          </CheckboxGroup>
        </Box>
        <Flex justify="space-between" align="center" p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
          <Box>
            <Text fontSize="sm" fontWeight="700">Can take jobs now</Text>
            <Text fontSize="xs" color="var(--merchant-text-muted)">Available for new booking assignment</Text>
          </Box>
          <Switch aria-label="Can take jobs now" colorScheme="brand" isChecked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
        </Flex>
      </VStack>
    </CustomDrawer>
  );
};

export default TechnicianDrawer;

"use client";

import {
  Badge, Box, Button, Center, Checkbox, Drawer, DrawerBody, DrawerContent, DrawerOverlay, Flex, HStack, Icon, Image, Input, SimpleGrid, Skeleton, Text, useToast, VStack,
} from "@chakra-ui/react";
import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArrowLeft, FiBriefcase, FiCamera, FiCheck, FiCheckCircle, FiCreditCard, FiImage, FiLock, FiShield, FiUpload, FiUserCheck,
} from "react-icons/fi";
import LoadError from "../../../component/common/LoadError/LoadError";
import LiveSelfieModal from "../../../component/services/LiveSelfieModal";
import { Note } from "../../../component/services/ServiceUi";
import { buildBase64ImageUpload } from "../../../config/utils/imageUpload";
import stores from "../../../store/stores";
import { getCategoryName, getErrorMessage } from "../../../utils/serviceBooking";

const ID_TYPES = [
  { value: "aadhaar", label: "Aadhaar" },
  { value: "pan", label: "PAN" },
  { value: "driving_license", label: "DL" },
  { value: "shop_id", label: "Shop ID" },
];

type Draft = {
  photo: string;
  idDocument: string;
  idType: string;
  idLast4: string;
  consentAccepted: boolean;
};

const buzz = (ms = 12) => {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // ignore
  }
};

function Pin4Input({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = [0, 1, 2, 3].map((i) => value[i] || "");

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const nextArr = [...digits];
      nextArr[index] = "";
      onChange(nextArr.join(""));
      return;
    }
    if (clean.length > 1) {
      const sliced = clean.slice(0, 4);
      onChange(sliced);
      refs.current[Math.min(3, sliced.length - 1)]?.focus();
      return;
    }
    const nextArr = [...digits];
    nextArr[index] = clean;
    onChange(nextArr.join(""));
    if (index < 3) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <HStack spacing={2.5}>
      {[0, 1, 2, 3].map((idx) => (
        <Input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          value={digits[idx]}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          inputMode="numeric"
          maxLength={4}
          placeholder="•"
          textAlign="center"
          fontSize="lg"
          fontWeight="800"
          h="44px"
          w="48px"
          p={0}
          borderRadius="12px"
          bg="var(--color-surface)"
          borderColor={digits[idx] ? "brand.400" : "var(--color-border)"}
          _focus={{ borderColor: "brand.500", boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)" }}
        />
      ))}
    </HStack>
  );
}

const TechnicianKycPage = observer(() => {
  const router = useRouter();
  const toast = useToast({ position: "top" });
  const { auth } = stores as any;
  const [invites, setInvites] = useState<any[] | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [failed, setFailed] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [submittingId, setSubmittingId] = useState("");
  const [selfieDrawerInviteId, setSelfieDrawerInviteId] = useState("");
  const [idPickerInviteId, setIdPickerInviteId] = useState("");
  const idInputRef = useRef<HTMLInputElement>(null);
  const idCameraInputRef = useRef<HTMLInputElement>(null);
  const activeIdTargetRef = useRef<string>("");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await axios.get("/services/my-kyc");
      const rows = Array.isArray(data?.data) ? data.data : [];
      setInvites(rows);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const row of rows) {
          if (!next[row._id]) {
            next[row._id] = {
              photo: row.photo || "",
              idDocument: row.idDocumentUrl || "",
              idType: row.idType || "aadhaar",
              idLast4: row.idLast4 || "",
              consentAccepted: Boolean(row.consentAccepted),
            };
          }
        }
        return next;
      });
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!auth.token) {
      router.replace("/login?redirect=/services/kyc");
      return;
    }
    void load();
  }, [auth.token, load, router]);

  const setDraftField = (id: string, patch: Partial<Draft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || { photo: "", idDocument: "", idType: "aadhaar", idLast4: "", consentAccepted: false }), ...patch },
    }));
  };

  const handleIdFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const targetId = activeIdTargetRef.current;
    event.target.value = "";
    if (!file || !targetId) return;
    try {
      const payload = await buildBase64ImageUpload(file);
      const buffer = String(payload.buffer || "");
      if (buffer) setDraftField(targetId, { idDocument: buffer });
    } catch {
      toast({ title: "Could not read ID image", status: "error", duration: 3000 });
    }
  };

  const pickIdDocument = async (id: string, sourceMode: "camera" | "photos") => {
    buzz(12);
    setIdPickerInviteId("");
    activeIdTargetRef.current = id;
    const triggerWeb = () => {
      if (sourceMode === "camera") idCameraInputRef.current?.click();
      else idInputRef.current?.click();
    };

    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("Camera")) {
      triggerWeb();
      return;
    }

    try {
      const perms = await Camera.checkPermissions();
      if (sourceMode === "camera" && perms.camera !== "granted") {
        const req = await Camera.requestPermissions({ permissions: ["camera"] });
        if (req.camera !== "granted") {
          toast({
            title: "Camera permission required",
            description: "Please allow Camera permission in App Settings.",
            status: "warning",
            duration: 3500,
          });
          return;
        }
      }
      if (sourceMode === "photos" && perms.photos !== "granted" && perms.photos !== "limited") {
        const req = await Camera.requestPermissions({ permissions: ["photos"] });
        if (req.photos !== "granted" && req.photos !== "limited") {
          toast({
            title: "Photos permission required",
            description: "Please allow Photos permission in App Settings.",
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
        source: sourceMode === "camera" ? CameraSource.Camera : CameraSource.Photos,
      });
      if (!photo?.base64String) return;
      const format = (photo.format || "jpeg").toLowerCase();
      const dataUrl = `data:image/${format};base64,${photo.base64String}`;
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `self_kyc_id_${Date.now()}.${format}`, { type: blob.type || `image/${format}` });
        const payload = await buildBase64ImageUpload(file);
        const buffer = String(payload.buffer || "");
        setDraftField(id, { idDocument: buffer || dataUrl });
      } catch {
        setDraftField(id, { idDocument: dataUrl });
      }
    } catch (error: any) {
      const msg = String(error?.message || "").toLowerCase();
      if (msg.includes("cancel")) return;
      if (msg.includes("not implemented") || msg.includes("unimplemented")) {
        triggerWeb();
        return;
      }
      toast({ title: "Could not open camera", description: error?.message, status: "error", duration: 3000 });
    }
  };

  const submitKyc = async (invite: any) => {
    const draft = drafts[invite._id];
    if (!draft?.photo || !draft?.idDocument || draft.idLast4.length !== 4 || !draft.consentAccepted) {
      toast({
        title: "Complete all 3 steps",
        description: "Capture your live selfie, upload Govt ID + 4 digits, and accept the pledge.",
        status: "warning",
        duration: 3500,
      });
      return;
    }
    setSubmittingId(invite._id);
    try {
      const { data } = await axios.post(`/services/my-kyc/${invite._id}`, {
        photo: draft.photo,
        idDocument: draft.idDocument,
        idType: draft.idType,
        idLast4: draft.idLast4,
        consentAccepted: draft.consentAccepted,
      });
      buzz(25);
      toast({ title: data?.message || "KYC submitted!", status: "success", duration: 3500 });
      await load();
    } catch (error) {
      toast({ title: "KYC check failed", description: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    } finally {
      setSubmittingId("");
    }
  };

  const invite = invites && invites.length > 0 ? invites[Math.min(activeIdx, invites.length - 1)] : null;
  const draft = invite
    ? drafts[invite._id] || { photo: "", idDocument: "", idType: "aadhaar", idLast4: "", consentAccepted: false }
    : null;
  const status = invite?.verificationStatus || "unverified";
  const isVerified = status === "verified";
  const isPending = status === "pending";
  const isRejected = status === "rejected";
  const step1Done = Boolean(draft?.photo);
  const step2Done = Boolean(draft?.idDocument && draft?.idLast4.length === 4);
  const step3Done = Boolean(draft?.consentAccepted);
  const doneCount = (step1Done ? 1 : 0) + (step2Done ? 1 : 0) + (step3Done ? 1 : 0);
  const canSubmit = Boolean(invite && draft && !isVerified && step1Done && step2Done && step3Done);
  const idLabel = ID_TYPES.find((t) => t.value === draft?.idType)?.label || "Govt ID";

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/services");
    }
  };

  return (
    <Box
      position="fixed"
      inset={0}
      zIndex={1300}
      bg="var(--color-bg)"
      overflowY="auto"
      display="flex"
      justifyContent="center"
      px={{ base: 0, md: 4 }}
      py={{ base: 0, md: 6 }}
    >
      <input ref={idInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleIdFileChange} />
      <input ref={idCameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={handleIdFileChange} />

      <Flex
        direction="column"
        w="100%"
        maxW="480px"
        minH={{ base: "100vh", md: "720px" }}
        bg="var(--color-bg)"
        borderRadius={{ base: 0, md: "28px" }}
        border={{ base: "none", md: "1px solid" }}
        borderColor="var(--color-border)"
        boxShadow={{ base: "none", md: "0 20px 50px rgba(15, 23, 42, 0.08)" }}
        overflowX="clip"
      >
        {/* Compact Sticky Header */}
        <Box
          position="sticky"
          top={0}
          zIndex={20}
          bg="var(--color-surface)"
          borderBottom="1px solid"
          borderColor="var(--color-border)"
          px={4}
          pt={{ base: "calc(env(safe-area-inset-top, 10px) + 10px)", md: 3.5 }}
          pb={3}
        >
          <Flex align="center" justify="space-between" gap={2}>
            <HStack spacing={2.5} minW={0}>
              <Center
                as="button"
                type="button"
                boxSize="36px"
                borderRadius="full"
                bg="var(--color-bg)"
                border="1px solid"
                borderColor="var(--color-border)"
                onClick={handleBack}
                aria-label="Back"
                flexShrink={0}
              >
                <Icon as={FiArrowLeft} boxSize={4} />
              </Center>
              <Box minW={0}>
                <Text fontSize="md" fontWeight="800" lineHeight="1.2" noOfLines={1}>
                  Partner Identity KYC
                </Text>
                <Text fontSize="11px" color="var(--color-text-muted)" noOfLines={1}>
                  60s check for home visits
                </Text>
              </Box>
            </HStack>

            <HStack
              spacing={1.5}
              bg={doneCount === 3 || isVerified ? "rgba(34, 197, 94, 0.12)" : "rgba(124, 58, 237, 0.1)"}
              color={doneCount === 3 || isVerified ? "green.600" : "brand.600"}
              px={2.5}
              py={1}
              borderRadius="full"
              flexShrink={0}
            >
              <Icon as={FiShield} boxSize={3} />
              <Text fontSize="11px" fontWeight="800">
                {isVerified ? "Verified" : `${doneCount}/3`}
              </Text>
            </HStack>
          </Flex>

          {!isVerified && invite ? (
            <Box mt={2.5} h="3.5px" borderRadius="full" bg="var(--color-bg)" overflow="hidden">
              <Box
                h="100%"
                w={`${Math.round((doneCount / 3) * 100)}%`}
                bg={doneCount === 3 ? "green.500" : "brand.500"}
                borderRadius="full"
                transition="width 0.25s ease"
              />
            </Box>
          ) : null}

          {invites && invites.length > 1 ? (
            <HStack spacing={2} mt={2.5} overflowX="auto" pb={0.5}>
              {invites.map((item, idx) => (
                <Button
                  key={item._id}
                  size="xs"
                  borderRadius="full"
                  variant={idx === activeIdx ? "solid" : "outline"}
                  colorScheme={idx === activeIdx ? "brand" : "gray"}
                  flexShrink={0}
                  onClick={() => setActiveIdx(idx)}
                >
                  {item.company?.name || `Shop ${idx + 1}`}
                </Button>
              ))}
            </HStack>
          ) : null}
        </Box>

        {/* Body */}
        {failed ? (
          <Box p={5} flex={1}><LoadError onRetry={load} /></Box>
        ) : !invites ? (
          <VStack p={5} spacing={4} flex={1}>
            <Skeleton h="90px" w="100%" borderRadius="2xl" />
            <Skeleton h="180px" w="100%" borderRadius="2xl" />
            <Skeleton h="90px" w="100%" borderRadius="2xl" />
          </VStack>
        ) : !invite || !draft ? (
          <VStack p={6} flex={1} justify="center" textAlign="center" spacing={3}>
            <Center boxSize="64px" borderRadius="full" bg="rgba(124, 58, 237, 0.1)" color="brand.500">
              <Icon as={FiBriefcase} boxSize={7} />
            </Center>
            <Text fontWeight="800" fontSize="lg">No technician invite found</Text>
            <Text fontSize="sm" color="var(--color-text-muted)">
              Ask your shop owner to add your registered mobile number in their Services team first.
            </Text>
            <Button mt={2} borderRadius="full" colorScheme="brand" onClick={() => router.push("/services")}>
              Back to Services
            </Button>
          </VStack>
        ) : isVerified ? (
          <Flex direction="column" flex={1} justify="space-between" p={5} pb={{ base: "calc(env(safe-area-inset-bottom, 12px) + 20px)", md: 6 }}>
            <VStack spacing={4} align="stretch">
              <Note status="success">
                <HStack spacing={2}>
                  <Icon as={FiCheckCircle} />
                  <Text fontSize="sm" fontWeight="700">
                    Verified for {invite.company?.name || "this shop"}! You are ready to accept jobs.
                  </Text>
                </HStack>
              </Note>

              <Box p={4} borderRadius="20px" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)">
                <Text fontSize="11px" fontWeight="700" color="var(--color-text-muted)" textTransform="uppercase" mb={3}>
                  Customer Preview Card
                </Text>
                <HStack spacing={3.5}>
                  <Box boxSize="60px" borderRadius="full" overflow="hidden" border="2px solid" borderColor="green.400" flexShrink={0}>
                    <Image src={draft.photo} alt={invite.name} w="100%" h="100%" objectFit="cover" />
                  </Box>
                  <Box minW={0} flex={1}>
                    <HStack spacing={1.5}>
                      <Text fontWeight="800" fontSize="md" noOfLines={1}>{invite.name}</Text>
                      <Icon as={FiCheckCircle} color="green.500" boxSize={4} />
                    </HStack>
                    <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>
                      {invite.company?.name} · {idLabel} •••• {draft.idLast4}
                    </Text>
                    <Flex gap={1.5} flexWrap="wrap" mt={2}>
                      {(invite.skills || []).map((skill) => (
                        <Badge key={skill} borderRadius="full" px={2} py={0.5} fontSize="10px" colorScheme="purple">
                          {getCategoryName(skill)}
                        </Badge>
                      ))}
                    </Flex>
                  </Box>
                </HStack>
              </Box>
            </VStack>

            <Button colorScheme="green" h="52px" borderRadius="full" fontWeight="700" onClick={() => router.push("/services")}>
              Go to Home Services
            </Button>
          </Flex>
        ) : (
          <Flex direction="column" flex={1} p={4} pb={{ base: "calc(env(safe-area-inset-bottom, 12px) + 20px)", md: 6 }} gap={3.5}>
            {/* Shop Context Strip */}
            <Flex
              align="center"
              justify="space-between"
              px={3.5}
              py={2.5}
              borderRadius="14px"
              bg="var(--color-surface)"
              border="1px solid"
              borderColor="var(--color-border)"
            >
              <HStack spacing={2.5} minW={0}>
                <Center boxSize="30px" borderRadius="10px" bg="rgba(124, 58, 237, 0.1)" color="brand.500" flexShrink={0}>
                  <Icon as={FiBriefcase} boxSize={3.5} />
                </Center>
                <Box minW={0}>
                  <Text fontSize="xs" fontWeight="800" noOfLines={1}>{invite.company?.name || "Service Shop"}</Text>
                  <Text fontSize="11px" color="var(--color-text-muted)" noOfLines={1}>{invite.name} · {invite.phone}</Text>
                </Box>
              </HStack>
              <Badge
                borderRadius="full"
                px={2.5}
                py={0.5}
                fontSize="10px"
                fontWeight="700"
                colorScheme={isPending ? "orange" : isRejected ? "red" : "purple"}
              >
                {isPending ? "Pending Review" : isRejected ? "Rejected" : "Action Needed"}
              </Badge>
            </Flex>

            {isPending ? (
              <Note status="info"><Text fontSize="xs" fontWeight="600">Submitted &amp; waiting for Admin review. You can still update below.</Text></Note>
            ) : null}
            {isRejected && invite.verificationNote ? (
              <Note status="error"><Text fontSize="xs" fontWeight="700">Rejected: {invite.verificationNote}</Text></Note>
            ) : null}

            {/* CARD 1: LIVE SELFIE */}
            <Flex
              as="button"
              type="button"
              align="center"
              gap={3.5}
              p={3.5}
              borderRadius="18px"
              bg="var(--color-surface)"
              border="1.5px solid"
              borderColor={step1Done ? "green.400" : "brand.300"}
              textAlign="left"
              transition="all 0.15s ease"
              onClick={() => setSelfieDrawerInviteId(invite._id)}
            >
              <Box position="relative" flexShrink={0}>
                <Box
                  boxSize="56px"
                  borderRadius="full"
                  overflow="hidden"
                  bg="var(--color-bg)"
                  border="2px solid"
                  borderColor={step1Done ? "green.400" : "brand.400"}
                >
                  {draft.photo ? (
                    <Image src={draft.photo} alt="Selfie" w="100%" h="100%" objectFit="cover" />
                  ) : (
                    <Center h="100%" color="brand.500"><Icon as={FiCamera} boxSize={5} /></Center>
                  )}
                </Box>
                <Center
                  position="absolute"
                  top="-4px"
                  left="-4px"
                  boxSize="20px"
                  borderRadius="full"
                  bg={step1Done ? "green.500" : "brand.500"}
                  color="white"
                  fontSize="10px"
                  fontWeight="800"
                >
                  {step1Done ? <Icon as={FiCheck} boxSize={3} /> : "1"}
                </Center>
              </Box>

              <Box flex={1} minW={0}>
                <Text fontSize="sm" fontWeight="800">Live Face Selfie</Text>
                <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>
                  {step1Done ? "Selfie captured · tap to retake" : "Tap to take guided front-camera selfie"}
                </Text>
              </Box>

              <Badge
                borderRadius="full"
                px={3}
                py={1}
                fontSize="10px"
                fontWeight="700"
                colorScheme={step1Done ? "green" : "purple"}
                flexShrink={0}
              >
                {step1Done ? "Done ✓" : "Capture"}
              </Badge>
            </Flex>

            {/* CARD 2: GOVT ID */}
            <Box
              p={3.5}
              borderRadius="18px"
              bg="var(--color-surface)"
              border="1.5px solid"
              borderColor={step2Done ? "green.400" : "var(--color-border)"}
            >
              <Flex align="center" justify="space-between" mb={3}>
                <HStack spacing={2.5}>
                  <Center
                    boxSize="22px"
                    borderRadius="full"
                    bg={step2Done ? "green.500" : "brand.500"}
                    color="white"
                    fontSize="10px"
                    fontWeight="800"
                  >
                    {step2Done ? <Icon as={FiCheck} boxSize={3} /> : "2"}
                  </Center>
                  <Text fontSize="sm" fontWeight="800">Govt ID Proof</Text>
                </HStack>
                <Badge borderRadius="full" px={2.5} py={0.5} fontSize="10px" colorScheme={step2Done ? "green" : "gray"}>
                  {step2Done ? "Ready ✓" : "Required"}
                </Badge>
              </Flex>

              <SimpleGrid
                columns={4}
                spacing={1}
                p={1}
                borderRadius="12px"
                bg="var(--color-bg)"
                border="1px solid"
                borderColor="var(--color-border)"
                mb={3}
              >
                {ID_TYPES.map((t) => {
                  const selected = draft.idType === t.value;
                  return (
                    <Button
                      key={t.value}
                      type="button"
                      size="xs"
                      h="30px"
                      borderRadius="9px"
                      fontWeight="700"
                      variant="unstyled"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      bg={selected ? "var(--color-surface)" : "transparent"}
                      color={selected ? "brand.600" : "var(--color-text-muted)"}
                      boxShadow={selected ? "0 1px 4px rgba(15, 23, 42, 0.08)" : "none"}
                      onClick={() => setDraftField(invite._id, { idType: t.value })}
                    >
                      {t.label}
                    </Button>
                  );
                })}
              </SimpleGrid>

              <Flex
                as="button"
                type="button"
                w="100%"
                align="center"
                gap={3}
                p={2.5}
                borderRadius="14px"
                border="1.5px dashed"
                borderColor={draft.idDocument ? "green.400" : "brand.300"}
                bg="var(--color-bg)"
                mb={3}
                onClick={() => {
                  buzz(12);
                  setIdPickerInviteId(invite._id);
                }}
              >
                {draft.idDocument ? (
                  <Image src={draft.idDocument} alt="Govt ID" h="48px" w="72px" borderRadius="10px" objectFit="cover" flexShrink={0} />
                ) : (
                  <Center h="48px" w="72px" borderRadius="10px" bg="rgba(124, 58, 237, 0.1)" color="brand.500" flexShrink={0}>
                    <Icon as={FiCreditCard} boxSize={5} />
                  </Center>
                )}
                <Box textAlign="left" flex={1} minW={0}>
                  <Text fontSize="xs" fontWeight="800">
                    {draft.idDocument ? `${idLabel} Uploaded ✓` : `Upload ${idLabel} Photo`}
                  </Text>
                  <Text fontSize="11px" color="var(--color-text-muted)" noOfLines={1}>
                    {draft.idDocument ? "Tap to replace photo" : "Camera or gallery · clear front side"}
                  </Text>
                </Box>
                <Icon as={FiUpload} color="brand.500" boxSize={4} mr={1} />
              </Flex>

              <Flex align="center" justify="space-between" gap={3} flexWrap="wrap">
                <Box>
                  <Text fontSize="xs" fontWeight="700">Last 4 digits *</Text>
                  <HStack spacing={1} color="var(--color-text-muted)">
                    <Icon as={FiLock} boxSize={3} />
                    <Text fontSize="10px">Encrypted</Text>
                  </HStack>
                </Box>
                <Pin4Input value={draft.idLast4} onChange={(val) => setDraftField(invite._id, { idLast4: val })} />
              </Flex>
            </Box>

            {/* CUSTOMER PREVIEW MINI CARD (shows once selfie is captured) */}
            {draft.photo ? (
              <Flex
                align="center"
                gap={3}
                p={3}
                borderRadius="16px"
                bg="rgba(124, 58, 237, 0.06)"
                border="1px solid"
                borderColor="rgba(124, 58, 237, 0.18)"
              >
                <Box boxSize="38px" borderRadius="full" overflow="hidden" border="2px solid" borderColor="brand.400" flexShrink={0}>
                  <Image src={draft.photo} alt={invite.name} w="100%" h="100%" objectFit="cover" />
                </Box>
                <Box minW={0} flex={1}>
                  <HStack spacing={1}>
                    <Icon as={FiUserCheck} color="brand.500" boxSize={3} />
                    <Text fontSize="10px" fontWeight="700" color="brand.600">CUSTOMER VIEW PREVIEW</Text>
                  </HStack>
                  <Text fontSize="xs" fontWeight="800" noOfLines={1}>
                    {invite.name} · {invite.company?.name}
                  </Text>
                </Box>
              </Flex>
            ) : null}

            {/* CARD 3: CONSENT + SUBMIT */}
            <Box
              p={3.5}
              borderRadius="16px"
              bg="var(--color-surface)"
              border="1px solid"
              borderColor={step3Done ? "green.400" : "var(--color-border)"}
            >
              <Checkbox
                colorScheme="brand"
                isChecked={draft.consentAccepted}
                onChange={(e) => setDraftField(invite._id, { consentAccepted: e.target.checked })}
              >
                <Text fontSize="xs" lineHeight="1.4">
                  I confirm my selfie &amp; Govt ID are genuine and consent to verification for customer home-visit safety.
                </Text>
              </Checkbox>
            </Box>

            <Button
              h="50px"
              borderRadius="16px"
              fontSize="sm"
              fontWeight="800"
              color={canSubmit ? "white" : "var(--color-text-muted)"}
              bgGradient={canSubmit ? "linear(135deg, #5b21b6 0%, #7c3aed 100%)" : undefined}
              bg={canSubmit ? undefined : "var(--color-surface)"}
              border={canSubmit ? "none" : "1.5px solid"}
              borderColor="var(--color-border)"
              boxShadow={canSubmit ? "0 10px 24px rgba(109, 40, 217, 0.28)" : "none"}
              _hover={canSubmit ? { bgGradient: "linear(135deg, #4c1d95 0%, #6d28d9 100%)", transform: "translateY(-1px)" } : undefined}
              _disabled={{ opacity: 1, cursor: "not-allowed" }}
              leftIcon={<FiShield />}
              isLoading={submittingId === invite._id}
              loadingText="AI verifying face & ID..."
              isDisabled={!canSubmit}
              onClick={() => submitKyc(invite)}
              mt="auto"
            >
              {isPending ? "Update & Resubmit KYC" : canSubmit ? "Submit for Verification" : `Complete ${3 - doneCount} more step${3 - doneCount === 1 ? "" : "s"}`}
            </Button>
          </Flex>
        )}
      </Flex>

      <LiveSelfieModal
        isOpen={Boolean(selfieDrawerInviteId)}
        initialPhoto={selfieDrawerInviteId ? drafts[selfieDrawerInviteId]?.photo || "" : ""}
        onClose={() => setSelfieDrawerInviteId("")}
        onConfirm={(photoDataUrl) => {
          if (selfieDrawerInviteId) {
            setDraftField(selfieDrawerInviteId, { photo: photoDataUrl });
          }
        }}
      />

      <Drawer isOpen={Boolean(idPickerInviteId)} onClose={() => setIdPickerInviteId("")} placement="bottom">
        <DrawerOverlay bg="blackAlpha.500" backdropFilter="blur(2px)" />
        <DrawerContent
          borderTopRadius="24px"
          bg="var(--color-surface)"
          maxW="480px"
          mx="auto"
        >
          <DrawerBody px={5} pt={3} pb={{ base: "calc(env(safe-area-inset-bottom, 12px) + 20px)", md: 6 }}>
            <Center mb={3}>
              <Box w="40px" h="4px" borderRadius="full" bg="var(--color-border)" />
            </Center>
            <Text fontSize="md" fontWeight="800">Upload {idLabel} Photo</Text>
            <Text fontSize="xs" color="var(--color-text-muted)" mt={0.5} mb={4}>
              Choose how you want to add a clear front-side photo
            </Text>

            <SimpleGrid columns={2} spacing={3} mb={3}>
              <VStack
                as="button"
                type="button"
                spacing={2}
                p={4}
                borderRadius="16px"
                bg="var(--color-bg)"
                border="1.5px solid"
                borderColor="var(--color-border)"
                _hover={{ borderColor: "brand.400" }}
                onClick={() => idPickerInviteId && pickIdDocument(idPickerInviteId, "camera")}
              >
                <Center boxSize="46px" borderRadius="full" bg="rgba(124, 58, 237, 0.12)" color="brand.500">
                  <Icon as={FiCamera} boxSize={5} />
                </Center>
                <Text fontSize="sm" fontWeight="800">Take Photo</Text>
                <Text fontSize="11px" color="var(--color-text-muted)">Use camera now</Text>
              </VStack>

              <VStack
                as="button"
                type="button"
                spacing={2}
                p={4}
                borderRadius="16px"
                bg="var(--color-bg)"
                border="1.5px solid"
                borderColor="var(--color-border)"
                _hover={{ borderColor: "brand.400" }}
                onClick={() => idPickerInviteId && pickIdDocument(idPickerInviteId, "photos")}
              >
                <Center boxSize="46px" borderRadius="full" bg="rgba(124, 58, 237, 0.12)" color="brand.500">
                  <Icon as={FiImage} boxSize={5} />
                </Center>
                <Text fontSize="sm" fontWeight="800">Gallery</Text>
                <Text fontSize="11px" color="var(--color-text-muted)">Choose saved photo</Text>
              </VStack>
            </SimpleGrid>

            <Button
              variant="ghost"
              w="100%"
              h="42px"
              borderRadius="12px"
              fontSize="sm"
              fontWeight="700"
              onClick={() => setIdPickerInviteId("")}
            >
              Cancel
            </Button>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Box>
  );
});

export default TechnicianKycPage;

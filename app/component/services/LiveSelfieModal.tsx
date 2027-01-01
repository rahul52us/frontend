"use client";

import {
  Badge, Box, Button, Center, Drawer, DrawerBody, DrawerContent, DrawerOverlay, Flex, HStack, Icon, Image, Text, useToast, VStack,
} from "@chakra-ui/react";
import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { useEffect, useRef, useState } from "react";
import {
  FiArrowLeft, FiCamera, FiCheck, FiEye, FiRotateCcw, FiShield, FiSun, FiUser,
} from "react-icons/fi";
import { buildBase64ImageUpload } from "../../config/utils/imageUpload";

type Props = {
  isOpen: boolean;
  initialPhoto?: string;
  onClose: () => void;
  onConfirm: (photoDataUrl: string) => void;
};

const TIPS = [
  { icon: FiSun, label: "Good light" },
  { icon: FiEye, label: "Eyes open" },
  { icon: FiUser, label: "No mask/cap" },
];

export default function LiveSelfieModal({ isOpen, initialPhoto = "", onClose, onConfirm }: Props) {
  const toast = useToast({ position: "top" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<"intro" | "review">("intro");
  const [shot, setShot] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    setShot(initialPhoto || "");
    setStage(initialPhoto ? "review" : "intro");
  }, [isOpen, initialPhoto]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const payload = await buildBase64ImageUpload(file);
      const dataUrl = String(payload.buffer || "");
      if (!dataUrl) return;
      setShot(dataUrl);
      setStage("review");
    } catch {
      toast({ title: "Could not read photo", status: "error", duration: 3000 });
    }
  };

  const openFrontCamera = async () => {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("Camera")) {
      fileInputRef.current?.click();
      return;
    }

    try {
      const perms = await Camera.checkPermissions();
      if (perms.camera !== "granted") {
        const req = await Camera.requestPermissions({ permissions: ["camera"] });
        if (req.camera !== "granted") {
          toast({
            title: "Camera permission required",
            description: "Please allow Camera permission in App Settings to take your live selfie.",
            status: "warning",
            duration: 3500,
          });
          return;
        }
      }

      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });
      if (!photo?.base64String) return;
      const format = (photo.format || "jpeg").toLowerCase();
      const dataUrl = `data:image/${format};base64,${photo.base64String}`;
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `selfie_kyc_${Date.now()}.${format}`, { type: blob.type || `image/${format}` });
        const payload = await buildBase64ImageUpload(file);
        const compressed = String(payload.buffer || "");
        setShot(compressed || dataUrl);
      } catch {
        setShot(dataUrl);
      }
      setStage("review");
    } catch (error: any) {
      const msg = String(error?.message || "").toLowerCase();
      if (msg.includes("cancel")) return;
      if (msg.includes("not implemented") || msg.includes("unimplemented")) {
        fileInputRef.current?.click();
        return;
      }
      toast({ title: "Could not open camera", description: error?.message, status: "error", duration: 3000 });
    }
  };

  const handleRedo = () => {
    setStage("intro");
    setTimeout(() => {
      void openFrontCamera();
    }, 60);
  };

  const handleConfirm = () => {
    if (!shot) return;
    onConfirm(shot);
    onClose();
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="bottom" size="full">
      <DrawerOverlay bg="blackAlpha.600" />
      <DrawerContent
        position="fixed"
        inset={0}
        w="100vw"
        maxW="100vw"
        h="100vh"
        maxH="100vh"
        m={0}
        borderRadius={0}
        bg="var(--color-bg)"
        overflow="hidden"
      >
        <style>{`
          @keyframes kyc-spin { to { transform: rotate(360deg); } }
          @keyframes kyc-pulse {
            0%, 100% { transform: scale(1); opacity: 0.45; }
            50% { transform: scale(1.06); opacity: 0.85; }
          }
        `}</style>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="user"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <DrawerBody
          p={0}
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
          maxW="480px"
          w="100%"
          mx="auto"
          bg="var(--color-surface)"
        >
          {/* Clean Top Bar */}
          <Flex
            align="center"
            justify="space-between"
            px={5}
            pt={{ base: "calc(env(safe-area-inset-top, 12px) + 12px)", sm: 5 }}
            pb={3.5}
            borderBottom="1px solid"
            borderColor="var(--color-border)"
          >
            <HStack spacing={3}>
              <Center
                as="button"
                type="button"
                boxSize="38px"
                borderRadius="full"
                border="1px solid"
                borderColor="var(--color-border)"
                bg="var(--color-bg)"
                onClick={onClose}
                aria-label="Close"
              >
                <Icon as={FiArrowLeft} boxSize={4} />
              </Center>
              <Box>
                <Text fontSize="md" fontWeight="800" lineHeight="1.2">
                  {stage === "intro" ? "Live Face Check" : "Confirm Selfie"}
                </Text>
                <Text fontSize="11px" color="var(--color-text-muted)">
                  {stage === "intro" ? "Matched with your Govt ID" : "Check clarity before saving"}
                </Text>
              </Box>
            </HStack>

            <Badge
              borderRadius="full"
              px={2.5}
              py={1}
              fontSize="10px"
              fontWeight="800"
              colorScheme={stage === "review" ? "green" : "purple"}
            >
              {stage === "review" ? "Ready ✓" : "Step 1 of 2"}
            </Badge>
          </Flex>

          {/* Biometric Scanner Centerpiece */}
          <VStack flex={1} justify="center" spacing={6} px={5} py={4}>
            <Box position="relative" boxSize="248px" display="grid" placeItems="center">
              {/* Soft radial glow */}
              <Box
                position="absolute"
                inset="8px"
                borderRadius="full"
                bg="radial-gradient(circle, rgba(124, 58, 237, 0.14) 0%, rgba(124, 58, 237, 0) 70%)"
                pointerEvents="none"
              />

              {/* 4 Corner Scanner Brackets */}
              <Box position="absolute" top={0} left={0} boxSize="28px" borderTop="3px solid" borderLeft="3px solid" borderColor={stage === "review" ? "green.400" : "brand.400"} borderTopLeftRadius="14px" pointerEvents="none" />
              <Box position="absolute" top={0} right={0} boxSize="28px" borderTop="3px solid" borderRight="3px solid" borderColor={stage === "review" ? "green.400" : "brand.400"} borderTopRightRadius="14px" pointerEvents="none" />
              <Box position="absolute" bottom={0} left={0} boxSize="28px" borderBottom="3px solid" borderLeft="3px solid" borderColor={stage === "review" ? "green.400" : "brand.400"} borderBottomLeftRadius="14px" pointerEvents="none" />
              <Box position="absolute" bottom={0} right={0} boxSize="28px" borderBottom="3px solid" borderRight="3px solid" borderColor={stage === "review" ? "green.400" : "brand.400"} borderBottomRightRadius="14px" pointerEvents="none" />

              {/* Animated Ring */}
              <Box
                position="absolute"
                inset="14px"
                borderRadius="full"
                border="2.5px dashed"
                borderColor={stage === "review" ? "green.400" : "brand.300"}
                pointerEvents="none"
                style={{
                  animation: stage === "review" ? "kyc-spin 22s linear infinite" : "kyc-pulse 2.4s ease-in-out infinite",
                }}
              />

              {/* Clickable Selfie Circle */}
              <Box
                as="button"
                type="button"
                position="relative"
                zIndex={2}
                boxSize="196px"
                borderRadius="full"
                overflow="hidden"
                bg="var(--color-bg)"
                border="3px solid"
                borderColor={shot ? "green.400" : "var(--color-surface)"}
                boxShadow="0 12px 32px rgba(15, 23, 42, 0.08)"
                cursor="pointer"
                onClick={openFrontCamera}
              >
                {shot ? (
                  <Image src={shot} alt="Captured selfie" w="100%" h="100%" objectFit="cover" />
                ) : (
                  <VStack h="100%" justify="center" spacing={2.5} px={4}>
                    <Center
                      boxSize="60px"
                      borderRadius="full"
                      bgGradient="linear(135deg, #6d28d9 0%, #7c3aed 100%)"
                      color="white"
                      boxShadow="0 8px 20px rgba(109, 40, 217, 0.28)"
                    >
                      <Icon as={FiCamera} boxSize={6} />
                    </Center>
                    <Box textAlign="center">
                      <Text fontSize="sm" fontWeight="800">Tap to Capture</Text>
                      <Text fontSize="11px" color="var(--color-text-muted)">Front camera selfie</Text>
                    </Box>
                  </VStack>
                )}
              </Box>

              {stage === "review" && shot ? (
                <Center
                  position="absolute"
                  bottom="18px"
                  right="18px"
                  zIndex={3}
                  pointerEvents="none"
                  boxSize="44px"
                  borderRadius="full"
                  bg="green.500"
                  color="white"
                  border="3px solid"
                  borderColor="var(--color-surface)"
                  boxShadow="0 4px 12px rgba(34, 197, 94, 0.35)"
                >
                  <Icon as={FiCheck} boxSize={5} />
                </Center>
              ) : null}
            </Box>

            {/* 3 Quick Tips Row */}
            <HStack spacing={2} justify="center" flexWrap="wrap">
              {TIPS.map((tip) => (
                <HStack
                  key={tip.label}
                  spacing={1.5}
                  px={3}
                  py={1.5}
                  borderRadius="full"
                  bg="var(--color-bg)"
                  border="1px solid"
                  borderColor="var(--color-border)"
                >
                  <Icon as={tip.icon} color="brand.500" boxSize={3.5} />
                  <Text fontSize="11px" fontWeight="700">{tip.label}</Text>
                </HStack>
              ))}
            </HStack>
          </VStack>

          {/* Bottom Actions */}
          <Box
            px={5}
            pt={3}
            pb={{ base: "calc(env(safe-area-inset-bottom, 14px) + 18px)", sm: 5 }}
            borderTop="1px solid"
            borderColor="var(--color-border)"
            bg="var(--color-surface)"
          >
            {stage === "intro" ? (
              <HStack justify="center" spacing={1.5} color="var(--color-text-muted)" py={1}>
                <Icon as={FiShield} boxSize={3.5} color="brand.500" />
                <Text fontSize="xs" fontWeight="600">
                  Camera-only · verified securely for customer safety
                </Text>
              </HStack>
            ) : (
              <HStack spacing={3}>
                <Button
                  variant="outline"
                  h="50px"
                  borderRadius="16px"
                  px={5}
                  fontWeight="700"
                  leftIcon={<FiRotateCcw />}
                  onClick={handleRedo}
                >
                  Redo
                </Button>
                <Button
                  h="50px"
                  borderRadius="16px"
                  flex={1}
                  fontWeight="800"
                  color="white"
                  bgGradient="linear(135deg, #5b21b6 0%, #7c3aed 100%)"
                  boxShadow="0 8px 20px rgba(109, 40, 217, 0.28)"
                  _hover={{ bgGradient: "linear(135deg, #4c1d95 0%, #6d28d9 100%)" }}
                  leftIcon={<FiCheck />}
                  onClick={handleConfirm}
                >
                  Use This Selfie
                </Button>
              </HStack>
            )}
          </Box>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

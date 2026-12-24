"use client";

import {
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Image,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { Capacitor } from "@capacitor/core";
import React, { useEffect, useState } from "react";
import { FaFacebookF, FaTelegramPlane, FaTwitter, FaWhatsapp } from "react-icons/fa";
import { FiCheck, FiCopy, FiLink, FiShare2 } from "react-icons/fi";
import { SHARE_SHEET_EVENT, shareNativeSystem, ShareSheetPayload } from "../../../utils/shareUtils";

const ShareSheetHost: React.FC = () => {
  const toast = useToast();
  const [payload, setPayload] = useState<ShareSheetPayload | null>(null);
  const [copied, setCopied] = useState(false);

  const cardBg = useColorModeValue("white", "#0F172A");
  const borderCol = useColorModeValue("gray.200", "gray.700");
  const titleCol = useColorModeValue("gray.900", "white");
  const subText = useColorModeValue("gray.500", "gray.400");
  const previewBg = useColorModeValue("purple.50", "rgba(139, 92, 246, 0.1)");
  const urlBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const tileHoverBg = useColorModeValue("gray.50", "whiteAlpha.100");

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const handler = (event: Event) => {
      const custom = event as CustomEvent<ShareSheetPayload>;
      if (custom.detail?.url) {
        setCopied(false);
        setPayload(custom.detail);
      }
    };
    window.addEventListener(SHARE_SHEET_EVENT, handler);
    return () => window.removeEventListener(SHARE_SHEET_EVENT, handler);
  }, []);

  if (Capacitor.isNativePlatform() || !payload) return null;

  const fullMessage = `${payload.text} ${payload.url}`.trim();
  const encodedUrl = encodeURIComponent(payload.url);
  const encodedText = encodeURIComponent(payload.text);
  const encodedFull = encodeURIComponent(fullMessage);

  const openExternal = (href: string) => {
    window.open(href, "_blank", "noopener,noreferrer");
    setPayload(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload.url);
      setCopied(true);
      toast({
        title: "Link copied!",
        description: "Share anywhere with your friends.",
        status: "success",
        duration: 2000,
      });
      setTimeout(() => setPayload(null), 650);
    } catch {
      toast({ title: "Could not copy link", status: "warning", duration: 2000 });
    }
  };

  const handleNativeBrowserShare = async () => {
    try {
      await shareNativeSystem(payload);
      setPayload(null);
    } catch {
      // dismissed
    }
  };

  const canBrowserShare =
    Capacitor.isNativePlatform() ||
    (typeof navigator !== "undefined" && typeof navigator.share === "function");

  const platforms = [
    {
      label: "WhatsApp",
      icon: FaWhatsapp,
      bg: "#25D366",
      shadow: "0 6px 14px rgba(37, 211, 102, 0.28)",
      href: `https://wa.me/?text=${encodedFull}`,
    },
    {
      label: "Telegram",
      icon: FaTelegramPlane,
      bg: "#0088CC",
      shadow: "0 6px 14px rgba(0, 136, 204, 0.28)",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      label: "Facebook",
      icon: FaFacebookF,
      bg: "#1877F2",
      shadow: "0 6px 14px rgba(24, 119, 242, 0.28)",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: "X",
      icon: FaTwitter,
      bg: "#1DA1F2",
      shadow: "0 6px 14px rgba(29, 161, 242, 0.28)",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    },
  ];

  return (
    <Modal isOpen={Boolean(payload)} onClose={() => setPayload(null)} isCentered size="sm">
      <ModalOverlay backdropFilter="blur(6px)" bg="blackAlpha.500" />
      <ModalContent
        bg={cardBg}
        borderRadius="24px"
        border="1px solid"
        borderColor={borderCol}
        boxShadow="0 20px 50px rgba(15, 23, 42, 0.22)"
        mx={3}
        overflow="hidden"
      >
        <ModalHeader pt={5} pb={2}>
          <HStack spacing={3}>
            <Flex
              w="40px"
              h="40px"
              borderRadius="12px"
              bg="purple.50"
              _dark={{ bg: "rgba(139, 92, 246, 0.18)" }}
              align="center"
              justify="center"
              flexShrink={0}
              overflow="hidden"
              p={1.5}
            >
              <Image
                src="/images/business-sahayata-logo.svg"
                alt="Business Sahayata"
                w="full"
                h="full"
                objectFit="contain"
              />
            </Flex>
            <Box>
              <Text fontSize="md" fontWeight="800" color={titleCol} lineHeight="1.2">
                Share with Friends
              </Text>
              <Text fontSize="11px" fontWeight="500" color={subText} mt={0.5}>
                Send this link via WhatsApp or social apps
              </Text>
            </Box>
          </HStack>
        </ModalHeader>
        <ModalCloseButton top={4} right={4} borderRadius="full" />

        <ModalBody pb={5} pt={2}>
          {/* Message Preview Card (with optional Product/Shop Thumbnail) */}
          <Flex
            align="center"
            gap={3}
            p={3}
            mb={4}
            borderRadius="14px"
            bg={previewBg}
            border="1px dashed"
            borderColor="purple.300"
            _dark={{ borderColor: "purple.700" }}
          >
            {payload.imageUrl && (
              <Image
                src={payload.imageUrl}
                fallbackSrc="/images/business-sahayata-logo.svg"
                alt={payload.title}
                w="46px"
                h="46px"
                borderRadius="10px"
                objectFit="cover"
                flexShrink={0}
                bg="white"
              />
            )}
            <Text fontSize="xs" fontWeight="600" color={titleCol} noOfLines={2}>
              {payload.text}
            </Text>
          </Flex>

          {/* Circular Icon Dock */}
          <SimpleGrid columns={4} spacing={2} mb={4}>
            {platforms.map((item) => (
              <VStack
                key={item.label}
                as="button"
                type="button"
                spacing={1.5}
                p={2}
                borderRadius="16px"
                transition="all 0.18s ease"
                _hover={{ bg: tileHoverBg, transform: "translateY(-2px)" }}
                _active={{ transform: "scale(0.96)" }}
                onClick={() => openExternal(item.href)}
              >
                <Flex
                  w="48px"
                  h="48px"
                  borderRadius="full"
                  bg={item.bg}
                  color="white"
                  align="center"
                  justify="center"
                  boxShadow={item.shadow}
                >
                  <Icon as={item.icon} boxSize={5} />
                </Flex>
                <Text fontSize="11px" fontWeight="700" color={titleCol}>
                  {item.label}
                </Text>
              </VStack>
            ))}
          </SimpleGrid>

          {/* Copy Link Bar */}
          <VStack spacing={2.5} align="stretch">
            <Flex
              align="center"
              justify="space-between"
              pl={3}
              pr={1.5}
              py={1.5}
              borderRadius="14px"
              bg={urlBg}
              border="1px solid"
              borderColor={borderCol}
              gap={2}
            >
              <HStack spacing={2} minW={0} flex={1}>
                <Icon as={FiLink} color={subText} boxSize={3.5} flexShrink={0} />
                <Text fontSize="11px" color={subText} noOfLines={1}>
                  {payload.url}
                </Text>
              </HStack>
              <Button
                size="xs"
                h="30px"
                px={3}
                colorScheme={copied ? "green" : "purple"}
                borderRadius="10px"
                fontWeight="700"
                leftIcon={<Icon as={copied ? FiCheck : FiCopy} boxSize={3} />}
                onClick={() => void handleCopy()}
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            </Flex>

            {canBrowserShare && (
              <Button
                size="sm"
                h="38px"
                variant="outline"
                borderRadius="12px"
                fontWeight="700"
                fontSize="xs"
                leftIcon={<Icon as={FiShare2} boxSize={3.5} />}
                onClick={() => void handleNativeBrowserShare()}
              >
                More Apps
              </Button>
            )}
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};

export default ShareSheetHost;

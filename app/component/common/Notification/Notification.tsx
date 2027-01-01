"use client";

import { useCallback, useEffect } from "react";
import { observer } from "mobx-react-lite";
import {
  Box, Center, Flex, Icon, IconButton, Image as ChakraImage, Text, ToastPosition, useToast,
} from "@chakra-ui/react";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";
import stores from "../../../store/stores";

type ToastStatus = "success" | "error" | "warning" | "info" | "loading" | string | undefined;

const STATUS_STYLE: Record<string, { icon: any; accent: string; tint: string; ring: string }> = {
  success: {
    icon: FiCheckCircle,
    accent: "#16a34a",
    tint: "rgba(34, 197, 94, 0.12)",
    ring: "rgba(34, 197, 94, 0.28)",
  },
  error: {
    icon: FiAlertCircle,
    accent: "#dc2626",
    tint: "rgba(239, 68, 68, 0.12)",
    ring: "rgba(239, 68, 68, 0.28)",
  },
  warning: {
    icon: FiAlertTriangle,
    accent: "#ea580c",
    tint: "rgba(249, 115, 22, 0.12)",
    ring: "rgba(249, 115, 22, 0.28)",
  },
  info: {
    icon: FiInfo,
    accent: "#7c3aed",
    tint: "rgba(124, 58, 237, 0.12)",
    ring: "rgba(124, 58, 237, 0.28)",
  },
};

export function AppToastCard({
  title,
  description,
  status,
  image,
  duration = 3500,
  onClose,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  status?: ToastStatus;
  image?: string;
  duration?: number;
  onClose?: () => void;
}) {
  const tone = STATUS_STYLE[String(status || "info")] || STATUS_STYLE.info;

  return (
    <Box
      position="relative"
      overflow="hidden"
      mt="env(safe-area-inset-top, 0px)"
      w={{ base: "calc(100vw - 24px)", sm: "auto" }}
      minW={{ sm: "310px" }}
      maxW="400px"
      bg="var(--color-surface)"
      backdropFilter="blur(12px)"
      color="var(--color-text-primary)"
      border="1px solid"
      borderColor="var(--color-border)"
      borderRadius="16px"
      boxShadow="0 16px 36px rgba(15, 23, 42, 0.16)"
      style={{ animation: "app-toast-enter 0.24s cubic-bezier(0.22, 1, 0.36, 1)" }}
      sx={{
        "&:hover .app-toast-bar": {
          animationPlayState: "paused",
        },
      }}
    >
      <style>{`
        @keyframes app-toast-enter {
          from { opacity: 0; transform: translateY(-10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes app-toast-progress {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>

      {/* Left colored accent bar + subtle gradient wash */}
      <Box position="absolute" left={0} top={0} bottom={0} w="4px" bg={tone.accent} />
      <Box
        position="absolute"
        inset={0}
        pointerEvents="none"
        style={{ background: `linear-gradient(90deg, ${tone.tint} 0%, transparent 45%)` }}
      />

      <Flex position="relative" align="center" gap={3} pl={4} pr={2.5} py={2.5}>
        {image ? (
          <Box boxSize="38px" borderRadius="12px" overflow="hidden" flexShrink={0} border="1px solid" borderColor={tone.ring}>
            <ChakraImage src={image} alt="" w="100%" h="100%" objectFit="cover" />
          </Box>
        ) : (
          <Center
            boxSize="34px"
            borderRadius="11px"
            bg={tone.tint}
            color={tone.accent}
            border="1px solid"
            borderColor={tone.ring}
            flexShrink={0}
          >
            <Icon as={tone.icon} boxSize={4} />
          </Center>
        )}

        <Box flex={1} minW={0}>
          {title ? (
            <Text fontWeight="800" fontSize="13px" lineHeight="1.3" noOfLines={2}>
              {title}
            </Text>
          ) : null}
          {description ? (
            <Text fontSize="11.5px" color="var(--color-text-muted)" lineHeight="1.35" mt={title ? 0.5 : 0} noOfLines={3}>
              {description}
            </Text>
          ) : null}
        </Box>

        {onClose ? (
          <IconButton
            aria-label="Close notification"
            icon={<FiX size={14} />}
            size="xs"
            variant="ghost"
            borderRadius="full"
            color="var(--color-text-muted)"
            _hover={{ bg: tone.tint, color: tone.accent }}
            flexShrink={0}
            onClick={onClose}
          />
        ) : null}
      </Flex>

      {/* Auto-dismiss progress bar */}
      <Box
        className="app-toast-bar"
        h="2.5px"
        w="100%"
        bg={tone.accent}
        opacity={0.75}
        transformOrigin="left"
        style={{ animation: `app-toast-progress ${duration}ms linear forwards` }}
      />
    </Box>
  );
}

export const renderAppToast = (props: any) => (
  <AppToastCard
    title={props.title}
    description={props.description}
    status={props.status}
    duration={props.duration || 3500}
    onClose={props.onClose}
  />
);

const Notification = observer(() => {
  const {
    auth: { notification, closeNotication, user },
    notificationStore,
  } = stores;
  const toast = useToast();

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (userId) {
      notificationStore.init(userId);
      return;
    }

    notificationStore.dispose();
  }, [user?._id, user?.id, notificationStore]);

  const clearToast = useCallback(
    (toastId: string | number | undefined) => {
      closeNotication();
      if (toastId !== undefined) toast.close(toastId);
    },
    [closeNotication, toast]
  );

  useEffect(() => {
    if (!notification) return;

    const duration = notification.duration || 4000;
    const toastId = toast({
      title: notification.title,
      description: notification.message,
      status: notification.type,
      duration,
      isClosable: true,
      position: notification.placement
        ? (notification.placement as ToastPosition)
        : "top",
      render: ({ onClose }) => (
        <AppToastCard
          title={notification.title}
          description={notification.message}
          status={notification.type}
          image={notification.image}
          duration={duration}
          onClose={() => {
            onClose();
            closeNotication();
          }}
        />
      ),
    });

    const timer = setTimeout(() => {
      clearToast(toastId);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [notification, toast, clearToast, closeNotication]);

  return null;
});

export default Notification;

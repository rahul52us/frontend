import { useCallback, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { useToast, ToastPosition, Box, Text, Image as ChakraImage } from "@chakra-ui/react";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo } from "react-icons/fi";
import stores from "../../../store/stores";

const getNotificationIcon = (type?: string) => {
  switch (type) {
    case "success":
      return <FiCheckCircle size={24} color="white" />;
    case "error":
      return <FiAlertCircle size={24} color="white" />;
    case "info":
      return <FiInfo size={24} color="white" />;
    case "warning":
      return <FiAlertTriangle size={24} color="white" />;
    default:
      return null;
  }
};

const getBgColor = (type?: string) => {
  switch (type) {
    case "success":
      return "green.500";
    case "error":
      return "red.500";
    case "info":
      return "blue.500";
    case "warning":
      return "orange.500";
    default:
      return "gray.500";
  }
};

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

    const duration = notification.duration || 5000;
    const toastId = toast({
      title: notification.title,
      description: notification.message,
      status: notification.type,
      duration,
      isClosable: true,
      position: notification.placement
        ? (notification.placement as ToastPosition)
        : "top-right",
      containerStyle: {
        borderRadius: "12px",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
      },
      render: () => (
        <Box
          bg={getBgColor(notification.type)}
          color="white"
          borderRadius="12px"
          boxShadow="lg"
          p={4}
          maxWidth="400px"
          fontSize="sm"
          display="flex"
          alignItems="center"
          gap={3}
          transition="all 0.3s ease"
          _hover={{
            transform: "translateY(-4px)",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)",
          }}
        >
          {notification.image ? (
            <Box mr={3} boxSize="40px" flexShrink={0}>
              <ChakraImage
                src={notification.image}
                alt=""
                w="100%"
                h="100%"
                objectFit="cover"
                borderRadius="md"
              />
            </Box>
          ) : (
            getNotificationIcon(notification.type)
          )}
          <Box>
            <Text fontWeight="bold" fontSize="lg">
              {notification.title}
            </Text>
            <Text fontSize="sm" opacity="0.9">
              {notification.message}
            </Text>
          </Box>
        </Box>
      ),
    });

    const timer = setTimeout(() => {
      clearToast(toastId);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [notification, toast, clearToast]);

  return null;
});

export default Notification;

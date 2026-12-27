"use client";

import {
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Spinner,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { formatDistanceToNow } from "date-fns";
import { useRouter } from "next/navigation";
import stores from "../../../../../store/stores";

const NotificationPopover = observer(({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const popoverBg = useColorModeValue("white", "gray.800");
  const headerBg = useColorModeValue("gray.50", "gray.900");
  const borderCol = useColorModeValue("gray.200", "gray.700");
  const titleColor = useColorModeValue("gray.800", "gray.100");
  const messageColor = useColorModeValue("gray.600", "gray.300");
  const unreadBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const readHoverBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const unreadHoverBg = useColorModeValue("blue.100", "whiteAlpha.200");
  const {
    auth: { user },
    notificationStore: {
      items,
      unreadCount,
      loading,
      page,
      totalPages,
      status,
      fetchList,
      markRead,
      markAllRead,
    },
  } = stores;

  const handleOpen = async () => {
    await fetchList({
      status,
      page: 1,
      force: true,
    });
  };

  const setFilter = async (nextStatus: "all" | "unread") => {
    await fetchList({
      status: nextStatus,
      page: 1,
    });
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    if (status === "unread") {
      await fetchList({ status: "unread", page: 1 });
    }
  };

  const handleItemClick = async (item: any) => {
    if (!item?.isRead) {
      await markRead(item._id);
    }

    const rawActionUrl = String(item?.actionUrl || "").trim();
    if (rawActionUrl && /^(https?:\/\/|\/(?!\/))/i.test(rawActionUrl)) {
      const hasCompany = Boolean(user?.company?._id || user?.company);
      const rawRoles = Array.isArray(user?.role) ? user.role : [user?.role, user?.type].filter(Boolean);
      const isSuperAdmin = rawRoles.includes("superAdmin");
      const isSellerLike = user?.type === "seller" || rawRoles.includes("admin") || isSuperAdmin;
      const isBuyerLike = !isSellerLike && !hasCompany;

      if (rawActionUrl === "/dashboard/orders" && isBuyerLike) {
        router.push("/account?tab=orders");
        return;
      }

      if (/^https?:\/\//i.test(rawActionUrl)) {
        window.open(rawActionUrl, "_blank", "noopener,noreferrer");
        return;
      }

      router.push(rawActionUrl);
    }
  };

  const handlePageChange = async (nextPage: number) => {
    await fetchList({
      status,
      page: nextPage,
    });
  };

  const renderTime = (value?: string) => {
    if (!value) {
      return "";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return formatDistanceToNow(date, { addSuffix: true });
  };

  return (
    <Popover placement="bottom-end" onOpen={handleOpen}>
      <PopoverTrigger>{children}</PopoverTrigger>

      <PopoverContent
        w="360px"
        borderRadius="lg"
        boxShadow="2xl"
        bg={popoverBg}
        border="1px solid"
        borderColor={borderCol}
        overflow="hidden"
      >
        <Box px={4} py={3} bg={headerBg} borderBottom="1px solid" borderColor={borderCol}>
          <Flex justify="space-between" align="center" mb={2}>
            <Text fontSize="sm" fontWeight="700" color={titleColor}>
              Notifications
            </Text>
            <Text fontSize="xs" color="gray.500">
              Unread: {unreadCount}
            </Text>
          </Flex>

          <HStack spacing={2}>
            <Button
              size="xs"
              variant={status === "all" ? "solid" : "outline"}
              colorScheme="brand"
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              size="xs"
              variant={status === "unread" ? "solid" : "outline"}
              colorScheme="brand"
              onClick={() => setFilter("unread")}
            >
              Unread
            </Button>
            <Button size="xs" variant="ghost" ml="auto" onClick={handleMarkAllRead} isDisabled={unreadCount === 0}>
              Mark all read
            </Button>
          </HStack>
        </Box>

        <PopoverBody p={0} maxH="420px" overflowY="auto">
          {loading ? (
            <Flex py={8} justify="center">
              <Spinner size="sm" color="var(--color-primary)" />
            </Flex>
          ) : items.length === 0 ? (
            <Box py={10} textAlign="center">
              <Text fontSize="sm" color="gray.500">
                No notifications
              </Text>
            </Box>
          ) : (
            <VStack spacing={0} align="stretch">
              {items.map((item, index) => (
                <Box
                  key={item._id}
                  px={4}
                  py={3}
                  cursor="pointer"
                  bg={item.isRead ? popoverBg : unreadBg}
                  _hover={{ bg: item.isRead ? readHoverBg : unreadHoverBg }}
                  transition="background 0.15s ease"
                  onClick={() => handleItemClick(item)}
                >
                  <Flex justify="space-between" align="start" mb={1} gap={2}>
                    <Text fontSize="sm" fontWeight={item.isRead ? "500" : "700"} color={titleColor} noOfLines={2}>
                      {item.title}
                    </Text>
                    <Text fontSize="xs" color="gray.400" ml={2} whiteSpace="nowrap" flexShrink={0}>
                      {renderTime(item.createdAt)}
                    </Text>
                  </Flex>
                  {(item?.meta?.itemSummary || item?.meta?.companyName || item?.meta?.buyerName) && (
                    <Text fontSize="xs" fontWeight="600" color="var(--color-primary)" mb={0.5} noOfLines={1}>
                      {[item?.meta?.itemSummary, item?.meta?.companyName || item?.meta?.buyerName]
                        .filter(Boolean)
                        .join(" • ")}
                    </Text>
                  )}
                  <Text fontSize="xs" color={messageColor} lineHeight="1.5" noOfLines={3}>
                    {item.message}
                  </Text>

                  {index !== items.length - 1 && <Divider mt={3} />}
                </Box>
              ))}
            </VStack>
          )}
        </PopoverBody>

        <Box borderTop="1px solid" borderColor={borderCol} px={4} py={2}>
          <Flex justify="space-between" align="center">
            <Text fontSize="xs" color="gray.500">
              Page {page} of {Math.max(totalPages, 1)}
            </Text>
            <HStack spacing={2}>
              <Button size="xs" variant="outline" onClick={() => handlePageChange(page - 1)} isDisabled={page <= 1 || loading}>
                Prev
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => handlePageChange(page + 1)}
                isDisabled={page >= totalPages || totalPages === 0 || loading}
              >
                Next
              </Button>
            </HStack>
          </Flex>
        </Box>
      </PopoverContent>
    </Popover>
  );
});

export default NotificationPopover;

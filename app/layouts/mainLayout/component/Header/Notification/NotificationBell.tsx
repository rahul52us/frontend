"use client";

import { Box, IconButton, Badge, useColorModeValue } from "@chakra-ui/react";
import { FiBell } from "react-icons/fi";
import NotificationPopover from "./NotificationPopover";
import { observer } from "mobx-react-lite";
import stores from "../../../../../store/stores";

interface NotificationBellProps {
  count?: number;
}

const NotificationBell = ({ count }: NotificationBellProps) => {
  const unreadCount = stores.notificationStore.unreadCount;
  const badgeCount = typeof count === "number" ? count : unreadCount;
  const iconColor = useColorModeValue("gray.700", "var(--color-text-primary)");

  return (
    <NotificationPopover>
      <Box position="relative">
        <IconButton
          icon={<FiBell size={18} />}
          aria-label="Notifications"
          size="sm"
          variant="ghost"
          borderRadius="full"
          color={iconColor}
          _hover={{ bg: "var(--color-primary-soft)", color: "var(--color-primary)" }}
        />

        {badgeCount > 0 && (
          <Badge
            position="absolute"
            top="-2px"
            right="-2px"
            bg="red.500"
            color="white"
            borderRadius="full"
            fontSize="10px"
            fontWeight="bold"
            px={1.5}
            minW="18px"
            h="18px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            border="2px solid white"
            pointerEvents="none"
          >
            {badgeCount > 9 ? "9+" : badgeCount}
          </Badge>
        )}
      </Box>
    </NotificationPopover>
  );
};

export default observer(NotificationBell);

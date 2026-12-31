"use client";

import { Button, Flex, Icon, Text } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { FiWifiOff } from "react-icons/fi";
import { clearLoadFailures, hasLoadFailure, subscribeToLoadStatus } from "../../../utils/loadStatus";

/** Tells the user that some data is missing, so zeros and empty lists are not taken as real. */
export default function LoadErrorBanner() {
  const pathname = usePathname();
  const failed = useSyncExternalStore(subscribeToLoadStatus, hasLoadFailure, () => false);

  useEffect(() => clearLoadFailures, [pathname]);

  if (!failed) return null;

  return (
    <Flex
      role="alert"
      position="fixed"
      left="50%"
      transform="translateX(-50%)"
      bottom={{ base: "calc(96px + env(safe-area-inset-bottom))", md: "24px" }}
      zIndex={1200}
      w={{ base: "calc(100% - 24px)", sm: "auto" }}
      maxW="480px"
      align="center"
      gap={3}
      px={4}
      py={3}
      bg="gray.800"
      color="white"
      borderRadius="xl"
      boxShadow="lg"
    >
      <Icon as={FiWifiOff} boxSize={5} flexShrink={0} />
      <Text fontSize="sm" fontWeight="600" flex="1">
        Some data could not load, so this page is incomplete.
      </Text>
      <Button size="sm" flexShrink={0} colorScheme="brand" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </Flex>
  );
}

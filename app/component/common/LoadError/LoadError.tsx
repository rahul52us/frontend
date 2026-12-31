"use client";

import { Button, Icon, Text, VStack } from "@chakra-ui/react";
import { useEffect } from "react";
import { FiRefreshCw, FiWifiOff } from "react-icons/fi";
import { registerInlineError } from "../../../utils/loadStatus";

/** Shown when a list could not be loaded, so it is never mistaken for an empty one. */
export default function LoadError({ onRetry }: { onRetry: () => void }) {
  useEffect(registerInlineError, []);

  return (
    <VStack
      w="full"
      py={12}
      px={4}
      spacing={2.5}
      textAlign="center"
      bg="var(--color-surface)"
      border="1px dashed"
      borderColor="var(--color-border)"
      borderRadius="2xl"
      role="alert"
    >
      <Icon as={FiWifiOff} boxSize={7} color="var(--color-primary)" />
      <Text fontSize="md" fontWeight="800" color="var(--color-text)">
        Could not load right now
      </Text>
      <Text fontSize="sm" color="var(--color-text-muted)" maxW="sm">
        Please check your internet, or wait a minute and try again.
      </Text>
      <Button size="sm" colorScheme="brand" leftIcon={<FiRefreshCw />} onClick={onRetry}>
        Try again
      </Button>
    </VStack>
  );
}

import React, { memo } from "react";
import { Badge, Box, Flex, HStack, Icon, SimpleGrid, Text, VStack } from "@chakra-ui/react";
import { FiCheckCircle, FiClock } from "react-icons/fi";
import { ORDER_PROGRESS_STEPS, TIMELINE_DATE_FORMATTER } from "./utils/orderTracking";

interface OrderTrackingPanelProps {
  normalizedOrderStatus: string;
  currentStepIndex: number;
  stageSummary: { owner: string; message: string };
  statusHistory?: any[];
}

const OrderTrackingPanel = ({
  normalizedOrderStatus,
  currentStepIndex,
  stageSummary,
  statusHistory,
}: OrderTrackingPanelProps) => {
  return (
    <Box
      mt={3.5}
      p={3.5}
      borderRadius="xl"
      bg="var(--color-surface-soft)"
      borderWidth="1px"
      borderColor="var(--color-border)"
    >
      <Flex
        justify="space-between"
        align={{ base: "start", sm: "center" }}
        direction={{ base: "column", sm: "row" }}
        gap={1.5}
        mb={2.5}
      >
        <Text fontSize="xs" fontWeight="800" textTransform="uppercase" letterSpacing="0.05em" color="var(--color-primary)">
          Order Tracking & History
        </Text>
        <Badge colorScheme="blue" borderRadius="full" px={2.5} py={0.5} fontSize="2xs">
          {stageSummary.owner}
        </Badge>
      </Flex>

      <Text fontSize="xs" color="var(--color-text-secondary)" mb={3}>
        {stageSummary.message}
      </Text>

      {currentStepIndex >= 0 && (
        <SimpleGrid columns={{ base: 2, sm: 3, md: 6 }} spacing={2} mb={3.5}>
          {ORDER_PROGRESS_STEPS.map((step, idx) => {
            const isCompleted =
              idx < currentStepIndex || (idx === currentStepIndex && normalizedOrderStatus === "delivered");
            const isCurrent = idx === currentStepIndex && normalizedOrderStatus !== "delivered";
            return (
              <Box
                key={step.key}
                p={2}
                borderRadius="lg"
                borderWidth="1px"
                borderColor={isCurrent ? "var(--color-primary)" : isCompleted ? "green.300" : "var(--color-border)"}
                bg={isCurrent || isCompleted ? "var(--color-surface)" : "transparent"}
                opacity={idx > currentStepIndex ? 0.6 : 1}
              >
                <HStack spacing={1.5}>
                  <Icon
                    as={isCompleted ? FiCheckCircle : FiClock}
                    boxSize={3}
                    color={isCompleted ? "green.500" : isCurrent ? "var(--color-primary)" : "var(--color-text-secondary)"}
                  />
                  <Text
                    fontSize="2xs"
                    fontWeight={isCurrent || isCompleted ? "700" : "500"}
                    color={isCurrent ? "var(--color-primary)" : "var(--color-text-primary)"}
                    noOfLines={1}
                  >
                    {step.label}
                  </Text>
                </HStack>
              </Box>
            );
          })}
        </SimpleGrid>
      )}

      {Array.isArray(statusHistory) && statusHistory.length > 0 && (
        <VStack align="stretch" spacing={2} pt={2} borderTop="1px dashed" borderColor="var(--color-border)">
          {statusHistory.map((hist: any, idx: number) => (
            <Flex key={idx} justify="space-between" align="start" gap={2} fontSize="xs">
              <Box>
                <Text fontWeight="700" color="var(--color-text-primary)" textTransform="capitalize">
                  {String(hist?.status || "").replace(/_/g, " ")}
                </Text>
                {hist?.remarks && (
                  <Text color="var(--color-text-secondary)">
                    {hist.remarks}
                    {hist?.actorRole ? ` • by ${hist.actorRole}` : ""}
                  </Text>
                )}
              </Box>
              {hist?.timestamp && (
                <Text color="var(--color-text-secondary)" flexShrink={0}>
                  {TIMELINE_DATE_FORMATTER.format(new Date(hist.timestamp))}
                </Text>
              )}
            </Flex>
          ))}
        </VStack>
      )}
    </Box>
  );
};

export default memo(OrderTrackingPanel);

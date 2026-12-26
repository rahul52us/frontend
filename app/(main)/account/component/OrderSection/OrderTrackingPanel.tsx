import React, { memo } from "react";
import { Badge, Box, Flex, HStack, Icon, Text, VStack } from "@chakra-ui/react";
import { FiCheck, FiPackage } from "react-icons/fi";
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
  const filteredHistory = Array.isArray(statusHistory)
    ? statusHistory.filter((h, _, arr) => {
        const st = String(h?.status || "").toLowerCase();
        if (st === "initialized" && arr.length > 1) return false;
        return true;
      })
    : [];

  return (
    <Box
      mt={3}
      p={{ base: 3.5, sm: 4 }}
      borderRadius="2xl"
      bgGradient="linear(to-br, rgba(109, 40, 217, 0.05), rgba(13, 148, 136, 0.05))"
      borderWidth="1px"
      borderColor="purple.200"
      _dark={{ borderColor: "whiteAlpha.200" }}
    >
      {/* Header */}
      <Flex
        justify="space-between"
        align={{ base: "start", sm: "center" }}
        direction={{ base: "column", sm: "row" }}
        gap={1.5}
        mb={2}
      >
        <HStack spacing={2}>
          <Flex
            w="24px"
            h="24px"
            borderRadius="lg"
            bg="purple.50"
            _dark={{ bg: "whiteAlpha.100" }}
            color="var(--color-primary)"
            align="center"
            justify="center"
          >
            <Icon as={FiPackage} boxSize={3.5} />
          </Flex>
          <Text
            fontSize="xs"
            fontWeight="800"
            textTransform="uppercase"
            letterSpacing="0.06em"
            color="var(--color-primary)"
          >
            Live Order Tracking
          </Text>
        </HStack>

        <Badge
          variant="solid"
          bg={
            normalizedOrderStatus === "delivered" || normalizedOrderStatus === "returned"
              ? "green.600"
              : normalizedOrderStatus === "cancelled" || normalizedOrderStatus === "return_rejected"
              ? "red.500"
              : "purple.600"
          }
          color="white"
          borderRadius="full"
          px={3}
          py={0.5}
          fontSize="10px"
          fontWeight="700"
          boxShadow="xs"
        >
          {stageSummary.owner}
        </Badge>
      </Flex>

      <Text fontSize="xs" color="var(--color-text-secondary)" mb={4} lineHeight="1.5">
        {stageSummary.message}
      </Text>

      {/* Desktop: Connected Horizontal Stepper */}
      {currentStepIndex >= 0 && (
        <Box
          bg="var(--color-surface)"
          borderWidth="1px"
          borderColor="var(--color-border)"
          borderRadius="xl"
          p={{ base: 3, md: 4 }}
          mb={3}
        >
          <Box display={{ base: "none", md: "block" }}>
            <Flex position="relative" justify="space-between" align="flex-start">
              {/* Background Track */}
              <Box
                position="absolute"
                top="11px"
                left="8.33%"
                right="8.33%"
                h="2.5px"
                bg="var(--color-border)"
                borderRadius="full"
                zIndex={0}
              />
              {/* Active Progress Track */}
              <Box
                position="absolute"
                top="11px"
                left="8.33%"
                h="3px"
                bgGradient={
                  normalizedOrderStatus === "delivered"
                    ? "linear(to-r, green.400, teal.500)"
                    : "linear(to-r, green.400, purple.600)"
                }
                borderRadius="full"
                zIndex={0}
                w={`${
                  ORDER_PROGRESS_STEPS.length > 1
                    ? (Math.min(currentStepIndex, ORDER_PROGRESS_STEPS.length - 1) /
                        (ORDER_PROGRESS_STEPS.length - 1)) *
                      83.33
                    : 0
                }%`}
                transition="width 0.3s ease"
              />

              {ORDER_PROGRESS_STEPS.map((step, idx) => {
                const isCompleted =
                  idx < currentStepIndex ||
                  (idx === currentStepIndex && normalizedOrderStatus === "delivered");
                const isCurrent =
                  idx === currentStepIndex && normalizedOrderStatus !== "delivered";
                const isPending = !isCompleted && !isCurrent;

                return (
                  <VStack key={step.key} spacing={1.5} zIndex={1} flex={1} align="center">
                    <Flex
                      w="24px"
                      h="24px"
                      borderRadius="full"
                      align="center"
                      justify="center"
                      bg={
                        isCompleted
                          ? "green.500"
                          : isCurrent
                          ? "purple.600"
                          : "var(--color-surface)"
                      }
                      borderWidth="2px"
                      borderColor={
                        isCompleted
                          ? "green.500"
                          : isCurrent
                          ? "purple.200"
                          : "var(--color-border)"
                      }
                      boxShadow={
                        isCurrent ? "0 0 0 4px rgba(109, 40, 217, 0.16)" : undefined
                      }
                    >
                      {isCompleted ? (
                        <Icon as={FiCheck} boxSize={3} color="white" strokeWidth={3} />
                      ) : (
                        <Box
                          w="8px"
                          h="8px"
                          borderRadius="full"
                          bg={isCurrent ? "white" : "gray.300"}
                        />
                      )}
                    </Flex>
                    <Text
                      fontSize="11px"
                      textAlign="center"
                      fontWeight={isCurrent || isCompleted ? "700" : "500"}
                      color={
                        isCurrent
                          ? "purple.600"
                          : isCompleted
                          ? "var(--color-text-primary)"
                          : "var(--color-text-secondary)"
                      }
                      opacity={isPending ? 0.65 : 1}
                    >
                      {step.label}
                    </Text>
                  </VStack>
                );
              })}
            </Flex>
          </Box>

          {/* Mobile: Connected Vertical Amazon/Flipkart Timeline */}
          <VStack display={{ base: "flex", md: "none" }} align="stretch" spacing={0} pl={0.5}>
            {ORDER_PROGRESS_STEPS.map((step, idx) => {
              const isLast = idx === ORDER_PROGRESS_STEPS.length - 1;
              const isCompleted =
                idx < currentStepIndex ||
                (idx === currentStepIndex && normalizedOrderStatus === "delivered");
              const isCurrent =
                idx === currentStepIndex && normalizedOrderStatus !== "delivered";
              const isPending = !isCompleted && !isCurrent;

              return (
                <Flex key={step.key} align="stretch" minH={isLast ? "22px" : "36px"}>
                  <Flex direction="column" align="center" mr={3} w="20px" flexShrink={0}>
                    <Flex
                      w="20px"
                      h="20px"
                      borderRadius="full"
                      align="center"
                      justify="center"
                      flexShrink={0}
                      bg={
                        isCompleted
                          ? "green.500"
                          : isCurrent
                          ? "purple.600"
                          : "var(--color-surface)"
                      }
                      borderWidth="2px"
                      borderColor={
                        isCompleted
                          ? "green.500"
                          : isCurrent
                          ? "purple.200"
                          : "var(--color-border)"
                      }
                      boxShadow={
                        isCurrent ? "0 0 0 3px rgba(109, 40, 217, 0.16)" : undefined
                      }
                    >
                      {isCompleted ? (
                        <Icon as={FiCheck} boxSize={2.5} color="white" strokeWidth={3} />
                      ) : (
                        <Box
                          w="6px"
                          h="6px"
                          borderRadius="full"
                          bg={isCurrent ? "white" : "gray.300"}
                        />
                      )}
                    </Flex>
                    {!isLast && (
                      <Box
                        w="2px"
                        flex={1}
                        bg={
                          idx < currentStepIndex
                            ? "green.400"
                            : "var(--color-border)"
                        }
                      />
                    )}
                  </Flex>

                  <Box pb={isLast ? 0 : 2.5} flex={1}>
                    <HStack
                      h="20px"
                      justify="space-between"
                      align="center"
                      px={isCurrent ? 2.5 : 0}
                      borderRadius="md"
                      bg={isCurrent ? "rgba(109, 40, 217, 0.09)" : "transparent"}
                    >
                      <Text
                        fontSize="xs"
                        lineHeight="1"
                        fontWeight={isCurrent || isCompleted ? "700" : "500"}
                        color={
                          isCurrent
                            ? "purple.600"
                            : isCompleted
                            ? "var(--color-text-primary)"
                            : "var(--color-text-secondary)"
                        }
                        opacity={isPending ? 0.65 : 1}
                      >
                        {step.label}
                      </Text>
                      {isCurrent && (
                        <Badge colorScheme="purple" fontSize="9px" borderRadius="full" px={2} lineHeight="1.4">
                          Current
                        </Badge>
                      )}
                      {isCompleted && (
                        <Text fontSize="10px" color="green.600" fontWeight="700" lineHeight="1">
                          Done
                        </Text>
                      )}
                    </HStack>
                  </Box>
                </Flex>
              );
            })}
          </VStack>
        </Box>
      )}

      {/* Compact Connected Activity Log */}
      {filteredHistory.length > 0 && (
        <Box
          bg="var(--color-surface)"
          borderWidth="1px"
          borderColor="var(--color-border)"
          borderRadius="xl"
          p={{ base: 3, md: 3.5 }}
        >
          <Text
            fontSize="10px"
            fontWeight="800"
            textTransform="uppercase"
            letterSpacing="0.06em"
            color="var(--color-text-secondary)"
            mb={2.5}
          >
            Activity Log
          </Text>
          <VStack align="stretch" spacing={0}>
            {filteredHistory.map((hist: any, idx: number) => {
              const isLastHist = idx === filteredHistory.length - 1;
              const rawSt = String(hist?.status || "").toLowerCase();
              const dotColor =
                rawSt.includes("reject") || rawSt.includes("cancel") || rawSt.includes("rto")
                  ? "red.500"
                  : rawSt.includes("deliver") || rawSt === "returned" || rawSt === "return_approved"
                  ? "green.500"
                  : rawSt.includes("return")
                  ? "orange.500"
                  : rawSt.includes("ship") || rawSt.includes("out_for")
                  ? "teal.500"
                  : "purple.500";
              const rawRemarks = String(hist?.remarks || "").trim();
              const isRedundantRemark =
                !rawRemarks ||
                /^status updated to /i.test(rawRemarks) ||
                /^order initialized$/i.test(rawRemarks);
              const cleanRemarks = isRedundantRemark ? "" : rawRemarks;

              return (
                <Flex key={idx} align="stretch" minH={isLastHist ? "22px" : cleanRemarks ? "38px" : "28px"}>
                  <Flex direction="column" align="center" mr={2.5} w="12px" flexShrink={0}>
                    <Box
                      w="8px"
                      h="8px"
                      borderRadius="full"
                      bg={dotColor}
                      mt="4px"
                      flexShrink={0}
                      boxShadow="0 0 0 2px rgba(148, 163, 184, 0.16)"
                    />
                    {!isLastHist && (
                      <Box w="1.5px" flex={1} bg="var(--color-border)" mt="2px" />
                    )}
                  </Flex>

                  <Box flex={1} pb={isLastHist ? 0 : cleanRemarks ? 3 : 2.5} minW={0}>
                    <Flex justify="space-between" align="center" gap={2}>
                      <Text
                        fontWeight="700"
                        color="var(--color-text-primary)"
                        textTransform="capitalize"
                        fontSize="xs"
                        lineHeight="1.2"
                        noOfLines={1}
                      >
                        {String(hist?.status || "").replace(/_/g, " ")}
                      </Text>
                      {hist?.timestamp && (
                        <Text color="var(--color-text-secondary)" fontSize="10.5px" flexShrink={0}>
                          {TIMELINE_DATE_FORMATTER.format(new Date(hist.timestamp))}
                        </Text>
                      )}
                    </Flex>
                    {cleanRemarks && (
                      <Text
                        color="var(--color-text-secondary)"
                        fontSize="11px"
                        lineHeight="1.4"
                        mt={1}
                      >
                        {cleanRemarks}
                      </Text>
                    )}
                  </Box>
                </Flex>
              );
            })}
          </VStack>
        </Box>
      )}
    </Box>
  );
};

export default memo(OrderTrackingPanel);

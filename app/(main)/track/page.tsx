"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Flex,
  Heading,
  HStack,
  Icon,
  Image,
  Skeleton,
  Text,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import { FiClock, FiMapPin, FiPackage, FiRefreshCw, FiShoppingBag } from "react-icons/fi";
import OrderStatusBadge from "../account/component/OrderSection/OrderStatusBadge";
import OrderTrackingPanel from "../account/component/OrderSection/OrderTrackingPanel";
import {
  ORDER_DATE_FORMATTER,
  ORDER_PROGRESS_STEPS,
  getOrderStageSummary,
} from "../account/component/OrderSection/utils/orderTracking";
import { ORDER_STATUS_ALIAS_MAP } from "../../utils/orderStatus";

function PublicOrderTrackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderIdParam = String(searchParams?.get("orderId") || "").trim();

  const [trackingData, setTrackingData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const fetchTracking = useCallback(async () => {
    if (!orderIdParam) {
      setErrorMsg("Missing order ID");
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await axios.get(`/order/track/${encodeURIComponent(orderIdParam)}`);
      setTrackingData(res?.data?.data || null);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Order not found or unavailable.");
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  }, [orderIdParam]);

  useEffect(() => {
    fetchTracking();
  }, [fetchTracking]);

  const normalizedOrderStatus = useMemo(() => {
    const raw = String(trackingData?.orderStatus || "").toLowerCase();
    return ORDER_STATUS_ALIAS_MAP[raw] || raw;
  }, [trackingData?.orderStatus]);

  useEffect(() => {
    if (
      !orderIdParam ||
      !trackingData ||
      ["delivered", "cancelled", "returned", "return_rejected"].includes(normalizedOrderStatus)
    ) {
      return;
    }
    const timer = setInterval(() => {
      void fetchTracking();
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchTracking, normalizedOrderStatus, orderIdParam, trackingData]);

  const currentStepIndex = useMemo(
    () => ORDER_PROGRESS_STEPS.findIndex((s) => s.key === normalizedOrderStatus),
    [normalizedOrderStatus]
  );

  const stageSummary = useMemo(
    () => getOrderStageSummary(normalizedOrderStatus, trackingData?.shopName),
    [normalizedOrderStatus, trackingData?.shopName]
  );

  const formattedDate = useMemo(() => {
    if (!trackingData?.createdAt) return "";
    return ORDER_DATE_FORMATTER.format(new Date(trackingData.createdAt));
  }, [trackingData?.createdAt]);

  const deliverySlotLabel = useMemo(() => {
    const raw = trackingData?.deliverySlot;
    if (!raw) return "";
    if (typeof raw === "object") {
      return String(raw.label || raw.window || "").trim();
    }
    return String(raw).trim();
  }, [trackingData?.deliverySlot]);

  return (
    <Box minH="80vh" bg="var(--color-bg, #F8FAFC)" py={{ base: 4, md: 6 }} px={{ base: 3, md: 6, lg: 10 }}>
      <Container maxW="full" p={0}>
        {loading ? (
          <VStack
            spacing={4}
            align="stretch"
            p={6}
            borderRadius="2xl"
            bg="var(--color-surface, white)"
            borderWidth="1px"
            borderColor="var(--color-border)"
          >
            <Skeleton h="28px" w="60%" />
            <Skeleton h="20px" w="40%" />
            <Skeleton h="140px" borderRadius="xl" />
          </VStack>
        ) : errorMsg || !trackingData ? (
          <VStack
            spacing={4}
            p={8}
            textAlign="center"
            borderRadius="2xl"
            bg="var(--color-surface, white)"
            borderWidth="1px"
            borderColor="var(--color-border)"
          >
            <Flex
              w="54px"
              h="54px"
              borderRadius="full"
              bg="purple.50"
              color="purple.600"
              align="center"
              justify="center"
            >
              <Icon as={FiPackage} boxSize={6} />
            </Flex>
            <Heading size="md" color="var(--color-text-primary)">
              Order Tracking Unavailable
            </Heading>
            <Text fontSize="sm" color="var(--color-text-secondary)">
              {errorMsg || "We couldn't find tracking details for this order."}
            </Text>
            <Button colorScheme="purple" size="sm" onClick={() => router.push("/")}>
              Explore Business Sahayata
            </Button>
          </VStack>
        ) : (
          <Box
            bg="var(--color-surface, white)"
            borderWidth="1px"
            borderColor="var(--color-border)"
            borderRadius="2xl"
            boxShadow="sm"
            overflow="hidden"
          >
            <Flex
              p={{ base: 4, md: 6 }}
              bg="var(--color-surface-soft)"
              borderBottomWidth="1px"
              borderColor="var(--color-border)"
              justify="space-between"
              align={{ base: "flex-start", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={3}
            >
              <VStack align="flex-start" spacing={1}>
                <HStack spacing={2} flexWrap="wrap">
                  <Badge colorScheme="purple" borderRadius="full" px={2.5} py={0.5} fontSize="2xs">
                    LIVE ORDER TRACKING
                  </Badge>
                  <Text fontWeight="800" fontSize="md" color="var(--color-text-primary)">
                    #{trackingData.orderId}
                  </Text>
                </HStack>
                <HStack spacing={3} fontSize="xs" color="var(--color-text-secondary)" flexWrap="wrap">
                  {formattedDate && <Text>Ordered: {formattedDate}</Text>}
                  {trackingData.shopName && <Text fontWeight="600">• {trackingData.shopName}</Text>}
                </HStack>
              </VStack>

              <HStack spacing={2}>
                <OrderStatusBadge status={normalizedOrderStatus} />
                <Button
                  size="xs"
                  variant="outline"
                  leftIcon={<Icon as={FiRefreshCw} />}
                  onClick={fetchTracking}
                >
                  Refresh
                </Button>
              </HStack>
            </Flex>

            <Box p={{ base: 4, md: 6 }}>
              {(trackingData.destination || deliverySlotLabel) && (
                <Flex gap={3} flexWrap="wrap" mb={5}>
                  {trackingData.destination && (
                    <HStack
                      px={3}
                      py={1.5}
                      borderRadius="lg"
                      bg="var(--color-surface-soft)"
                      borderWidth="1px"
                      borderColor="var(--color-border)"
                      fontSize="xs"
                    >
                      <Icon as={FiMapPin} color="purple.500" />
                      <Text fontWeight="600" color="var(--color-text-primary)">
                        {trackingData.destination}
                      </Text>
                    </HStack>
                  )}
                  {deliverySlotLabel && (
                    <HStack
                      px={3}
                      py={1.5}
                      borderRadius="lg"
                      bg="var(--color-surface-soft)"
                      borderWidth="1px"
                      borderColor="var(--color-border)"
                      fontSize="xs"
                    >
                      <Icon as={FiClock} color="teal.500" />
                      <Text fontWeight="600" color="var(--color-text-primary)">
                        Slot: {deliverySlotLabel}
                      </Text>
                    </HStack>
                  )}
                </Flex>
              )}

              <OrderTrackingPanel
                normalizedOrderStatus={normalizedOrderStatus}
                currentStepIndex={currentStepIndex}
                stageSummary={stageSummary}
                statusHistory={trackingData.statusHistory}
              />

              <Divider my={5} borderColor="var(--color-border)" />

              <Text fontSize="xs" fontWeight="800" color="var(--color-text-secondary)" mb={3}>
                ITEMS IN THIS ORDER ({trackingData.items?.length || 0})
              </Text>
              <VStack spacing={2.5} align="stretch">
                {(trackingData.items || []).map((item: any, idx: number) => (
                  <Flex
                    key={idx}
                    align="center"
                    justify="space-between"
                    p={2.5}
                    borderRadius="xl"
                    bg="var(--color-surface-soft)"
                    borderWidth="1px"
                    borderColor="var(--color-border)"
                    gap={3}
                  >
                    <HStack spacing={3} minW={0}>
                      {item.productImage ? (
                        <Image
                          src={item.productImage}
                          alt={item.productName}
                          boxSize="44px"
                          borderRadius="lg"
                          objectFit="cover"
                          bg="white"
                          flexShrink={0}
                        />
                      ) : (
                        <Flex
                          boxSize="44px"
                          borderRadius="lg"
                          bg="purple.50"
                          color="purple.500"
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon as={FiPackage} boxSize={5} />
                        </Flex>
                      )}
                      <Text fontSize="sm" fontWeight="600" color="var(--color-text-primary)" noOfLines={1}>
                        {item.productName}
                      </Text>
                    </HStack>
                    <Badge borderRadius="full" px={2.5} py={0.5} fontSize="xs" colorScheme="purple">
                      Qty: {item.quantity}
                    </Badge>
                  </Flex>
                ))}
              </VStack>

              <Flex mt={6} justify="center">
                <Button
                  size="sm"
                  colorScheme="purple"
                  leftIcon={<Icon as={FiShoppingBag} />}
                  onClick={() => router.push("/")}
                >
                  Shop More on Business Sahayata
                </Button>
              </Flex>
            </Box>
          </Box>
        )}
      </Container>
    </Box>
  );
}

export default function PublicOrderTrackPage() {
  return (
    <Suspense
      fallback={
        <Box minH="80vh" py={{ base: 4, md: 6 }} px={{ base: 3, md: 6, lg: 10 }}>
          <Container maxW="full" p={0}>
            <Skeleton h="220px" borderRadius="2xl" />
          </Container>
        </Box>
      }
    >
      <PublicOrderTrackContent />
    </Suspense>
  );
}

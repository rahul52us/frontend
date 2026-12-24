"use client";

import {
  Badge,
  Box,
  Flex,
  HStack,
  Icon,
  Progress,
  SimpleGrid,
  Skeleton,
  Text,
  VStack,
} from "@chakra-ui/react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import React from "react";
import { Doughnut } from "react-chartjs-2";
import { FiBarChart2, FiCreditCard, FiShoppingBag, FiTag } from "react-icons/fi";
import { MerchantBadge, MerchantPanel } from "../../common/merchantDashboardUI";

ChartJS.register(ArcElement, Tooltip, Legend);

export interface SellerAnalyticsData {
  paymentSplit: {
    cod: { orders: number; revenue: number };
    online: { orders: number; revenue: number };
  };
  topProducts: Array<{
    productId: string;
    name: string;
    unitsSold: number;
    revenue: number;
  }>;
  couponRoi: Array<{
    code: string;
    orders: number;
    revenue: number;
    discountGiven: number;
  }>;
}

interface Props {
  analytics?: SellerAnalyticsData;
  loading: boolean;
  shellBg: string;
  borderCol: string;
  textCol: string;
  textMuted: string;
  formatCurrency: (v: number) => string;
}

const RevenueAnalyticsSection: React.FC<Props> = ({
  analytics,
  loading,
  shellBg,
  borderCol,
  textCol,
  textMuted,
  formatCurrency,
}) => {
  const cod = analytics?.paymentSplit?.cod || { orders: 0, revenue: 0 };
  const online = analytics?.paymentSplit?.online || { orders: 0, revenue: 0 };
  const totalRevenue = cod.revenue + online.revenue;
  const totalOrders = cod.orders + online.orders;
  const topProducts = analytics?.topProducts || [];
  const couponRoi = analytics?.couponRoi || [];
  const maxProductRev = Math.max(...topProducts.map((p) => p.revenue), 1);

  const chartData = {
    labels: ["Online (Razorpay)", "Cash on Delivery"],
    datasets: [
      {
        data: [online.revenue, cod.revenue],
        backgroundColor: ["#7C3AED", "#10B981"],
        borderWidth: 0,
      },
    ],
  };

  return (
    <Box mb={{ base: 4, md: 6 }}>
      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={{ base: 4, md: 5 }}>
        {/* 1. Payment Split: COD vs Online */}
        <MerchantPanel p={{ base: 4, md: 5 }}>
          <HStack spacing={2.5} mb={4}>
            <Flex
              w="34px"
              h="34px"
              borderRadius="10px"
              bg="rgba(124, 58, 237, 0.12)"
              color="#7C3AED"
              align="center"
              justify="center"
            >
              <Icon as={FiCreditCard} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="sm" fontWeight="800" color={textCol}>
                Revenue & Payment Split
              </Text>
              <Text fontSize="11px" color={textMuted}>
                {totalOrders} orders • {formatCurrency(totalRevenue)}
              </Text>
            </Box>
          </HStack>

          {loading ? (
            <Skeleton h="160px" borderRadius="xl" />
          ) : totalRevenue <= 0 ? (
            <Flex h="150px" align="center" justify="center" bg={shellBg} borderRadius="xl">
              <Text fontSize="xs" color={textMuted}>
                No confirmed revenue yet
              </Text>
            </Flex>
          ) : (
            <VStack spacing={3} align="stretch">
              <Box h="130px" display="flex" justifyContent="center">
                <Doughnut
                  data={chartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "66%",
                    plugins: { legend: { display: false } },
                  }}
                />
              </Box>
              <SimpleGrid columns={2} spacing={2.5}>
                <Box p={2.5} borderRadius="xl" bg={shellBg} border="1px solid" borderColor={borderCol}>
                  <HStack spacing={1.5} mb={0.5}>
                    <Box w="8px" h="8px" borderRadius="full" bg="#7C3AED" />
                    <Text fontSize="11px" fontWeight="700" color={textMuted}>
                      Online
                    </Text>
                  </HStack>
                  <Text fontSize="sm" fontWeight="800" color={textCol}>
                    {formatCurrency(online.revenue)}
                  </Text>
                  <Text fontSize="10px" color={textMuted}>
                    {online.orders} orders
                  </Text>
                </Box>
                <Box p={2.5} borderRadius="xl" bg={shellBg} border="1px solid" borderColor={borderCol}>
                  <HStack spacing={1.5} mb={0.5}>
                    <Box w="8px" h="8px" borderRadius="full" bg="#10B981" />
                    <Text fontSize="11px" fontWeight="700" color={textMuted}>
                      COD
                    </Text>
                  </HStack>
                  <Text fontSize="sm" fontWeight="800" color={textCol}>
                    {formatCurrency(cod.revenue)}
                  </Text>
                  <Text fontSize="10px" color={textMuted}>
                    {cod.orders} orders
                  </Text>
                </Box>
              </SimpleGrid>
            </VStack>
          )}
        </MerchantPanel>

        {/* 2. Top-Selling Products */}
        <MerchantPanel p={{ base: 4, md: 5 }}>
          <HStack spacing={2.5} mb={4}>
            <Flex
              w="34px"
              h="34px"
              borderRadius="10px"
              bg="rgba(59, 130, 246, 0.12)"
              color="#3B82F6"
              align="center"
              justify="center"
            >
              <Icon as={FiShoppingBag} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="sm" fontWeight="800" color={textCol}>
                Top-Selling Products
              </Text>
              <Text fontSize="11px" color={textMuted}>
                By net revenue & units sold
              </Text>
            </Box>
          </HStack>

          {loading ? (
            <VStack spacing={2.5}>
              <Skeleton h="38px" w="full" borderRadius="lg" />
              <Skeleton h="38px" w="full" borderRadius="lg" />
              <Skeleton h="38px" w="full" borderRadius="lg" />
            </VStack>
          ) : topProducts.length === 0 ? (
            <Flex h="150px" align="center" justify="center" bg={shellBg} borderRadius="xl">
              <Text fontSize="xs" color={textMuted}>
                No product sales data yet
              </Text>
            </Flex>
          ) : (
            <VStack spacing={3} align="stretch">
              {topProducts.map((item, idx) => (
                <Box key={String(item.productId || idx)}>
                  <Flex justify="space-between" align="center" mb={1} gap={2}>
                    <Text fontSize="xs" fontWeight="700" color={textCol} noOfLines={1}>
                      {idx + 1}. {item.name}
                    </Text>
                    <Text fontSize="xs" fontWeight="800" color={textCol} flexShrink={0}>
                      {formatCurrency(item.revenue)}
                    </Text>
                  </Flex>
                  <Flex align="center" gap={2}>
                    <Progress
                      value={(item.revenue / maxProductRev) * 100}
                      size="xs"
                      colorScheme="blue"
                      borderRadius="full"
                      flex={1}
                    />
                    <Text fontSize="10px" color={textMuted} flexShrink={0}>
                      {item.unitsSold} sold
                    </Text>
                  </Flex>
                </Box>
              ))}
            </VStack>
          )}
        </MerchantPanel>

        {/* 3. Coupon ROI Analytics */}
        <MerchantPanel p={{ base: 4, md: 5 }}>
          <HStack spacing={2.5} mb={4}>
            <Flex
              w="34px"
              h="34px"
              borderRadius="10px"
              bg="rgba(16, 185, 129, 0.12)"
              color="#10B981"
              align="center"
              justify="center"
            >
              <Icon as={FiTag} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="sm" fontWeight="800" color={textCol}>
                Coupon ROI
              </Text>
              <Text fontSize="11px" color={textMuted}>
                Revenue generated vs discount given
              </Text>
            </Box>
          </HStack>

          {loading ? (
            <VStack spacing={2.5}>
              <Skeleton h="48px" w="full" borderRadius="xl" />
              <Skeleton h="48px" w="full" borderRadius="xl" />
            </VStack>
          ) : couponRoi.length === 0 ? (
            <Flex h="150px" align="center" justify="center" bg={shellBg} borderRadius="xl" px={4} textAlign="center">
              <VStack spacing={1}>
                <Icon as={FiBarChart2} color={textMuted} boxSize={5} />
                <Text fontSize="xs" color={textMuted}>
                  No coupon-assisted orders yet
                </Text>
              </VStack>
            </Flex>
          ) : (
            <VStack spacing={2.5} align="stretch">
              {couponRoi.map((c) => {
                const roi =
                  c.discountGiven > 0
                    ? `${(c.revenue / c.discountGiven).toFixed(1)}x`
                    : "—";
                return (
                  <Flex
                    key={c.code}
                    justify="space-between"
                    align="center"
                    p={2.5}
                    borderRadius="xl"
                    bg={shellBg}
                    border="1px solid"
                    borderColor={borderCol}
                    gap={2}
                  >
                    <Box minW={0}>
                      <HStack spacing={1.5} mb={0.5}>
                        <Badge colorScheme="purple" fontSize="10px" borderRadius="md">
                          {c.code}
                        </Badge>
                        <Text fontSize="10px" color={textMuted}>
                          {c.orders} {c.orders === 1 ? "order" : "orders"}
                        </Text>
                      </HStack>
                      <Text fontSize="11px" color={textMuted}>
                        Discount: <b>{formatCurrency(c.discountGiven)}</b>
                      </Text>
                    </Box>
                    <Box textAlign="right" flexShrink={0}>
                      <Text fontSize="xs" fontWeight="800" color={textCol}>
                        {formatCurrency(c.revenue)}
                      </Text>
                      <MerchantBadge tone="success" fontSize="10px" px={2} py={0}>
                        {roi} ROI
                      </MerchantBadge>
                    </Box>
                  </Flex>
                );
              })}
            </VStack>
          )}
        </MerchantPanel>
      </SimpleGrid>
    </Box>
  );
};

export default RevenueAnalyticsSection;

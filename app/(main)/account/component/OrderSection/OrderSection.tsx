import React, { memo, useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Skeleton,
  Text,
  useColorModeValue,
  VStack,
} from '@chakra-ui/react';
import { FiRefreshCw } from 'react-icons/fi';
import { observer } from 'mobx-react-lite';
import OrderCard from './OrdersCard';
import stores from '../../../../store/stores';

const OrdersSection = observer(() => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    }
    setError(null);
    try {
      const res = await stores.orderStore.fetchMyOrders();
      if (res?.success) {
        setOrders(res.data || []);
      } else if (res?.message) {
        setError(res.message);
      }
    } catch (err: any) {
      console.error("Failed to fetch orders", err);
      setError(err?.message || "Failed to load orders. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchOrders(false);

    const handleVisibleRefresh = () => {
      if (document.visibilityState === "visible") {
        void fetchOrders(true);
      }
    };
    const handleFocusRefresh = () => void fetchOrders(true);
    const handleManualRefresh = () => void fetchOrders(true);

    window.addEventListener("focus", handleFocusRefresh);
    window.addEventListener("bs:refresh-orders", handleManualRefresh);
    document.addEventListener("visibilitychange", handleVisibleRefresh);
    return () => {
      window.removeEventListener("focus", handleFocusRefresh);
      window.removeEventListener("bs:refresh-orders", handleManualRefresh);
      document.removeEventListener("visibilitychange", handleVisibleRefresh);
    };
  }, [fetchOrders]);

  const skeletonCardBg = useColorModeValue('white', 'var(--color-surface)');
  const skeletonBorder = useColorModeValue('gray.200', 'var(--color-border)');

  if (loading) {
    return (
      <Box py={2}>
        <Flex display={{ base: 'none', md: 'flex' }} justify="space-between" align="center" mb={4} gap={3}>
          <Skeleton height="28px" width="140px" borderRadius="lg" />
          <Skeleton height="26px" width="78px" borderRadius="md" />
        </Flex>
        <VStack spacing={4} align="stretch">
          {[1, 2, 3].map((idx) => (
            <Box
              key={idx}
              p={4}
              borderRadius="2xl"
              bg={skeletonCardBg}
              border="1px solid"
              borderColor={skeletonBorder}
            >
              <Flex justify="space-between" align="center" mb={3}>
                <VStack align="start" spacing={1.5}>
                  <Skeleton height="14px" width="110px" borderRadius="md" />
                  <Skeleton height="11px" width="85px" borderRadius="md" />
                </VStack>
                <Skeleton height="22px" width="76px" borderRadius="full" />
              </Flex>
              <HStack spacing={3} align="center" py={2}>
                <Skeleton boxSize="56px" borderRadius="xl" flexShrink={0} />
                <VStack align="start" spacing={2} flex={1}>
                  <Skeleton height="14px" width="75%" borderRadius="md" />
                  <Skeleton height="12px" width="45%" borderRadius="md" />
                </VStack>
              </HStack>
              <Flex justify="space-between" align="center" mt={3} pt={3} borderTop="1px solid" borderColor={skeletonBorder}>
                <Skeleton height="16px" width="70px" borderRadius="md" />
                <Skeleton height="30px" width="96px" borderRadius="xl" />
              </Flex>
            </Box>
          ))}
        </VStack>
      </Box>
    );
  }

  return (
    <Box py={{ base: 0, md: 2 }}>
      <Flex display={{ base: 'none', md: 'flex' }} justify="space-between" align="center" mb={4} gap={3}>
        <Heading fontSize="2xl" fontWeight="bold">
          Your Orders
        </Heading>
        <Button
          size="xs"
          variant="outline"
          leftIcon={<Icon as={FiRefreshCw} />}
          isLoading={refreshing}
          onClick={() => void fetchOrders(true)}
        >
          Refresh
        </Button>
      </Flex>

      {orders.length === 0 ? (
        <Text color="gray.500">No orders found.</Text>
      ) : (
        <VStack spacing={6} align="stretch">
          {orders.map((order) => (
            <OrderCard
              key={order._id || order.orderId}
              order={order}
              onOrderUpdated={(updatedOrder) => {
                setOrders((prev) =>
                  prev.map((item) =>
                    (item._id || item.orderId) === (updatedOrder._id || updatedOrder.orderId)
                      ? { ...item, ...updatedOrder }
                      : item
                  )
                );
              }}
            />
          ))}
        </VStack>
      )}
    </Box>
  );
});

export default memo(OrdersSection);

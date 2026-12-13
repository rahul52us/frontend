import React, { memo, useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Center,
  Flex,
  Heading,
  Icon,
  Spinner,
  Text,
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

    window.addEventListener("focus", handleFocusRefresh);
    document.addEventListener("visibilitychange", handleVisibleRefresh);
    return () => {
      window.removeEventListener("focus", handleFocusRefresh);
      document.removeEventListener("visibilitychange", handleVisibleRefresh);
    };
  }, [fetchOrders]);

  if (loading) return <Center p={10}><Spinner /></Center>;

  return (
    <Box py={2}>
      <Flex justify="space-between" align="center" mb={4} gap={3}>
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

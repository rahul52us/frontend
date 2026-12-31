import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from '@chakra-ui/react';
import axios from 'axios';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FiDownload, FiRefreshCw, FiSearch, FiX } from 'react-icons/fi';
import { observer } from 'mobx-react-lite';
import OrderCard from './OrdersCard';
import stores from '../../../../store/stores';

const STATUS_FILTER_PILLS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'returns', label: 'Returns' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

type OrderCounts = {
  all: number;
  active: number;
  delivered: number;
  returns: number;
  cancelled: number;
};

const OrdersSection = observer(() => {
  const toast = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [counts, setCounts] = useState<OrderCounts>({
    all: 0,
    active: 0,
    delivered: 0,
    returns: 0,
    cancelled: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtering, setFiltering] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingStatement, setDownloadingStatement] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const fetchSeqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchOrders = useCallback(
    async (opts?: { silent?: boolean; targetPage?: number; append?: boolean; isFilterChange?: boolean }) => {
      const silent = opts?.silent ?? false;
      const targetPage = opts?.targetPage ?? 1;
      const append = opts?.append ?? false;
      const isFilterChange = opts?.isFilterChange ?? false;

      const seq = ++fetchSeqRef.current;

      if (append) {
        setLoadingMore(true);
      } else if (isFilterChange) {
        setFiltering(true);
      } else if (silent) {
        setRefreshing(true);
      }
      setError(null);

      try {
        const params: Record<string, any> = {
          page: targetPage,
          limit: 20,
          status: statusFilter,
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const res = await stores.orderStore.fetchMyOrders(params);
        if (seq !== fetchSeqRef.current) return;
        if (res?.success) {
          const nextOrders = Array.isArray(res.data) ? res.data : [];
          setOrders((prev) => (append ? [...prev, ...nextOrders] : nextOrders));
          if (res.counts) {
            setCounts({
              all: Number(res.counts.all || 0),
              active: Number(res.counts.active || 0),
              delivered: Number(res.counts.delivered || 0),
              returns: Number(res.counts.returns || 0),
              cancelled: Number(res.counts.cancelled || 0),
            });
          }
          setPage(Number(res.pagination?.page || targetPage));
          setTotalPages(Number(res.pagination?.totalPages || 1));
        } else if (res?.message) {
          setError(res.message);
        }
      } catch (err: any) {
        if (seq !== fetchSeqRef.current) return;
        console.error('Failed to fetch orders', err);
        setError(err?.message || 'Failed to load orders. Please try again.');
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false);
          setFiltering(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [debouncedSearch, endDate, startDate, statusFilter]
  );

  useEffect(() => {
    void fetchOrders({ isFilterChange: !loading });

    const handleVisibleRefresh = () => {
      if (document.visibilityState === 'visible') {
        void fetchOrders({ silent: true });
      }
    };
    const handleFocusRefresh = () => void fetchOrders({ silent: true });
    const handleManualRefresh = () => void fetchOrders({ silent: true });

    window.addEventListener('focus', handleFocusRefresh);
    window.addEventListener('bs:refresh-orders', handleManualRefresh);
    document.addEventListener('visibilitychange', handleVisibleRefresh);
    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      window.removeEventListener('bs:refresh-orders', handleManualRefresh);
      document.removeEventListener('visibilitychange', handleVisibleRefresh);
    };
  }, [fetchOrders]);

  const skeletonCardBg = useColorModeValue('white', 'var(--color-surface)');
  const skeletonBorder = useColorModeValue('gray.200', 'var(--color-border)');
  const filterStripBg = useColorModeValue('gray.100', 'whiteAlpha.100');
  const activeTabBg = useColorModeValue('white', 'gray.800');
  const activeTabColor = useColorModeValue('purple.700', 'purple.200');
  const inactiveTabColor = useColorModeValue('gray.600', 'gray.300');
  const filterInputBg = useColorModeValue('gray.50', 'whiteAlpha.50');

  const handleDownloadStatement = useCallback(async () => {
    if (downloadingStatement) return;
    setDownloadingStatement(true);
    try {
      const params: Record<string, string> = { status: statusFilter };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await axios.get('/order/my-orders/statement', {
        params,
        responseType: 'blob',
      });
      const fileName = 'BusinessSahayata-Order-Statement.pdf';
      const blob = new Blob([res.data], { type: 'application/pdf' });

      if (Capacitor.isNativePlatform()) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || '');
            const idx = result.indexOf(',');
            resolve(idx >= 0 ? result.slice(idx + 1) : result);
          };
          reader.onerror = () => reject(new Error('Failed to read PDF'));
          reader.readAsDataURL(blob);
        });
        const written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        try {
          await Share.share({
            title: fileName,
            files: [written.uri],
            dialogTitle: 'Save or Share Order Statement',
          });
        } catch (shareErr: any) {
          const msg = String(shareErr?.message || '').toLowerCase();
          if (msg.includes('cancel') || msg.includes('dismiss')) {
            return;
          }
          throw shareErr;
        }
      } else {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }

      toast({
        title: 'Order statement downloaded',
        status: 'success',
        duration: 2500,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: 'Could not download statement',
        description: err?.response?.data?.message || 'Please try again.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setDownloadingStatement(false);
    }
  }, [downloadingStatement, endDate, searchQuery, startDate, statusFilter, toast]);

  const renderOrderSkeletons = (count = 3) => (
    <VStack spacing={3} align="stretch">
      {Array.from({ length: count }).map((_, idx) => (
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
  );

  if (loading) {
    return (
      <Box>
        <Flex display={{ base: 'none', md: 'flex' }} justify="space-between" align="center" mb={3} pb={3} borderBottom="1px solid" borderColor={skeletonBorder} gap={3}>
          <Skeleton height="24px" width="130px" borderRadius="lg" />
          <Skeleton height="24px" width="90px" borderRadius="full" />
        </Flex>
        {renderOrderSkeletons(3)}
      </Box>
    );
  }

  const hasAnyOrders = counts.all > 0 || orders.length > 0;
  const hasActiveFilters = statusFilter !== 'all' || Boolean(searchQuery.trim()) || Boolean(startDate) || Boolean(endDate);

  return (
    <Box>
      {/* On phones the bar above already has the title and Refresh */}
      <Flex
        display={{ base: hasAnyOrders ? 'flex' : 'none', md: 'flex' }}
        justify={{ base: 'flex-end', md: 'space-between' }}
        align="center"
        mb={3}
        pb={{ base: 0, md: 3 }}
        borderBottom={{ base: 'none', md: '1px solid' }}
        borderColor={{ md: 'var(--color-border)' }}
        gap={2}
        flexWrap="wrap"
      >
        <Heading display={{ base: 'none', md: 'block' }} fontSize={{ base: 'md', md: 'lg' }} fontWeight="700" lineHeight="1.25" letterSpacing="-0.01em">
          Your Orders
        </Heading>
        <HStack spacing={2}>
          {hasAnyOrders && (
            <Button
              size="xs"
              colorScheme="teal"
              variant="outline"
              borderRadius="full"
              leftIcon={<Icon as={FiDownload} />}
              isLoading={downloadingStatement}
              loadingText="Generating..."
              onClick={handleDownloadStatement}
            >
              Statement PDF
            </Button>
          )}
          <Button
            display={{ base: 'none', md: 'inline-flex' }}
            size="xs"
            variant="outline"
            borderRadius="full"
            leftIcon={<Icon as={FiRefreshCw} />}
            isLoading={refreshing}
            onClick={() => void fetchOrders({ silent: true })}
          >
            Refresh
          </Button>
        </HStack>
      </Flex>

      {/* Filters Bar (Backend-driven Status Tabs + Search + Date Range) */}
      {(hasAnyOrders || hasActiveFilters) && (
        <Box mb={3.5}>
          {/* Segmented Status Tabs */}
          <Flex
            bg={filterStripBg}
            p={1}
            borderRadius="xl"
            gap={1}
            overflowX="auto"
            mb={2.5}
            sx={{ '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}
          >
            {STATUS_FILTER_PILLS.map((pill) => {
              const active = statusFilter === pill.key;
              const pillCount = counts[pill.key];
              return (
                <Button
                  key={pill.key}
                  size="xs"
                  h="30px"
                  px={3}
                  borderRadius="lg"
                  flexShrink={0}
                  variant="unstyled"
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  bg={active ? activeTabBg : 'transparent'}
                  color={active ? activeTabColor : inactiveTabColor}
                  fontWeight={active ? '700' : '600'}
                  boxShadow={active ? 'xs' : 'none'}
                  transition="all 0.15s ease"
                  _hover={{ color: active ? activeTabColor : 'var(--color-text)' }}
                  onClick={() => setStatusFilter(pill.key)}
                >
                  <Text as="span" fontSize="xs">
                    {pill.label}
                  </Text>
                  <Badge
                    borderRadius="full"
                    px={1.5}
                    py={0}
                    fontSize="10px"
                    fontWeight="700"
                    bg={active ? 'purple.100' : 'blackAlpha.100'}
                    color={active ? 'purple.700' : inactiveTabColor}
                    _dark={{
                      bg: active ? 'purple.900' : 'whiteAlpha.200',
                      color: active ? 'purple.200' : 'gray.300',
                    }}
                  >
                    {pillCount}
                  </Badge>
                </Button>
              );
            })}
          </Flex>

          {/* Search & Date Range Row */}
          <Flex direction={{ base: 'column', sm: 'row' }} gap={2} align={{ base: 'stretch', sm: 'center' }}>
            <InputGroup size="sm" flex={1}>
              <InputLeftElement pointerEvents="none">
                <Icon as={FiSearch} color="gray.400" boxSize={3.5} />
              </InputLeftElement>
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order ID or product name..."
                borderRadius="xl"
                bg={filterInputBg}
                borderColor="var(--color-border)"
                fontSize="xs"
              />
            </InputGroup>
            <HStack spacing={2}>
              <Input
                type="date"
                size="sm"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                borderRadius="xl"
                bg={filterInputBg}
                borderColor="var(--color-border)"
                fontSize="xs"
                w={{ base: 'full', sm: '132px' }}
                aria-label="From date"
              />
              <Input
                type="date"
                size="sm"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                borderRadius="xl"
                bg={filterInputBg}
                borderColor="var(--color-border)"
                fontSize="xs"
                w={{ base: 'full', sm: '132px' }}
                aria-label="To date"
              />
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  colorScheme="red"
                  borderRadius="xl"
                  fontSize="xs"
                  px={2.5}
                  leftIcon={<Icon as={FiX} />}
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                    setStartDate('');
                    setEndDate('');
                  }}
                >
                  Clear
                </Button>
              )}
            </HStack>
          </Flex>
        </Box>
      )}

      {error && (
        <Text color="red.500" fontSize="xs" mb={3}>
          {error}
        </Text>
      )}

      {filtering ? (
        renderOrderSkeletons(2)
      ) : orders.length === 0 ? (
        <Box
          py={8}
          px={4}
          textAlign="center"
          borderRadius="xl"
          border="1px dashed"
          borderColor="var(--color-border)"
        >
          <Text color="gray.500" fontSize="sm" fontWeight="600">
            {hasActiveFilters ? 'No orders match your selected filters.' : 'No orders found.'}
          </Text>
          {hasActiveFilters && (
            <Button
              mt={2.5}
              size="xs"
              colorScheme="purple"
              variant="outline"
              borderRadius="full"
              onClick={() => {
                setStatusFilter('all');
                setSearchQuery('');
                setStartDate('');
                setEndDate('');
              }}
            >
              Reset Filters
            </Button>
          )}
        </Box>
      ) : (
        <VStack spacing={3} align="stretch">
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
                void fetchOrders({ silent: true });
              }}
            />
          ))}
          {page < totalPages && (
            <Flex justify="center" pt={1}>
              <Button
                size="sm"
                variant="outline"
                colorScheme="purple"
                borderRadius="full"
                isLoading={loadingMore}
                onClick={() => void fetchOrders({ targetPage: page + 1, append: true })}
              >
                Load More Orders
              </Button>
            </Flex>
          )}
        </VStack>
      )}
    </Box>
  );
});

export default memo(OrdersSection);

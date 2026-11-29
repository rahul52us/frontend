"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Grid,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Skeleton,
  Tag,
  Text,
  useColorModeValue,
  useToast,
  VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import axios from "axios";
import {
  FiActivity,
  FiBox,
  FiCheckCircle,
  FiCreditCard,
  FiFileText,
  FiGlobe,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiUser,
  FiUsers,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import { SellerUserData } from "./SellerBuyersDrawer";

interface SellerDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  seller: SellerUserData | null;
  onOpenBuyers?: (seller: SellerUserData) => void;
}

const formatCurrency = (val?: number) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (val?: string) =>
  val
    ? new Date(val).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const InfoRow = ({
  label,
  value,
  icon,
  iconColor,
}: {
  label: string;
  value?: React.ReactNode;
  icon?: any;
  iconColor?: string;
}) => (
  <Box>
    <Text fontSize="10px" fontWeight={700} color="var(--merchant-text-muted, #64748b)" textTransform="uppercase" letterSpacing="0.04em" mb={0.5}>
      {label}
    </Text>
    <HStack spacing={1.5} align="center">
      {icon && <Icon as={icon} boxSize={3.5} color={iconColor || "var(--color-primary, #065F68)"} flexShrink={0} />}
      <Box fontSize="xs" fontWeight={600} color="var(--merchant-text, #0f172a)" wordBreak="break-word">
        {value || "—"}
      </Box>
    </HStack>
  </Box>
);

const SectionCard = ({
  title,
  icon,
  iconColor,
  iconBg,
  children,
}: {
  title: string;
  icon: any;
  iconColor?: string;
  iconBg?: string;
  children: React.ReactNode;
}) => (
  <Box
    bg="var(--merchant-surface-alt, #f8fafc)"
    border="1px solid"
    borderColor="var(--merchant-border, #E2E8F0)"
    borderRadius="14px"
    p={{ base: 3.5, md: 4 }}
  >
    <HStack spacing={2} mb={3} pb={2} borderBottom="1px solid" borderColor="var(--merchant-border, #E2E8F0)">
      <Flex
        w="26px"
        h="26px"
        borderRadius="8px"
        bg={iconBg || "var(--color-primary-soft, rgba(6, 95, 104, 0.12))"}
        color={iconColor || "var(--color-primary, #065F68)"}
        align="center"
        justify="center"
      >
        <Icon as={icon} boxSize={3.5} />
      </Flex>
      <Text fontSize="xs" fontWeight={700} color="var(--merchant-text, #0f172a)" textTransform="uppercase" letterSpacing="0.04em">
        {title}
      </Text>
    </HStack>
    {children}
  </Box>
);

export const SellerDetailsDrawer: React.FC<SellerDetailsDrawerProps> = ({
  isOpen,
  onClose,
  seller,
  onOpenBuyers,
}) => {
  const toast = useToast();
  const accentText = useColorModeValue("var(--color-primary, #065F68)", "#5eead4");
  const accentSoftBg = useColorModeValue("rgba(6, 95, 104, 0.1)", "rgba(94, 234, 212, 0.16)");
  const statusActiveColor = useColorModeValue("green.600", "green.300");
  const statusInactiveColor = useColorModeValue("red.500", "red.300");
  const remarksBg = useColorModeValue("orange.50", "rgba(237, 137, 54, 0.14)");
  const remarksBorder = useColorModeValue("orange.200", "rgba(237, 137, 54, 0.35)");
  const remarksTitleColor = useColorModeValue("orange.700", "orange.300");
  const remarksBodyColor = useColorModeValue("orange.800", "orange.100");
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState<any>(null);

  const sellerShopId = seller?.shopDetails?._id;

  const fetchSellerDetails = useCallback(
    async (companyId: string) => {
      if (!companyId) return;
      setLoading(true);
      try {
        const { data } = await axios.get(`/user/admin/seller-details/${companyId}`);
        if (data?.data) {
          setDetails(data.data);
        }
      } catch (err: any) {
        toast({
          title: "Failed to load seller details",
          description: err?.response?.data?.message || err?.message,
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (isOpen && sellerShopId) {
      setDetails(null);
      fetchSellerDetails(sellerShopId);
    }
  }, [isOpen, sellerShopId, fetchSellerDetails]);

  const shop = details?.shop;
  const owner = details?.owner;
  const metrics = details?.metrics || {};
  const recentOrders = details?.recentOrders || [];

  const fullAddress = [
    shop?.address || shop?.location?.address,
    shop?.city || shop?.location?.city,
    shop?.state || shop?.location?.state,
    shop?.postalCode || shop?.location?.postalCode,
    shop?.country || shop?.location?.country,
  ]
    .filter(Boolean)
    .join(", ");

  const shopStatusColor =
    shop?.shopStatus === "active"
      ? "green"
      : shop?.shopStatus === "pending"
      ? "orange"
      : shop?.shopStatus === "suspended"
      ? "red"
      : "gray";

  const reviewStatusColor =
    shop?.reviewStatus === "approved"
      ? "green"
      : shop?.reviewStatus === "pending"
      ? "orange"
      : shop?.reviewStatus === "rejected"
      ? "red"
      : "blue";

  return (
    <Drawer isOpen={isOpen} placement="right" onClose={onClose} size="xl">
      <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.500" />
      <DrawerContent
        bg="var(--merchant-surface, #ffffff)"
        color="var(--merchant-text, #0f172a)"
        borderLeft="1px solid"
        borderColor="var(--merchant-border, #E2E8F0)"
        boxShadow="-8px 0 32px rgba(0,0,0,0.12)"
      >
        {/* Custom Styled Premium Close Button */}
        <IconButton
          aria-label="Close drawer"
          icon={<Icon as={FiX} boxSize={5} />}
          position="absolute"
          top={4}
          right={4}
          zIndex={10}
          size="md"
          borderRadius="full"
          bg="var(--merchant-surface, #ffffff)"
          color="var(--merchant-text-muted, #64748b)"
          border="1px solid"
          borderColor="var(--merchant-border, #E2E8F0)"
          boxShadow="0 2px 6px rgba(0,0,0,0.06)"
          _hover={{
            bg: "red.50",
            color: "red.500",
            borderColor: "red.200",
            transform: "rotate(90deg)",
          }}
          transition="all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
          onClick={onClose}
        />

        <DrawerHeader
          bg="var(--merchant-surface-alt, #f8fafc)"
          borderBottom="1px solid"
          borderColor="var(--merchant-border, #E2E8F0)"
          pb={4}
          pt={5}
          px={{ base: 4, md: 6 }}
        >
          <HStack spacing={3} align="center" pr={8}>
            {shop?.logo?.url ? (
              <Avatar
                size={{ base: "sm", md: "md" }}
                name={shop?.name || seller?.name}
                src={shop.logo.url}
                borderRadius="xl"
                border="1px solid"
                borderColor="var(--merchant-border)"
              />
            ) : (
              <Flex
                w={{ base: "40px", md: "44px" }}
                h={{ base: "40px", md: "44px" }}
                borderRadius="xl"
                bg="var(--color-primary, #065F68)"
                color="white"
                align="center"
                justify="center"
                boxShadow="0 4px 12px rgba(6, 95, 104, 0.25)"
                flexShrink={0}
              >
                <Icon as={FiShoppingBag} boxSize={5} />
              </Flex>
            )}
            <VStack align="start" spacing={0.5} flex={1} minW={0}>
              <HStack spacing={2} flexWrap="wrap" align="center">
                <Text fontSize={{ base: "sm", md: "md" }} fontWeight={700} color="var(--merchant-text, #0f172a)" noOfLines={1}>
                  {shop?.name || seller?.shopDetails?.name || seller?.name || "Seller Details"}
                </Text>
                {(shop?.companyCode || seller?.shopDetails?.companyCode) && (
                  <Badge
                    bg={accentSoftBg}
                    color={accentText}
                    borderRadius="md"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontWeight={700}
                  >
                    {shop?.companyCode || seller?.shopDetails?.companyCode}
                  </Badge>
                )}
                {shop?.shopStatus && (
                  <Badge colorScheme={shopStatusColor} borderRadius="full" px={2} fontSize="10px">
                    {shop.shopStatus.toUpperCase()}
                  </Badge>
                )}
              </HStack>
            </VStack>
          </HStack>
        </DrawerHeader>

        <DrawerBody px={{ base: 3.5, md: 6 }} py={{ base: 3.5, md: 5 }}>
          {loading ? (
            <VStack spacing={4} align="stretch">
              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} h="78px" borderRadius="14px" />
                ))}
              </SimpleGrid>
              <Skeleton h="130px" borderRadius="14px" />
              <Skeleton h="160px" borderRadius="14px" />
              <Skeleton h="120px" borderRadius="14px" />
            </VStack>
          ) : !details ? (
            <Flex direction="column" align="center" justify="center" py={16} gap={3}>
              <Text fontSize="sm" color="var(--merchant-text-muted)">
                Unable to load seller details.
              </Text>
              {sellerShopId && (
                <Button
                  size="sm"
                  leftIcon={<Icon as={FiRefreshCw} />}
                  onClick={() => fetchSellerDetails(sellerShopId)}
                  bg="var(--color-primary, #065F68)"
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Retry
                </Button>
              )}
            </Flex>
          ) : (
            <VStack spacing={4} align="stretch">
              {/* Top KPI Summary Cards */}
              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
                <Box
                  p={3.5}
                  borderRadius="14px"
                  bg="var(--merchant-surface-alt, #f8fafc)"
                  border="1px solid"
                  borderColor="var(--merchant-border, #E2E8F0)"
                >
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="11px" fontWeight={600} color="var(--merchant-text-muted)">
                      Customers / Suppliers
                    </Text>
                    <Icon as={FiUsers} boxSize={3.5} color="teal.500" />
                  </HStack>
                  <Text fontSize="lg" fontWeight={800}>
                    {metrics.totalCustomers || 0} / {metrics.totalSuppliers || 0}
                  </Text>
                  <Text fontSize="10px" color="var(--merchant-text-muted)">
                    Receivable: {formatCurrency(metrics.customerReceivable)}
                  </Text>
                </Box>

                <Box
                  p={3.5}
                  borderRadius="14px"
                  bg="var(--merchant-surface-alt, #f8fafc)"
                  border="1px solid"
                  borderColor="var(--merchant-border, #E2E8F0)"
                >
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="11px" fontWeight={600} color="var(--merchant-text-muted)">
                      Products
                    </Text>
                    <Icon as={FiBox} boxSize={3.5} color="blue.500" />
                  </HStack>
                  <Text fontSize="lg" fontWeight={800}>
                    {metrics.totalProducts || 0}
                  </Text>
                  <Text fontSize="10px" color="var(--merchant-text-muted)">
                    {metrics.activeProducts || 0} Active · {metrics.outOfStockProducts || 0} Out of stock
                  </Text>
                </Box>

                <Box
                  p={3.5}
                  borderRadius="14px"
                  bg="var(--merchant-surface-alt, #f8fafc)"
                  border="1px solid"
                  borderColor="var(--merchant-border, #E2E8F0)"
                >
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="11px" fontWeight={600} color="var(--merchant-text-muted)">
                      Orders
                    </Text>
                    <Icon as={FiPackage} boxSize={3.5} color="orange.500" />
                  </HStack>
                  <Text fontSize="lg" fontWeight={800}>
                    {metrics.totalOrders || 0}
                  </Text>
                  <Text fontSize="10px" color="var(--merchant-text-muted)">
                    {metrics.deliveredOrders || 0} Delivered · {metrics.pendingOrders || 0} Pending
                  </Text>
                </Box>

                <Box
                  p={3.5}
                  borderRadius="14px"
                  bg="var(--merchant-surface-alt, #f8fafc)"
                  border="1px solid"
                  borderColor="var(--merchant-border, #E2E8F0)"
                >
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="11px" fontWeight={600} color="var(--merchant-text-muted)">
                      Total GMV & Khata
                    </Text>
                    <Icon as={FiActivity} boxSize={3.5} color="purple.500" />
                  </HStack>
                  <Text fontSize="lg" fontWeight={800} color={accentText}>
                    {formatCurrency(Number(metrics.totalGmv || 0) + Number(metrics.totalKhataAmount || 0))}
                  </Text>
                  <Text fontSize="10px" color="var(--merchant-text-muted)">
                    Orders: {formatCurrency(metrics.totalGmv)} · Khata ({metrics.totalKhataSales || 0}): {formatCurrency(metrics.totalKhataAmount)}
                  </Text>
                </Box>
              </SimpleGrid>

              {/* Owner Information */}
              <SectionCard title="Owner / Account Information" icon={FiUser} iconColor={accentText} iconBg={accentSoftBg}>
                <Grid templateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }} gap={3.5}>
                  <InfoRow label="Owner Name" value={owner?.name || seller?.name} icon={FiUser} iconColor={accentText} />
                  <InfoRow
                    label="Phone"
                    value={
                      <HStack spacing={1.5} flexWrap="wrap">
                        <Text>{owner?.phone || seller?.phone || "—"}</Text>
                        {owner?.phoneVerified && (
                          <Badge colorScheme="green" fontSize="9px" borderRadius="full">
                            Verified
                          </Badge>
                        )}
                      </HStack>
                    }
                    icon={FiPhone}
                    iconColor={accentText}
                  />
                  <InfoRow
                    label="Email"
                    value={owner?.email || seller?.email || "—"}
                    icon={FiMail}
                    iconColor={accentText}
                  />
                  <InfoRow
                    label="Account Status"
                    value={
                      <HStack spacing={1}>
                        <Icon
                          as={owner?.isActive ? FiCheckCircle : FiXCircle}
                          color={owner?.isActive ? statusActiveColor : statusInactiveColor}
                          boxSize={3.5}
                        />
                        <Text color={owner?.isActive ? statusActiveColor : statusInactiveColor}>
                          {owner?.isActive ? "Active" : "Inactive"}
                        </Text>
                      </HStack>
                    }
                  />
                  <InfoRow
                    label="Onboarding"
                    value={owner?.onboardingSource === "seller_created" ? "Seller Created" : "Self Signup"}
                  />
                  <InfoRow label="Joined On" value={formatDate(owner?.createdAt)} />
                </Grid>
              </SectionCard>

              {/* Shop & Verification Details */}
              <SectionCard title="Shop & Verification" icon={FiShoppingBag} iconColor={accentText} iconBg={accentSoftBg}>
                <Grid templateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }} gap={3.5}>
                  <InfoRow
                    label="Review Status"
                    value={
                      <Badge colorScheme={reviewStatusColor} borderRadius="full" px={2} fontSize="10px">
                        {shop?.reviewStatus ? shop.reviewStatus.replace("_", " ").toUpperCase() : "PENDING"}
                      </Badge>
                    }
                  />
                  <InfoRow
                    label="Visibility"
                    value={shop?.isActive ? "Active / Visible" : "Inactive / Hidden"}
                  />
                  <InfoRow label="Shop Phone" value={shop?.phone || shop?.contactInfo?.phone} icon={FiPhone} iconColor={accentText} />
                  <InfoRow label="Shop Email" value={shop?.email || shop?.contactInfo?.email} icon={FiMail} iconColor={accentText} />
                  <InfoRow
                    label="Rating"
                    value={
                      shop?.ratings?.totalRatings
                        ? `${Number(shop.ratings.averageRating || 0).toFixed(1)} ★ (${shop.ratings.totalRatings})`
                        : "No ratings yet"
                    }
                  />
                  <InfoRow label="Reviewed On" value={formatDate(shop?.reviewedAt)} />
                </Grid>

                {shop?.description && (
                  <Box mt={3.5} pt={3} borderTop="1px dashed" borderColor="var(--merchant-border, #E2E8F0)">
                    <Text fontSize="10px" fontWeight={700} color="var(--merchant-text-muted)" textTransform="uppercase" mb={1}>
                      Description
                    </Text>
                    <Text fontSize="xs" color="var(--merchant-text)">
                      {shop.description}
                    </Text>
                  </Box>
                )}

                {shop?.reviewRemarks && (
                  <Box mt={3} p={2.5} borderRadius="10px" bg={remarksBg} border="1px solid" borderColor={remarksBorder}>
                    <Text fontSize="10px" fontWeight={700} color={remarksTitleColor} textTransform="uppercase">
                      Review Remarks
                    </Text>
                    <Text fontSize="xs" color={remarksBodyColor} mt={0.5}>
                      {shop.reviewRemarks}
                    </Text>
                  </Box>
                )}

                {(shop?.categories?.length > 0 || shop?.tags?.length > 0 || shop?.paymentMethods?.length > 0) && (
                  <VStack align="stretch" spacing={2.5} mt={3.5} pt={3} borderTop="1px dashed" borderColor="var(--merchant-border, #E2E8F0)">
                    {shop?.categories?.length > 0 && (
                      <Box>
                        <Text fontSize="10px" fontWeight={700} color="var(--merchant-text-muted)" textTransform="uppercase" mb={1}>
                          Categories
                        </Text>
                        <Wrap spacing={1.5}>
                          {shop.categories.map((cat: string, idx: number) => (
                            <WrapItem key={idx}>
                              <Tag size="sm" colorScheme="teal" borderRadius="full" fontSize="11px">
                                {cat}
                              </Tag>
                            </WrapItem>
                          ))}
                        </Wrap>
                      </Box>
                    )}

                    {shop?.paymentMethods?.length > 0 && (
                      <Box>
                        <Text fontSize="10px" fontWeight={700} color="var(--merchant-text-muted)" textTransform="uppercase" mb={1}>
                          Accepted Payment Methods
                        </Text>
                        <Wrap spacing={1.5}>
                          {shop.paymentMethods.map((method: string, idx: number) => (
                            <WrapItem key={idx}>
                              <Tag size="sm" colorScheme="blue" variant="subtle" borderRadius="full" fontSize="11px">
                                {method}
                              </Tag>
                            </WrapItem>
                          ))}
                        </Wrap>
                      </Box>
                    )}
                  </VStack>
                )}
              </SectionCard>

              {/* Location & Address */}
              <SectionCard title="Location & Address" icon={FiMapPin} iconColor={accentText} iconBg={accentSoftBg}>
                <Grid templateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }} gap={3.5}>
                  <Box gridColumn={{ base: "span 2", md: "span 3" }}>
                    <InfoRow label="Full Address" value={fullAddress || "No address provided"} icon={FiMapPin} iconColor={accentText} />
                  </Box>
                  <InfoRow label="City" value={shop?.city || shop?.location?.city} />
                  <InfoRow label="State" value={shop?.state || shop?.location?.state} />
                  <InfoRow label="Postal Code" value={shop?.postalCode || shop?.location?.postalCode} />
                </Grid>
              </SectionCard>

              {/* Tax & Bank Details */}
              <SectionCard title="Tax & Bank Details" icon={FiCreditCard} iconColor={accentText} iconBg={accentSoftBg}>
                <Grid templateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }} gap={3.5}>
                  <InfoRow label="GST Number" value={shop?.gstNumber || "Not provided"} icon={FiFileText} iconColor={accentText} />
                  <InfoRow label="Bank Name" value={shop?.bankDetails?.bankName || "Not provided"} />
                  <InfoRow label="Account Holder" value={shop?.bankDetails?.accountHolderName || "Not provided"} />
                  <InfoRow label="Account Number" value={shop?.bankDetails?.accountNumber || "Not provided"} />
                  <InfoRow label="IFSC Code" value={shop?.bankDetails?.ifscCode || "Not provided"} />
                  <InfoRow label="Return Policy" value={shop?.returnPolicy || "Not specified"} icon={FiShield} iconColor={accentText} />
                </Grid>
              </SectionCard>

              {/* Recent Orders */}
              {recentOrders.length > 0 && (
                <SectionCard title="Recent Orders (Latest 5)" icon={FiPackage} iconColor={accentText} iconBg={accentSoftBg}>
                  <VStack spacing={2} align="stretch">
                    {recentOrders.map((order: any) => (
                      <Flex
                        key={order._id}
                        justify="space-between"
                        align="center"
                        p={2.5}
                        borderRadius="10px"
                        bg="var(--merchant-surface, #ffffff)"
                        border="1px solid"
                        borderColor="var(--merchant-border, #E2E8F0)"
                      >
                        <VStack align="start" spacing={0}>
                          <Text fontSize="xs" fontWeight={700}>
                            {order.orderId || order._id}
                          </Text>
                          <Text fontSize="10px" color="var(--merchant-text-muted)">
                            {formatDate(order.createdAt)}
                          </Text>
                        </VStack>
                        <HStack spacing={3}>
                          <Badge
                            colorScheme={
                              order.orderStatus === "delivered"
                                ? "green"
                                : order.orderStatus === "cancelled"
                                ? "red"
                                : "orange"
                            }
                            borderRadius="full"
                            px={2}
                            fontSize="10px"
                          >
                            {String(order.orderStatus || "").toUpperCase()}
                          </Badge>
                          <Text fontSize="xs" fontWeight={700} color="var(--color-primary, #065F68)">
                            {formatCurrency(order.total)}
                          </Text>
                        </HStack>
                      </Flex>
                    ))}
                  </VStack>
                </SectionCard>
              )}
            </VStack>
          )}
        </DrawerBody>

        <DrawerFooter
          borderTop="1px solid"
          borderColor="var(--merchant-border, #E2E8F0)"
          px={6}
          py={3.5}
          justifyContent="space-between"
        >
          <Box>
            {seller && onOpenBuyers && (
              <Button
                size="sm"
                variant="outline"
                borderColor={accentText}
                color={accentText}
                leftIcon={<Icon as={FiUsers} />}
                borderRadius="10px"
                onClick={() => {
                  onClose();
                  onOpenBuyers(seller);
                }}
              >
                View Buyers / Customers
              </Button>
            )}
          </Box>
          <Button
            size="sm"
            bg="var(--color-primary, #065F68)"
            color="white"
            borderRadius="10px"
            px={5}
            onClick={onClose}
            _hover={{ opacity: 0.9 }}
          >
            Close
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

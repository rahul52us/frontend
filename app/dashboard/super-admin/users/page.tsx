"use client";

import {
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Select,
  SimpleGrid,
  Skeleton,
  Text,
  Tooltip,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiEye,
  FiPhone,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiShoppingBag,
  FiUserCheck,
  FiUsers,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import CustomTable from "../../../component/config/component/CustomTable/CustomTable";
import {
  getMerchantTableProps,
  MerchantBadge,
  merchantGhostButtonProps,
  MerchantPageHeader,
  MerchantPageShell,
  MerchantStatCard,
} from "../../components/common/merchantDashboardUI";
import SellerBuyersDrawer, { SellerUserData } from "./components/SellerBuyersDrawer";
import { SellerDetailsDrawer } from "./components/SellerDetailsDrawer";
import { BlockUserModal } from "./components/BlockUserModal";

const CATEGORY_OPTIONS = [
  { label: "Sellers (Shop Owners)", value: "seller" },
  { label: "Customers (Parties)", value: "customer" },
  { label: "Suppliers (Parties)", value: "supplier" },
  { label: "App Users (All Registered)", value: "app_user" },
  { label: "System Admins", value: "admin" },
] as const;

const SuperAdminUsersPage = observer(() => {
  const toast = useToast();
  const accentText = useColorModeValue("var(--color-primary, #065F68)", "#5eead4");
  const accentSoftBg = useColorModeValue("rgba(6, 95, 104, 0.08)", "rgba(94, 234, 212, 0.14)");
  const statusActiveColor = useColorModeValue("green.600", "green.300");
  const statusInactiveColor = useColorModeValue("red.500", "red.300");
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [userType, setUserType] = useState("seller");
  const [activeFilter, setActiveFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [exporting, setExporting] = useState(false);

  // Independent Quick stats (Fetched once, completely independent of table filter)
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    sellerUsers: 0,
    customerUsers: 0,
    supplierUsers: 0,
    appUsers: 0,
  });

  const [blockTarget, setBlockTarget] = useState<any | null>(null);

  // Drawer modal state for seller buyers
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<SellerUserData | null>(null);

  // Drawer modal state for seller complete details
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = useState(false);
  const [selectedSellerForDetails, setSelectedSellerForDetails] = useState<SellerUserData | null>(null);

  // Debounce search input by 350ms to eliminate unnecessary API requests
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch users with optimized parameter generation
  const fetchUsers = useCallback(
    async (page: number = 1) => {
      setLoading(true);
      try {
        const params: Record<string, any> = {
          page,
          limit: 10,
        };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (userType !== "all") params.type = userType;
        if (activeFilter === "active") params.isActive = "true";
        if (activeFilter === "inactive") params.isActive = "false";
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const { data } = await axios.get("/user/admin/list", { params });
        if (data?.data) {
          setUsers(data.data.users || []);
          setTotalPages(data.data.totalPages || 1);
          setTotalUsers(data.data.total || 0);
        }
      } catch (err: any) {
        toast({
          title: "Failed to fetch users",
          description: err?.response?.data?.message || err?.message,
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, userType, activeFilter, startDate, endDate, toast]
  );

  // Dedicated Platform Users Excel Export (.xlsx)
  const exportUsersToExcel = useCallback(async () => {
    setExporting(true);
    try {
      const params: Record<string, any> = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (userType !== "all") params.type = userType;
      if (activeFilter === "active") params.isActive = "true";
      if (activeFilter === "inactive") params.isActive = "false";
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await axios.get("/user/admin/export", {
        params,
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `platform_users_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Excel export successful",
        description: "Users spreadsheet downloaded successfully",
        status: "success",
        duration: 3000,
      });
    } catch (err: any) {
      toast({
        title: "Export failed",
        description: err?.response?.data?.message || err?.message || "Failed to export",
        status: "error",
        duration: 3000,
      });
    } finally {
      setExporting(false);
    }
  }, [debouncedSearch, userType, activeFilter, startDate, endDate, toast]);

  // Fetch dedicated user stats directly (independent of table filters)
  const fetchStats = useCallback(async () => {
    try {
      const { data } = await axios.get("/user/admin/stats");
      if (data?.data) {
        setStats({
          totalUsers: data.data.totalUsers || 0,
          activeUsers: data.data.activeUsers || 0,
          sellerUsers: data.data.sellerUsers || 0,
          customerUsers: data.data.customerUsers || 0,
          supplierUsers: data.data.supplierUsers || 0,
          appUsers: data.data.appUsers || 0,
        });
      }
    } catch {
      // Non-blocking
    }
  }, []);

  const handleOpenSellerBuyers = useCallback(
    (sellerRow: any) => {
      const shop = sellerRow.shop || sellerRow.shopDetails || (sellerRow.company ? sellerRow.company : null);
      if (!shop?._id) {
        toast({
          title: "No seller shop ID found",
          status: "warning",
          duration: 2000,
        });
        return;
      }
      setSelectedSeller({
        _id: sellerRow._id,
        name: sellerRow.name,
        phone: sellerRow.phone,
        email: sellerRow.email,
        shopDetails: shop,
      });
      setIsDrawerOpen(true);
    },
    [toast]
  );

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setSelectedSeller(null);
  }, []);

  const handleOpenSellerDetails = useCallback(
    (sellerRow: any) => {
      const shop = sellerRow.shop || (sellerRow.company ? sellerRow.company : null);
      if (!shop?._id) {
        toast({
          title: "No seller shop ID found",
          status: "warning",
          duration: 2000,
        });
        return;
      }
      setSelectedSellerForDetails({
        _id: sellerRow._id,
        name: sellerRow.name,
        phone: sellerRow.phone,
        email: sellerRow.email,
        shopDetails: shop,
      });
      setIsDetailsDrawerOpen(true);
    },
    [toast]
  );

  const handleCloseDetailsDrawer = useCallback(() => {
    setIsDetailsDrawerOpen(false);
    setSelectedSellerForDetails(null);
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchUsers(currentPage);
  }, [fetchUsers, currentPage]);

  // Memoized columns definition dynamically adapting to current category
  const columns: any = useMemo(() => {
    const baseColumns: any[] = [
      {
        headerName: userType === "seller" ? "Seller / Owner" : userType === "customer" ? "Customer" : userType === "supplier" ? "Supplier" : "User Profile",
        key: "name",
        type: "component",
        metaData: {
          component: (row: any) => (
            <HStack spacing={3}>
              <Avatar
                size="sm"
                name={row.name || row.phone}
                src={row.pic}
                bg={userType === "seller" ? "brand.500" : userType === "customer" ? "teal.500" : userType === "supplier" ? "purple.500" : "blue.500"}
                color="white"
              />
              <VStack align="start" spacing={0}>
                <Text fontSize="sm" fontWeight={700}>
                  {row.name || "Unnamed"}
                </Text>
                <HStack spacing={1}>
                  <Icon as={FiPhone} boxSize={3} color="gray.500" />
                  <Text fontSize="xs" color="gray.500">
                    {row.phone || "—"}
                  </Text>
                </HStack>
              </VStack>
            </HStack>
          ),
        },
      },
    ];

    if (userType === "seller") {
      baseColumns.push({
        headerName: "Registered Shop",
        key: "shop",
        type: "component",
        metaData: {
          component: (row: any) => {
            if (!row.shop) {
              return <Text fontSize="xs" color="gray.500">—</Text>;
            }
            return (
              <VStack align="start" spacing={0.5}>
                <HStack spacing={1.5}>
                  <Icon as={FiShoppingBag} boxSize={3.5} color="brand.500" />
                  <Text fontSize="xs" fontWeight={700}>
                    {row.shop.name}
                  </Text>
                </HStack>
                <HStack spacing={1}>
                  <Badge
                    fontSize="9px"
                    colorScheme={
                      row.shop.shopStatus === "active" || row.shop.shopStatus === "approved"
                        ? "green"
                        : row.shop.shopStatus === "pending"
                        ? "orange"
                        : "gray"
                    }
                  >
                    {row.shop.shopStatus || "active"}
                  </Badge>
                  <Text fontSize="10px" color="gray.500">
                    ({row.shop.companyCode})
                  </Text>
                </HStack>
              </VStack>
            );
          },
        },
      });
    }

    if (userType === "customer" || userType === "supplier") {
      baseColumns.push(
        {
          headerName: userType === "customer" ? "Outstanding Balance" : "Pending Payable",
          key: "outstandingBalance",
          type: "component",
          metaData: {
            component: (row: any) => {
              const balance = Number(row.outstandingBalance || 0);
              return (
                <Text
                  fontSize="xs"
                  fontWeight={800}
                  color={balance > 0 ? (userType === "customer" ? "red.500" : "green.600") : "gray.600"}
                >
                  ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </Text>
              );
            },
          },
        }
      );
    }

    if (userType === "app_user") {
      baseColumns.push({
        headerName: "Onboarding",
        key: "onboardingSource",
        type: "component",
        metaData: {
          component: (row: any) => (
            <Badge
              colorScheme={row.onboardingSource === "seller_created" ? "orange" : "blue"}
              variant="subtle"
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="10px"
              fontWeight={700}
            >
              {row.onboardingSource === "seller_created" ? "Seller Added" : "Self Signup"}
            </Badge>
          ),
        },
      });
    }

    baseColumns.push(
      {
        headerName: "Status",
        key: "isActive",
        type: "component",
        metaData: {
          component: (row: any) => (
            <HStack spacing={1.5}>
              <Icon
                as={row.isActive && !row.blockedByAdmin ? FiCheckCircle : FiXCircle}
                color={row.isActive && !row.blockedByAdmin ? statusActiveColor : statusInactiveColor}
                boxSize={3.5}
              />
              <Text
                fontSize="xs"
                fontWeight={600}
                color={row.isActive && !row.blockedByAdmin ? statusActiveColor : statusInactiveColor}
              >
                {row.blockedByAdmin ? "Blocked" : row.isActive ? "Active" : "Inactive"}
              </Text>
            </HStack>
          ),
        },
      },
      {
        headerName: "Joined On",
        key: "createdAt",
        type: "component",
        metaData: {
          component: (row: any) => (
            <VStack align="start" spacing={0}>
              <Text fontSize="xs" fontWeight={600} color="var(--merchant-text)">
                {row.createdAt
                  ? new Date(row.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </Text>
              {row.createdAt && (
                <Text fontSize="10px" color="var(--merchant-text-muted)">
                  {new Date(row.createdAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              )}
            </VStack>
          ),
        },
      }
    );

    if (userType === "seller") {
      baseColumns.push({
        headerName: "Action",
        key: "action",
        type: "component",
        metaData: {
          component: (row: any) => {
            const hasShop = Boolean(row.shop);
            if (!hasShop) {
              return (
                <Text fontSize="xs" color="gray.400">
                  —
                </Text>
              );
            }
            return (
              <HStack spacing={1.5}>
                <Tooltip
                  label="View Seller Complete Details"
                  hasArrow
                  placement="top"
                  bg="var(--color-primary, #065F68)"
                  color="white"
                  fontSize="xs"
                  borderRadius="md"
                >
                  <IconButton
                    aria-label="View Seller Details"
                    icon={<Icon as={FiEye} boxSize={4} />}
                    size="sm"
                    variant="ghost"
                    color={accentText}
                    borderRadius="lg"
                    onClick={() => handleOpenSellerDetails(row)}
                    _hover={{
                      bg: "var(--color-primary, #065F68)",
                      color: "white",
                      transform: "translateY(-1px)",
                      boxShadow: "0 2px 8px rgba(6, 95, 104, 0.3)",
                    }}
                    _active={{
                      bg: "var(--color-primary-hover, #044249)",
                    }}
                    transition="all 0.15s ease-in-out"
                  />
                </Tooltip>
                <Tooltip
                  label="View Seller's Buyers / Customers"
                  hasArrow
                  placement="top"
                  bg="var(--color-primary, #065F68)"
                  color="white"
                  fontSize="xs"
                  borderRadius="md"
                >
                  <IconButton
                    aria-label="View Buyers"
                    icon={<Icon as={FiUsers} boxSize={4} />}
                    size="sm"
                    variant="ghost"
                    color={accentText}
                    borderRadius="lg"
                    onClick={() => handleOpenSellerBuyers(row)}
                    _hover={{
                      bg: "var(--color-primary, #065F68)",
                      color: "white",
                      transform: "translateY(-1px)",
                      boxShadow: "0 2px 8px rgba(6, 95, 104, 0.3)",
                    }}
                    _active={{
                      bg: "var(--color-primary-hover, #044249)",
                    }}
                    transition="all 0.15s ease-in-out"
                  />
                </Tooltip>
              </HStack>
            );
          },
        },
      });
    }

    // Customers and suppliers are khata entries, not logins, so there is nothing to block there
    if (userType === "seller" || userType === "app_user") {
      baseColumns.push({
        headerName: "Access",
        key: "access",
        type: "component",
        metaData: {
          component: (row: any) => (
            <Button
              size="xs"
              variant="outline"
              colorScheme={row.blockedByAdmin ? "green" : "red"}
              onClick={() => setBlockTarget(row)}
            >
              {row.blockedByAdmin ? "Unblock" : "Block"}
            </Button>
          ),
        },
      });
    }

    return baseColumns;
  }, [userType, handleOpenSellerBuyers, handleOpenSellerDetails, accentText, statusActiveColor, statusInactiveColor]);

  const tableActions = useMemo(
    () => ({
      pagination: {
        show: true,
        currentPage: currentPage,
        totalPages: totalPages,
        onClick: (page: number) => setCurrentPage(page),
      },
      search: {
        show: false,
      },
    }),
    [currentPage, totalPages]
  );

  const tableContainerSx = useMemo(
    () => ({
      "& > div": {
        bg: "transparent !important",
        boxShadow: "none !important",
        borderRadius: "0 !important",
        "& > div": {
          px: "0 !important",
          py: "0 !important",
          bg: "transparent !important",
          "& > div": {
            borderRadius: "16px !important",
          },
        },
      },
    }),
    []
  );

  const tablePropsConfig = useMemo(() => getMerchantTableProps("62vh"), []);

  return (
    <MerchantPageShell>
      {/* Page Header */}
      <MerchantPageHeader
        icon={FiUsers}
        title="Platform Users"
        badges={
          <MerchantBadge variant="primary">
            {totalUsers} {totalUsers === 1 ? "User" : "Users"}
          </MerchantBadge>
        }
        description="View, search and manage all buyers, sellers, and system accounts"
        actions={
          <Button
            {...merchantGhostButtonProps}
            size="sm"
            leftIcon={<Icon as={FiRefreshCw} boxSize={3.5} />}
            onClick={() => {
              fetchStats();
              fetchUsers(currentPage);
            }}
            isLoading={loading}
          >
            Refresh
          </Button>
        }
      />

      {/* Independent Metric Cards (Matched 100% to Common Dashboard & Shop Oversight Cards) */}
      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 3, md: 4 }} mb={{ base: 4, md: 6 }}>
        <MerchantStatCard
          label="Sellers"
          value={stats.sellerUsers}
          variant="panel"
          icon={FiShoppingBag}
          iconColor={dashboardPalette.accentStrong}
          iconBg="rgba(59, 130, 246, 0.12)"
          onClick={() => {
            setUserType("seller");
            setCurrentPage(1);
          }}
          boxShadow={userType === "seller" ? "0 8px 24px rgba(59, 130, 246, 0.22)" : undefined}
          transform={userType === "seller" ? "translateY(-2px)" : undefined}
          transition="all 0.25s ease"
        />
        <MerchantStatCard
          label="Customers"
          value={stats.customerUsers}
          variant="panel"
          icon={FiUsers}
          iconColor={dashboardPalette.success}
          iconBg="rgba(70, 201, 139, 0.14)"
          onClick={() => {
            setUserType("customer");
            setCurrentPage(1);
          }}
          boxShadow={userType === "customer" ? "0 8px 24px rgba(70, 201, 139, 0.22)" : undefined}
          transform={userType === "customer" ? "translateY(-2px)" : undefined}
          transition="all 0.25s ease"
        />
        <MerchantStatCard
          label="Suppliers"
          value={stats.supplierUsers}
          variant="panel"
          icon={FiUserCheck}
          iconColor={dashboardPalette.warning}
          iconBg="rgba(224, 179, 91, 0.14)"
          onClick={() => {
            setUserType("supplier");
            setCurrentPage(1);
          }}
          boxShadow={userType === "supplier" ? "0 8px 24px rgba(224, 179, 91, 0.22)" : undefined}
          transform={userType === "supplier" ? "translateY(-2px)" : undefined}
          transition="all 0.25s ease"
        />
        <MerchantStatCard
          label="App Users"
          value={stats.appUsers}
          variant="panel"
          icon={FiShield}
          iconColor={dashboardPalette.info}
          iconBg="rgba(139, 92, 246, 0.14)"
          onClick={() => {
            setUserType("app_user");
            setCurrentPage(1);
          }}
          boxShadow={userType === "app_user" ? "0 8px 24px rgba(139, 92, 246, 0.22)" : undefined}
          transform={userType === "app_user" ? "translateY(-2px)" : undefined}
          transition="all 0.25s ease"
        />
      </SimpleGrid>

      {/* Filter and Search Controls Row */}
      <Flex
        direction={{ base: "column", lg: "row" }}
        justify="space-between"
        align={{ base: "stretch", lg: "center" }}
        mb={4}
        gap={{ base: 2.5, lg: 3 }}
      >
        {/* Category Dropdown Selector (Dedicated switch) */}
        <Box w={{ base: "100%", lg: "auto" }}>
          <Select
            size="sm"
            value={userType}
            onChange={(e) => {
              setUserType(e.target.value);
              setCurrentPage(1);
            }}
            w={{ base: "100%", lg: "220px" }}
            flex={{ base: 1, lg: "initial" }}
            h="38px"
            borderRadius="12px"
            fontSize="xs"
            fontWeight="700"
            bg="var(--merchant-surface-alt)"
            borderColor="var(--merchant-border-strong)"
            color={accentText}
            _focus={{
              borderColor: "brand.500",
              boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
            }}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </Box>

        {/* Right Controls: Date Range + Search Bar + Active Status Filter + Export Excel Button */}
        <Flex
          direction={{ base: "column", md: "row" }}
          gap={2.5}
          align={{ base: "stretch", md: "center" }}
          flexWrap="wrap"
          ml={{ base: 0, lg: "auto" }}
        >
          {/* Compact Date Range Inputs */}
          <HStack
            spacing={1.5}
            bg="var(--merchant-surface-alt)"
            px={2.5}
            py={1}
            borderRadius="12px"
            border="1px solid"
            borderColor="var(--merchant-border-strong)"
            align="center"
            h="38px"
            w={{ base: "100%", md: "auto" }}
          >
            <Icon as={FiCalendar} color={accentText} boxSize={3.5} flexShrink={0} />
            <Input
              type="date"
              size="xs"
              h="26px"
              w={{ base: "auto", md: "115px" }}
              flex={{ base: 1, md: "initial" }}
              border="none"
              p={0}
              fontSize="11px"
              _focus={{ boxShadow: "none" }}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
            />
            <Text fontSize="10px" color="var(--merchant-text-muted)" fontWeight={700} flexShrink={0}>
              TO
            </Text>
            <Input
              type="date"
              size="xs"
              h="26px"
              w={{ base: "auto", md: "115px" }}
              flex={{ base: 1, md: "initial" }}
              border="none"
              p={0}
              fontSize="11px"
              _focus={{ boxShadow: "none" }}
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
            />
            {(startDate || endDate) && (
              <IconButton
                aria-label="Clear dates"
                icon={<Icon as={FiX} />}
                size="xs"
                h="20px"
                w="20px"
                minW="20px"
                variant="ghost"
                colorScheme="red"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setCurrentPage(1);
                }}
              />
            )}
          </HStack>

          <InputGroup size="sm" w={{ base: "100%", md: "240px", xl: "260px" }}>
            <InputLeftElement pointerEvents="none" h="38px">
              <Icon as={FiSearch} color="gray.400" />
            </InputLeftElement>
            <Input
              name="platform-user-search"
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, or email..."
              borderRadius="12px"
              h="38px"
              fontSize="xs"
              bg="var(--merchant-surface-alt)"
              borderColor="var(--merchant-border-strong)"
              _hover={{ borderColor: "brand.400" }}
              _focus={{
                borderColor: "brand.500",
                boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
              }}
            />
            {search && (
              <InputRightElement h="38px">
                <IconButton
                  aria-label="Clear search"
                  icon={<Icon as={FiX} />}
                  size="xs"
                  variant="ghost"
                  onClick={() => setSearch("")}
                />
              </InputRightElement>
            )}
          </InputGroup>

          <HStack spacing={2.5} w={{ base: "100%", md: "auto" }}>
            <Select
              size="sm"
              h="38px"
              w={{ base: "50%", md: "125px" }}
              flex={{ base: 1, md: "initial" }}
              flexShrink={0}
              borderRadius="12px"
              bg="var(--merchant-surface-alt)"
              borderColor="var(--merchant-border-strong)"
              fontSize="xs"
              fontWeight="600"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </Select>

            {/* Export Excel Button */}
            <Button
              size="sm"
              h="38px"
              px={3.5}
              w={{ base: "50%", md: "auto" }}
              flex={{ base: 1, md: "initial" }}
              bg="var(--color-primary, #065F68)"
              _hover={{
                bg: "var(--color-primary-hover, #044249)",
                transform: "translateY(-1px)",
                boxShadow: "0 4px 12px rgba(6, 95, 104, 0.3)",
              }}
              _active={{ bg: "var(--color-primary-dark, #032b30)" }}
              color="white"
              borderRadius="12px"
              fontSize="xs"
              fontWeight={600}
              leftIcon={<Icon as={FiDownload} boxSize={3.5} />}
              isLoading={exporting}
              loadingText="Exporting..."
              boxShadow="0 2px 6px rgba(6, 95, 104, 0.2)"
              transition="all 0.15s ease"
              onClick={exportUsersToExcel}
            >
              Export Excel
            </Button>
          </HStack>
        </Flex>
      </Flex>

      {/* Desktop View: Custom Table with clean outer container exactly matching Shops Page */}
      <Box
        display={{ base: "none", md: "block" }}
        dir="ltr"
        w="100%"
        sx={tableContainerSx}
      >
        <CustomTable
          columns={columns}
          data={users}
          loading={loading}
          actions={tableActions}
          {...tablePropsConfig}
        />
      </Box>

      {/* Mobile View: Clean Polished Cards */}
      <VStack spacing={3} align="stretch" display={{ base: "flex", md: "none" }} pb={16}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Box
              key={i}
              p={4}
              borderRadius="18px"
              borderWidth="1px"
              borderColor="var(--merchant-border)"
              bg="var(--merchant-surface)"
              boxShadow="0 2px 10px rgba(15, 23, 42, 0.04)"
            >
              <HStack spacing={3} align="center">
                <Skeleton boxSize="44px" borderRadius="full" flexShrink={0} />
                <VStack align="start" flex={1} spacing={2}>
                  <Skeleton h="15px" w="65%" borderRadius="md" />
                  <Skeleton h="12px" w="45%" borderRadius="md" />
                </VStack>
                <Skeleton h="22px" w="58px" borderRadius="full" />
              </HStack>
            </Box>
          ))
        ) : users.length === 0 ? (
          <Box
            textAlign="center"
            py={10}
            px={4}
            bg="var(--merchant-surface-alt)"
            borderRadius="18px"
            borderWidth="1px"
            borderColor="var(--merchant-border)"
          >
            <Text fontSize="sm" color="var(--merchant-text-muted)" fontWeight="600">
              No users found matching your filters
            </Text>
          </Box>
        ) : (
          users.map((u: any) => {
            const roleKey = u.userRole || (u.shop || u.type === "seller" ? "seller" : u.type === "superAdmin" || u.type === "admin" ? "admin" : userType);
            const isSeller = roleKey === "seller";
            const isCustomer = roleKey === "customer";
            const isSupplier = roleKey === "supplier";
            const isAdmin = roleKey === "admin";
            const roleBadgeColor = isAdmin ? "purple" : isSeller ? "blue" : isCustomer ? "teal" : isSupplier ? "orange" : "cyan";
            const roleText = isAdmin ? "Admin" : isSeller ? "Seller" : isCustomer ? "Customer" : isSupplier ? "Supplier" : "App User";

            return (
              <Box
                key={u._id}
                p={4}
                border="1px solid"
                borderColor="var(--merchant-border)"
                borderRadius="18px"
                bg="var(--merchant-surface)"
                boxShadow="0 2px 10px rgba(15, 23, 42, 0.04)"
                transition="all 0.2s ease"
              >
                <Flex align="start" justify="space-between" gap={3}>
                  <HStack spacing={3} minW={0} flex={1}>
                    <Avatar
                      size="md"
                      name={u.name || u.phone}
                      src={u.pic}
                      bg={isSeller ? "var(--color-primary, #065F68)" : isCustomer ? "teal.500" : isSupplier ? "purple.500" : "blue.500"}
                      color="white"
                      fontWeight={700}
                      flexShrink={0}
                    />
                    <VStack align="start" spacing={0.5} minW={0}>
                      <Text fontSize="sm" fontWeight={700} color="var(--merchant-text)" noOfLines={1}>
                        {u.name || "Unnamed"}
                      </Text>
                      <HStack spacing={1.5} color="var(--merchant-text-muted)">
                        <Icon as={FiPhone} boxSize={3} color={accentText} />
                        <Text fontSize="xs" fontWeight={500}>
                          {u.phone || "—"}
                        </Text>
                      </HStack>
                    </VStack>
                  </HStack>

                  <VStack align="end" spacing={1} flexShrink={0}>
                    <Badge colorScheme={roleBadgeColor} borderRadius="full" px={2.5} py={0.5} fontSize="10px" fontWeight={700}>
                      {roleText}
                    </Badge>
                    <HStack spacing={1}>
                      <Icon
                        as={u.isActive ? FiCheckCircle : FiXCircle}
                        color={u.isActive ? "green.500" : "red.400"}
                        boxSize={3}
                      />
                      <Text fontSize="10px" fontWeight={600} color={u.isActive ? "green.600" : "red.500"}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Text>
                    </HStack>
                  </VStack>
                </Flex>

                {u.shop && (
                  <Flex
                    mt={3}
                    px={3}
                    py={2}
                    borderRadius="12px"
                    bg="var(--merchant-surface-alt)"
                    border="1px solid"
                    borderColor="var(--merchant-border)"
                    align="center"
                    justify="space-between"
                    gap={2}
                  >
                    <HStack spacing={2} minW={0}>
                      <Icon as={FiShoppingBag} boxSize={3.5} color="var(--color-primary, #065F68)" flexShrink={0} />
                      <Text fontSize="xs" fontWeight={700} color="var(--merchant-text)" noOfLines={1}>
                        {u.shop.name}
                      </Text>
                    </HStack>
                    <HStack spacing={1.5} flexShrink={0}>
                      {u.shop.shopStatus && (
                        <Badge
                          fontSize="9px"
                          borderRadius="full"
                          px={2}
                          colorScheme={
                            u.shop.shopStatus === "active" || u.shop.shopStatus === "approved"
                              ? "green"
                              : u.shop.shopStatus === "pending"
                              ? "orange"
                              : "gray"
                          }
                        >
                          {u.shop.shopStatus}
                        </Badge>
                      )}
                      {u.shop.companyCode && (
                        <Text fontSize="10px" fontWeight={600} color="var(--merchant-text-muted)">
                          {u.shop.companyCode}
                        </Text>
                      )}
                    </HStack>
                  </Flex>
                )}

                {(isCustomer || isSupplier) && (
                  <Flex
                    mt={3}
                    px={3}
                    py={2}
                    borderRadius="12px"
                    bg="var(--merchant-surface-alt)"
                    border="1px solid"
                    borderColor="var(--merchant-border)"
                    align="center"
                    justify="space-between"
                  >
                    <Text fontSize="11px" fontWeight={600} color="var(--merchant-text-muted)">
                      {isCustomer ? "Outstanding Balance" : "Pending Payable"}
                    </Text>
                    <Text
                      fontSize="xs"
                      fontWeight={800}
                      color={Number(u.outstandingBalance || 0) > 0 ? (isCustomer ? "red.500" : "green.600") : "gray.600"}
                    >
                      ₹{Number(u.outstandingBalance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </Text>
                  </Flex>
                )}

                {/* Bottom Action Row */}
                <Flex align="center" justify="space-between" mt={3} pt={2.5} borderTop="1px solid" borderColor="var(--merchant-border)" gap={2}>
                  <Text fontSize="11px" fontWeight={500} color="var(--merchant-text-muted)">
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : ""}
                  </Text>
                  {u.shop && (
                    <HStack spacing={2}>
                      <Button
                        size="xs"
                        h="28px"
                        px={3}
                        variant="outline"
                        borderColor={accentText}
                        color={accentText}
                        borderRadius="full"
                        fontWeight={600}
                        leftIcon={<Icon as={FiEye} boxSize={3} />}
                        _hover={{
                          bg: accentSoftBg,
                        }}
                        onClick={() => handleOpenSellerDetails(u)}
                      >
                        Details
                      </Button>
                      <Button
                        size="xs"
                        h="28px"
                        px={3}
                        bg="var(--color-primary, #065F68)"
                        color="white"
                        borderRadius="full"
                        fontWeight={600}
                        leftIcon={<Icon as={FiUsers} boxSize={3} />}
                        _hover={{
                          bg: "var(--color-primary-hover, #044249)",
                        }}
                        onClick={() => handleOpenSellerBuyers(u)}
                      >
                        Buyers
                      </Button>
                    </HStack>
                  )}
                </Flex>
              </Box>
            );
          })
        )}

        {/* Mobile Pagination */}
        {totalPages > 1 && (
          <Flex justify="space-between" align="center" pt={3}>
            <Text fontSize="xs" color="var(--merchant-text-muted)">
              Page {currentPage} of {totalPages}
            </Text>
            <HStack spacing={2}>
              <IconButton
                aria-label="Previous page"
                icon={<FiChevronLeft />}
                size="sm"
                variant="outline"
                borderRadius="10px"
                isDisabled={currentPage <= 1 || loading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              />
              <IconButton
                aria-label="Next page"
                icon={<FiChevronRight />}
                size="sm"
                variant="outline"
                borderRadius="10px"
                isDisabled={currentPage >= totalPages || loading}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              />
            </HStack>
          </Flex>
        )}
      </VStack>

      {/* Modular Seller Buyers Drawer */}
      <SellerBuyersDrawer
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
        seller={selectedSeller}
      />

      {/* Modular Seller Complete Details Drawer */}
      <BlockUserModal
        user={blockTarget}
        onClose={() => setBlockTarget(null)}
        onDone={() => fetchUsers(currentPage)}
      />
      <SellerDetailsDrawer
        isOpen={isDetailsDrawerOpen}
        onClose={handleCloseDetailsDrawer}
        seller={selectedSellerForDetails}
        onOpenBuyers={handleOpenSellerBuyers}
      />
    </MerchantPageShell>
  );
});

export default SuperAdminUsersPage;

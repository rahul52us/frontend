"use client";

import {
  Badge,
  Box,
  Button,
  Circle,
  Divider,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useBreakpointValue,
  useColorModeValue,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiBell,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiExternalLink,
  FiEye,
  FiGlobe,
  FiImage,
  FiPlusCircle,
  FiRefreshCw,
  FiRepeat,
  FiSearch,
  FiSend,
  FiShoppingBag,
  FiSmartphone,
  FiTrash2,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import ConfirmationModal from "../../../component/common/ConfirmationModal/ConfirmationModal";
import BottomSheetDrawer from "../../../component/common/Drawer/BottomSheetDrawer";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import CustomInput from "../../../component/config/component/customInput/CustomInput";
import CustomTable from "../../../component/config/component/CustomTable/CustomTable";
import { notifyError, notifySuccess } from "../../../config/utils/notification";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import {
  getMerchantTableProps,
  MerchantBadge,
  merchantGhostButtonProps,
  MerchantPageHeader,
  MerchantPageShell,
  MerchantStatCard,
} from "../../components/common/merchantDashboardUI";

type AudiencePreset = "all" | "buyers" | "sellers" | "admins" | "specific";

const AUDIENCE_PRESETS: Array<{
  key: AudiencePreset;
  label: string;
  subtitle: string;
  icon: any;
}> = [
  { key: "all", label: "All Users", subtitle: "Every buyer & seller", icon: FiGlobe },
  { key: "buyers", label: "Buyers Only", subtitle: "Customer accounts", icon: FiUsers },
  { key: "sellers", label: "Sellers", subtitle: "Shop owners", icon: FiShoppingBag },
  { key: "specific", label: "Specific Users", subtitle: "Search & pick", icon: FiUser },
];

const CATEGORY_OPTIONS = [
  { value: "announcement", label: "Platform Announcement" },
  { value: "offer", label: "Offers & Deals" },
  { value: "order", label: "Orders & Delivery" },
  { value: "wallet", label: "Wallet & Cashback" },
  { value: "shop", label: "Seller / Shop Update" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Normal" },
  { value: "high", label: "High (Urgent Push)" },
];

const DESTINATION_PRESETS = [
  { label: "Home", url: "/" },
  { label: "My Orders", url: "/account?tab=orders" },
  { label: "Wallet & Referrals", url: "/account?tab=wallet" },
  { label: "Seller Orders", url: "/dashboard/orders" },
  { label: "Shops", url: "/shops" },
];

const BROADCAST_TEMPLATES = [
  {
    label: "Mega Sale",
    audience: "buyers" as AudiencePreset,
    category: "offer",
    priority: "high" as const,
    title: "Weekend Mega Sale is Live!",
    message: "Shop from verified local stores on Business Sahayata and unlock special discounts + wallet cashback today.",
    actionUrl: "/shops",
  },
  {
    label: "Wallet Cashback",
    audience: "all" as AudiencePreset,
    category: "wallet",
    priority: "high" as const,
    title: "Earn Wallet Cashback & Referral Bonus",
    message: "Invite friends to Business Sahayata and earn wallet points on every eligible delivered order!",
    actionUrl: "/account?tab=wallet",
  },
  {
    label: "Seller Update",
    audience: "sellers" as AudiencePreset,
    category: "shop",
    priority: "medium" as const,
    title: "Action Required: Check Pending Orders",
    message: "Please review your pending orders and delivery slots in Seller Dashboard to keep dispatch on time.",
    actionUrl: "/dashboard/orders",
  },
  {
    label: "Order Alert",
    audience: "buyers" as AudiencePreset,
    category: "order",
    priority: "medium" as const,
    title: "Track Your Recent Orders Live",
    message: "Check your delivery slot, order status, and wallet rewards anytime from My Orders.",
    actionUrl: "/account?tab=orders",
  },
];

interface RecipientOption {
  recipientId: string;
  name?: string;
  phone?: string;
  email?: string;
  type?: string;
}

interface BroadcastHistoryRecord {
  id: string;
  broadcastId: string;
  title: string;
  message: string;
  category: string;
  priority: "low" | "medium" | "high";
  actionUrl?: string;
  imageUrl?: string;
  status?: "sent" | "scheduled" | "cancelled";
  scheduledAt?: string | null;
  targetMode: string;
  roles: string[];
  recipientCount: number;
  readCount: number;
  clickCount?: number;
  pushSentCount: number;
  pushTokenCount: number;
  pushStatus?: "queued" | "sent" | "none";
  firebaseConfigured: boolean;
  createdAt: string;
}

interface ChannelStatus {
  firebaseConfigured: boolean;
  totalActiveUsers: number;
  usersWithFcmTokens: number;
  totalFcmTokens: number;
  totalBroadcasts: number;
}

const formatAudienceLabel = (targetMode: string, roles: string[]) => {
  if (targetMode === "broadcast" || targetMode === "all") return "All Users";
  if (targetMode === "user") return "Specific Users";
  if (targetMode === "role") {
    if (roles.includes("seller") && !roles.includes("user")) return "Sellers";
    if (roles.includes("user") && !roles.includes("seller")) return "Buyers";
    if (roles.length > 0) return roles.join(", ");
  }
  return targetMode || "All Users";
};

const formatCategoryLabel = (category: string) => {
  return CATEGORY_OPTIONS.find((c) => c.value === category)?.label || category || "Announcement";
};

export default function SuperAdminNotificationsPage() {
  const isMobile = useBreakpointValue({ base: true, md: false });
  const {
    isOpen: isComposeOpen,
    onOpen: onComposeOpen,
    onClose: onComposeClose,
  } = useDisclosure();

  const surfaceBg = dashboardPalette.surface;
  const shellBg = dashboardPalette.surfaceSoft;
  const borderCol = dashboardPalette.border;
  const textCol = dashboardPalette.text;
  const textMuted = dashboardPalette.textMuted;
  const [historyFilter, setHistoryFilter] = useState<
    "all" | "broadcast" | "buyers" | "sellers" | "user" | "scheduled"
  >("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedBroadcast, setSelectedBroadcast] = useState<BroadcastHistoryRecord | null>(null);

  // Compose Form State
  const [audience, setAudience] = useState<AudiencePreset>("all");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("announcement");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("high");
  const [actionUrl, setActionUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [sendPush, setSendPush] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);

  // Recipient Search State
  const [recipientSearch, setRecipientSearch] = useState("");
  const [recipientOptions, setRecipientOptions] = useState<RecipientOption[]>([]);
  const [recipientLoading, setRecipientLoading] = useState(false);

  // Persisted History & Status State
  const [historyLoading, setHistoryLoading] = useState(true);
  const [sentHistory, setSentHistory] = useState<BroadcastHistoryRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [filterCounts, setFilterCounts] = useState({
    all: 0,
    broadcast: 0,
    buyers: 0,
    sellers: 0,
    user: 0,
    scheduled: 0,
  });
  const [channelStatus, setChannelStatus] = useState<ChannelStatus>({
    firebaseConfigured: false,
    totalActiveUsers: 0,
    usersWithFcmTokens: 0,
    totalFcmTokens: 0,
    totalBroadcasts: 0,
  });

  // Delete Confirmation Modal
  const [recordToDelete, setRecordToDelete] = useState<BroadcastHistoryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadBroadcastData = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent);
    try {
      if (!isSilent) {
        setHistoryLoading(true);
      }
      const [statusRes, historyRes] = await Promise.all([
        axios.get("/notifications/admin/status"),
        axios.get("/notifications/admin/history", {
          params: {
            page,
            limit: 10,
            filter: historyFilter,
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
          },
        }),
      ]);

      if (statusRes?.data?.data) {
        setChannelStatus(statusRes.data.data);
      }
      const historyData = historyRes?.data?.data;
      const items = Array.isArray(historyData?.items) ? historyData.items : [];
      if (isSilent) {
        setSentHistory((prev) => {
          if (prev.length === 0) return items;
          const byId = new Map(items.map((item: BroadcastHistoryRecord) => [item.id, item]));
          return prev.map((existing) => byId.get(existing.id) || existing);
        });
      } else {
        setSentHistory(items);
      }
      setTotalPages(Math.max(1, Number(historyData?.totalPages) || 1));
      setTotalFiltered(Number(historyData?.total) || 0);
      if (historyData?.filterCounts) {
        setFilterCounts(historyData.filterCounts);
      }
    } catch (err: any) {
      if (!isSilent) {
        notifyError(err?.response?.data?.message || "Failed to load broadcast history.", {
          title: "Load Failed",
          duration: 3000,
        });
      }
    } finally {
      if (!isSilent) {
        setHistoryLoading(false);
      }
    }
  }, [page, historyFilter, debouncedSearch]);

  useEffect(() => {
    loadBroadcastData();
  }, [loadBroadcastData]);

  // Silently update only the queued broadcast rows in-place without flashing the table
  useEffect(() => {
    const hasQueued = sentHistory.some((item) => item.pushStatus === "queued");
    if (!hasQueued) return;
    const timer = setTimeout(() => {
      loadBroadcastData({ silent: true });
    }, 2500);
    return () => clearTimeout(timer);
  }, [sentHistory, loadBroadcastData]);

  // Fetch recipients when picking specific users
  useEffect(() => {
    if (audience !== "specific") return;

    let isCancelled = false;
    const fetchRecipients = async () => {
      try {
        setRecipientLoading(true);
        const { data } = await axios.get("/notifications/recipients", {
          params: {
            search: recipientSearch.trim() || undefined,
            limit: 25,
          },
        });
        if (!isCancelled) {
          const rawItems = Array.isArray(data?.data?.items) ? data.data.items : [];
          const normalized = rawItems
            .map((item: any) => {
              const rawId = item?._id ?? item?.id ?? item?.userId;
              const recipientId =
                typeof rawId === "string"
                  ? rawId
                  : rawId && typeof rawId?.toString === "function"
                  ? rawId.toString()
                  : "";
              return {
                recipientId: recipientId.trim(),
                name: item?.name,
                phone: item?.phone,
                email: item?.email,
                type: item?.type,
              } satisfies RecipientOption;
            })
            .filter((item: RecipientOption) => Boolean(item.recipientId));
          setRecipientOptions(normalized);
        }
      } catch {
        if (!isCancelled) setRecipientOptions([]);
      } finally {
        if (!isCancelled) setRecipientLoading(false);
      }
    };

    const timer = setTimeout(fetchRecipients, 200);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [audience, recipientSearch]);

  const resetForm = () => {
    setTitle("");
    setMessage("");
    setActionUrl("");
    setImageUrl("");
    setScheduleEnabled(false);
    setScheduledAt("");
    setSelectedUserIds([]);
    setRecipientSearch("");
    setCategory("announcement");
    setPriority("high");
    setSendPush(true);
  };

  const toggleUserSelection = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildPayload = () => {
    let targetMode: "broadcast" | "role" | "user" = "broadcast";
    let roles: string[] | undefined = undefined;
    let userIds: string[] | undefined = undefined;

    if (audience === "buyers") {
      targetMode = "role";
      roles = ["user"];
    } else if (audience === "sellers") {
      targetMode = "role";
      roles = ["seller"];
    } else if (audience === "admins") {
      targetMode = "role";
      roles = ["admin", "superAdmin"];
    } else if (audience === "specific") {
      targetMode = "user";
      userIds = selectedUserIds;
    }

    return {
      targetMode,
      ...(roles ? { roles } : {}),
      ...(userIds ? { userIds } : {}),
      title: title.trim(),
      message: message.trim(),
      category,
      priority,
      actionUrl: actionUrl.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      ...(scheduleEnabled && scheduledAt ? { scheduledAt: new Date(scheduledAt).toISOString() } : {}),
      sendPush,
    };
  };

  const handleSubmit = async (event?: React.FormEvent) => {
    if (event) event.preventDefault();

    if (!title.trim()) {
      notifyError("Please enter a notification title.", { title: "Missing Title", duration: 3000 });
      return;
    }
    if (!message.trim()) {
      notifyError("Please enter a notification message.", { title: "Missing Message", duration: 3000 });
      return;
    }
    if (audience === "specific" && selectedUserIds.length === 0) {
      notifyError("Select at least one user to notify.", {
        title: "No Users Selected",
        duration: 3000,
      });
      return;
    }

    if (scheduleEnabled) {
      if (!scheduledAt) {
        notifyError("Select a date & time to schedule this broadcast.", {
          title: "Missing Schedule Time",
          duration: 3000,
        });
        return;
      }
      if (new Date(scheduledAt).getTime() <= Date.now()) {
        notifyError("Scheduled time must be in the future.", {
          title: "Invalid Schedule Time",
          duration: 3000,
        });
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = buildPayload();
      const { data } = await axios.post("/notifications/send", payload);
      const isScheduled = Boolean(data?.data?.scheduled);
      const insertedCount = data?.data?.insertedCount ?? 0;
      const pushResult = data?.data?.pushResult;

      if (isScheduled) {
        notifySuccess(
          `Broadcast scheduled for ${new Date(scheduledAt).toLocaleString("en-IN")}.`,
          {
            title: "Broadcast Scheduled",
            duration: 4000,
          }
        );
      } else {
        const isQueued = Boolean(data?.data?.queued);
        const pushSummary = isQueued
          ? " · Background streaming started"
          : sendPush && pushResult?.configured
          ? ` · ${pushResult.successCount || 0}/${pushResult.tokenCount || 0} mobile push sent`
          : "";

        notifySuccess(
          `Delivered in-app to ${insertedCount} user(s)${pushSummary}.`,
          {
            title: "Broadcast Dispatched",
            duration: 4000,
          }
        );
      }

      resetForm();
      onComposeClose();
      await loadBroadcastData();
    } catch (err: any) {
      notifyError(
        err?.response?.data?.errors?.[0]?.message ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to send broadcast.",
        { title: "Dispatch Failed", duration: 4000 }
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendTest = async () => {
    try {
      setTesting(true);
      const { data } = await axios.post("/notifications/admin/test", {
        title: title.trim() || "Business Sahayata Test Alert",
        message: message.trim() || "Testing mobile push & in-app bell from Broadcast Center.",
        category,
        priority,
        actionUrl: actionUrl.trim() || "/account?tab=wallet",
        ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
      });
      const pushResult = data?.data?.pushResult;
      const pushMsg = pushResult?.configured
        ? ` (${pushResult.successCount || 0}/${pushResult.tokenCount || 0} device push)`
        : "";
      notifySuccess(`Test notification sent to your account${pushMsg}.`, {
        title: "Test Sent",
        duration: 3500,
      });
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to send test notification.", {
        title: "Test Failed",
        duration: 3000,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleReuseBroadcast = (row: BroadcastHistoryRecord) => {
    const roles = Array.isArray(row.roles) ? row.roles : [];
    setSelectedUserIds([]);
    if (row.targetMode === "role" && roles.includes("seller") && !roles.includes("user")) {
      setAudience("sellers");
    } else if (row.targetMode === "role" && roles.includes("user") && !roles.includes("seller")) {
      setAudience("buyers");
    } else if (row.targetMode === "user") {
      setAudience("specific");
    } else {
      setAudience("all");
    }
    setTitle(row.title || "");
    setMessage(row.message || "");
    setCategory(row.category || "announcement");
    setPriority(row.priority || "high");
    setActionUrl(row.actionUrl || "");
    setImageUrl(row.imageUrl || "");
    setScheduleEnabled(false);
    setScheduledAt("");
    onComposeOpen();
  };

  const handleDeleteHistory = async () => {
    if (!recordToDelete) return;
    try {
      setDeleting(true);
      await axios.delete(`/notifications/admin/history/${encodeURIComponent(recordToDelete.id)}`);
      setSentHistory((prev) => prev.filter((item) => item.id !== recordToDelete.id));
      setChannelStatus((prev) => ({
        ...prev,
        totalBroadcasts: Math.max(0, prev.totalBroadcasts - 1),
      }));
      notifySuccess("Broadcast removed from history and user inboxes.", {
        title: "Broadcast Deleted",
        duration: 2500,
      });
      setRecordToDelete(null);
      await loadBroadcastData();
    } catch (err: any) {
      notifyError(err?.response?.data?.message || "Failed to delete broadcast.", {
        title: "Delete Failed",
        duration: 3000,
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        headerName: "Notification",
        key: "title",
        type: "component",
        props: { minW: "240px" },
        metaData: {
          component: (row: BroadcastHistoryRecord) => (
            <VStack align="start" spacing={0.5} py={1}>
              <HStack spacing={1.5}>
                <Text fontWeight="700" fontSize="sm" color={textCol} noOfLines={1}>
                  {row.title}
                </Text>
                {row.status === "scheduled" && (
                  <Badge colorScheme="purple" borderRadius="full" fontSize="9px">
                    Scheduled
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color={textMuted} noOfLines={1} maxW="320px">
                {row.message}
              </Text>
              <HStack spacing={2} fontSize="11px" color={dashboardPalette.accentStrong}>
                {row.actionUrl ? (
                  <HStack spacing={1}>
                    <Icon as={FiExternalLink} boxSize={3} />
                    <Text noOfLines={1}>{row.actionUrl}</Text>
                  </HStack>
                ) : null}
                {row.imageUrl ? (
                  <HStack spacing={1} color={textMuted}>
                    <Icon as={FiImage} boxSize={3} />
                    <Text>Banner</Text>
                  </HStack>
                ) : null}
              </HStack>
            </VStack>
          ),
        },
      },
      {
        headerName: "Audience",
        key: "targetMode",
        type: "component",
        metaData: {
          component: (row: BroadcastHistoryRecord) => (
            <VStack align="start" spacing={1}>
              <MerchantBadge tone="accent">
                {formatAudienceLabel(row.targetMode, row.roles)}
              </MerchantBadge>
              <Text fontSize="11px" color={textMuted}>
                {formatCategoryLabel(row.category)}
              </Text>
            </VStack>
          ),
        },
      },
      {
        headerName: "Delivery & Push",
        key: "recipientCount",
        type: "component",
        metaData: {
          component: (row: BroadcastHistoryRecord) => {
            const readPct =
              row.recipientCount > 0
                ? Math.round((row.readCount / row.recipientCount) * 100)
                : 0;
            const clicks = Number(row.clickCount || 0);
            const ctrPct =
              row.recipientCount > 0 ? Math.round((clicks / row.recipientCount) * 100) : 0;
            return (
              <VStack align="start" spacing={1} minW="165px">
                <HStack justify="space-between" w="full" spacing={2}>
                  <Text fontSize="xs" fontWeight="700" color={textCol}>
                    {row.recipientCount} sent · {row.readCount} read
                  </Text>
                  <Text fontSize="11px" fontWeight="800" color={dashboardPalette.accentStrong}>
                    {readPct}%
                  </Text>
                </HStack>
                <Box w="full" h="5px" borderRadius="full" bg={shellBg} overflow="hidden">
                  <Box
                    h="full"
                    w={`${Math.min(100, readPct)}%`}
                    bg="var(--color-primary, #065F68)"
                    borderRadius="full"
                  />
                </Box>
                <HStack justify="space-between" w="full" fontSize="11px" color={textMuted}>
                  <Text>
                    {row.pushStatus === "queued"
                      ? "FCM: Sending..."
                      : row.pushTokenCount > 0
                      ? `FCM: ${row.pushSentCount}/${row.pushTokenCount}`
                      : row.firebaseConfigured
                      ? "FCM: 0 tokens"
                      : "In-app only"}
                  </Text>
                  <Text fontWeight="700" color={clicks > 0 ? dashboardPalette.success : textMuted}>
                    {clicks} click{clicks === 1 ? "" : "s"} ({ctrPct}% CTR)
                  </Text>
                </HStack>
              </VStack>
            );
          },
        },
      },
      {
        headerName: "Priority",
        key: "priority",
        type: "component",
        metaData: {
          component: (row: BroadcastHistoryRecord) => (
            <Badge
              colorScheme={
                row.priority === "high"
                  ? "red"
                  : row.priority === "medium"
                  ? "orange"
                  : "gray"
              }
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="10px"
              textTransform="uppercase"
            >
              {row.priority}
            </Badge>
          ),
        },
      },
      {
        headerName: "Sent At",
        key: "createdAt",
        type: "component",
        metaData: {
          component: (row: BroadcastHistoryRecord) => (
            <HStack spacing={1.5} color={textMuted} fontSize="xs">
              <Icon as={FiClock} boxSize={3.5} />
              <Text whiteSpace="nowrap">
                {new Date(row.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </HStack>
          ),
        },
      },
      {
        headerName: "Action",
        key: "action",
        type: "component",
        metaData: {
          component: (row: BroadcastHistoryRecord) => (
            <HStack spacing={1}>
              <IconButton
                aria-label="View details"
                icon={<Icon as={FiEye} />}
                size="sm"
                variant="ghost"
                color={textMuted}
                borderRadius="10px"
                title="View broadcast details"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBroadcast(row);
                }}
              />
              <IconButton
                aria-label="Reuse broadcast"
                icon={<Icon as={FiRepeat} />}
                size="sm"
                variant="ghost"
                color={dashboardPalette.accentStrong}
                borderRadius="10px"
                title="Reuse & resend this broadcast"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReuseBroadcast(row);
                }}
              />
              <IconButton
                aria-label="Delete broadcast"
                icon={<Icon as={FiTrash2} />}
                size="sm"
                variant="ghost"
                colorScheme="red"
                borderRadius="10px"
                title="Delete broadcast from history & user inboxes"
                onClick={(e) => {
                  e.stopPropagation();
                  setRecordToDelete(row);
                }}
              />
            </HStack>
          ),
        },
      },
    ],
    [textCol, textMuted]
  );

  const handleFilterChange = (
    nextFilter: "all" | "broadcast" | "buyers" | "sellers" | "user" | "scheduled"
  ) => {
    setHistoryFilter(nextFilter);
    setPage(1);
  };

  const renderComposeForm = () => (
    <Box as="form" onSubmit={handleSubmit} pb={{ base: 6, md: 2 }}>
      <VStack spacing={4} align="stretch">
        {/* Quick Business Sahayata Templates */}
        <Box>
          <Text fontSize="xs" fontWeight="700" color={textMuted} mb={2}>
            Quick Templates
          </Text>
          <HStack spacing={2} flexWrap="wrap">
            {BROADCAST_TEMPLATES.map((tpl) => (
              <Button
                key={tpl.label}
                size="xs"
                variant="outline"
                borderColor={borderCol}
                bg={shellBg}
                color={textCol}
                borderRadius="full"
                onClick={() => {
                  setAudience(tpl.audience);
                  setCategory(tpl.category);
                  setPriority(tpl.priority);
                  setTitle(tpl.title);
                  setMessage(tpl.message);
                  setActionUrl(tpl.actionUrl);
                }}
              >
                {tpl.label}
              </Button>
            ))}
          </HStack>
        </Box>

        {/* Live Mobile Notification Preview */}
        <Box
          p={3.5}
          borderRadius="16px"
          border="1px solid"
          borderColor={borderCol}
          bg={shellBg}
        >
          <HStack justify="space-between" mb={2}>
            <HStack spacing={2}>
              <Circle size="20px" bg="var(--color-primary, #065F68)" color="white">
                <Icon as={FiBell} boxSize={2.5} />
              </Circle>
              <Text fontSize="11px" fontWeight="700" color={textMuted}>
                Business Sahayata · now
              </Text>
            </HStack>
            <MerchantBadge tone="soft">{formatCategoryLabel(category)}</MerchantBadge>
          </HStack>
          <Text fontSize="sm" fontWeight="800" color={textCol} noOfLines={1}>
            {title.trim() || "Notification headline preview"}
          </Text>
          <Text fontSize="xs" color={textMuted} noOfLines={2} mt={0.5}>
            {message.trim() || "Your message will appear here on buyer & seller devices."}
          </Text>
          {actionUrl.trim() ? (
            <HStack spacing={1} mt={1.5} fontSize="11px" color={dashboardPalette.accentStrong}>
              <Icon as={FiExternalLink} boxSize={3} />
              <Text noOfLines={1}>Opens: {actionUrl.trim()}</Text>
            </HStack>
          ) : null}
          {imageUrl.trim() && /^https?:\/\//i.test(imageUrl.trim()) ? (
            <Box mt={2.5} borderRadius="10px" overflow="hidden" maxH="120px">
              <Image
                src={imageUrl.trim()}
                alt="Notification banner preview"
                w="full"
                h="100px"
                objectFit="cover"
              />
            </Box>
          ) : null}
        </Box>

        {/* Audience Presets */}
        <Box>
          <Text fontSize="xs" fontWeight="700" color={textMuted} mb={2}>
            Who should receive this? *
          </Text>
          <SimpleGrid columns={2} spacing={2.5}>
            {AUDIENCE_PRESETS.map((preset) => {
              const isSelected = audience === preset.key;
              return (
                <Box
                  key={preset.key}
                  p={3}
                  borderRadius="14px"
                  border="1.5px solid"
                  borderColor={isSelected ? dashboardPalette.accent : borderCol}
                  bg={isSelected ? dashboardPalette.accentSoft : shellBg}
                  cursor="pointer"
                  onClick={() => setAudience(preset.key)}
                  transition="all 0.15s ease"
                >
                  <HStack spacing={2.5} align="start">
                    <Circle
                      size="28px"
                      bg={isSelected ? dashboardPalette.accent : surfaceBg}
                      color={isSelected ? "white" : textMuted}
                    >
                      <Icon as={preset.icon} boxSize={3.5} />
                    </Circle>
                    <Box minW={0}>
                      <Text fontSize="xs" fontWeight="800" color={textCol} noOfLines={1}>
                        {preset.label}
                      </Text>
                      <Text fontSize="11px" color={textMuted} noOfLines={1}>
                        {preset.subtitle}
                      </Text>
                    </Box>
                  </HStack>
                </Box>
              );
            })}
          </SimpleGrid>
        </Box>

        {/* Specific User Picker */}
        {audience === "specific" && (
          <Box p={3.5} borderRadius="16px" border="1px solid" borderColor={borderCol} bg={shellBg}>
            <VStack spacing={3} align="stretch">
              <CustomInput
                type="text"
                name="recipientSearch"
                label="Search Buyers or Sellers"
                placeholder="Search by name, phone number, or email..."
                value={recipientSearch}
                onChange={(e: any) => setRecipientSearch(e.target.value)}
              />

              <Flex justify="space-between" align="center">
                <Text fontSize="xs" fontWeight="700" color={textMuted}>
                  Selected: {selectedUserIds.length} user(s)
                </Text>
                {selectedUserIds.length > 0 && (
                  <Button
                    variant="link"
                    size="xs"
                    color={dashboardPalette.accent}
                    onClick={() => setSelectedUserIds([])}
                  >
                    Clear All
                  </Button>
                )}
              </Flex>

              <Box
                border="1px solid"
                borderColor={borderCol}
                borderRadius="12px"
                p={2}
                maxH="180px"
                overflowY="auto"
                bg={surfaceBg}
              >
                {recipientLoading ? (
                  <HStack py={4} justify="center">
                    <Spinner size="sm" color={dashboardPalette.accent} />
                    <Text fontSize="xs" color={textMuted}>
                      Searching users...
                    </Text>
                  </HStack>
                ) : recipientOptions.length === 0 ? (
                  <Text fontSize="xs" color={textMuted} textAlign="center" py={4}>
                    No users found. Try another name or phone number.
                  </Text>
                ) : (
                  <VStack align="stretch" spacing={1.5}>
                    {recipientOptions.map((item) => {
                      const isSelected = selectedUserIds.includes(item.recipientId);
                      return (
                        <Box
                          key={item.recipientId}
                          px={3}
                          py={2}
                          borderRadius="10px"
                          cursor="pointer"
                          border="1px solid"
                          borderColor={isSelected ? dashboardPalette.accent : borderCol}
                          bg={isSelected ? dashboardPalette.accentSoft : shellBg}
                          onClick={() => toggleUserSelection(item.recipientId)}
                        >
                          <HStack justify="space-between" align="center">
                            <Box minW={0}>
                              <Text fontSize="xs" fontWeight="700" color={textCol} noOfLines={1}>
                                {item.name || "User"} ({item.type === "seller" ? "Seller" : "Buyer"})
                              </Text>
                              <Text fontSize="11px" color={textMuted} noOfLines={1}>
                                {item.phone || item.email || item.recipientId}
                              </Text>
                            </Box>
                            <MerchantBadge tone={isSelected ? "accent" : "soft"}>
                              {isSelected ? "Selected" : "Select"}
                            </MerchantBadge>
                          </HStack>
                        </Box>
                      );
                    })}
                  </VStack>
                )}
              </Box>
            </VStack>
          </Box>
        )}

        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
          <CustomInput
            type="select"
            name="category"
            label="Notification Type"
            value={CATEGORY_OPTIONS.find((opt) => opt.value === category)}
            onChange={(opt: any) => setCategory(opt?.value || "announcement")}
            options={CATEGORY_OPTIONS}
          />
          <CustomInput
            type="select"
            name="priority"
            label="Urgency"
            value={PRIORITY_OPTIONS.find((opt) => opt.value === priority)}
            onChange={(opt: any) => setPriority(opt?.value || "high")}
            options={PRIORITY_OPTIONS}
          />
        </SimpleGrid>

        <CustomInput
          type="text"
          name="title"
          label="Headline"
          placeholder="e.g. Weekend Mega Sale — Extra 2% Wallet Cashback!"
          required
          value={title}
          onChange={(e: any) => setTitle(e.target.value)}
        />

        <CustomInput
          type="textarea"
          name="message"
          label="Message"
          placeholder="Write a clear message for Business Sahayata buyers or sellers..."
          rows={4}
          required
          value={message}
          onChange={(e: any) => setMessage(e.target.value)}
        />

        {/* Deep Link / Destination */}
        <Box>
          <CustomInput
            type="text"
            name="actionUrl"
            label="Open Page on Tap (Optional)"
            placeholder="/account?tab=wallet or /shops"
            value={actionUrl}
            onChange={(e: any) => setActionUrl(e.target.value)}
          />
          <HStack spacing={1.5} mt={2} flexWrap="wrap">
            {DESTINATION_PRESETS.map((preset) => (
              <Button
                key={preset.url}
                size="xs"
                variant={actionUrl === preset.url ? "solid" : "outline"}
                bg={actionUrl === preset.url ? "var(--color-primary, #065F68)" : undefined}
                color={actionUrl === preset.url ? "white" : textMuted}
                borderColor={borderCol}
                _hover={
                  actionUrl === preset.url
                    ? { bg: "var(--color-primary-hover, #044249)" }
                    : { bg: shellBg }
                }
                borderRadius="full"
                onClick={() => setActionUrl(preset.url)}
              >
                {preset.label}
              </Button>
            ))}
          </HStack>
        </Box>

        {/* Rich Media Banner Image URL */}
        <CustomInput
          type="text"
          name="imageUrl"
          label="Push Banner Image URL (Optional)"
          placeholder="https://... (shows rich banner image in phone notification)"
          value={imageUrl}
          onChange={(e: any) => setImageUrl(e.target.value)}
        />

        {/* Schedule Send Later */}
        <Box
          p={3.5}
          borderRadius="14px"
          border="1px solid"
          borderColor={borderCol}
          bg={shellBg}
        >
          <Flex justify="space-between" align="center" gap={3}>
            <HStack spacing={3}>
              <Circle size="34px" bg="rgba(124, 58, 237, 0.12)" color="#7c3aed">
                <Icon as={FiCalendar} boxSize={4} />
              </Circle>
              <Box>
                <Text fontSize="xs" fontWeight="800" color={textCol}>
                  Schedule for Later
                </Text>
                <Text fontSize="11px" color={textMuted}>
                  Auto-send at a future date & time
                </Text>
              </Box>
            </HStack>
            <Switch
              colorScheme="purple"
              isChecked={scheduleEnabled}
              onChange={(e) => setScheduleEnabled(e.target.checked)}
            />
          </Flex>
          {scheduleEnabled && (
            <Box mt={3}>
              <Input
                type="datetime-local"
                size="sm"
                borderRadius="10px"
                bg={surfaceBg}
                borderColor={borderCol}
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </Box>
          )}
        </Box>

        {/* FCM Mobile Push Toggle */}
        <Flex
          p={3.5}
          borderRadius="14px"
          border="1px solid"
          borderColor={borderCol}
          bg={shellBg}
          justify="space-between"
          align="center"
          gap={3}
        >
          <HStack spacing={3}>
            <Circle
              size="34px"
              bg={channelStatus.firebaseConfigured ? "rgba(16, 185, 129, 0.14)" : "rgba(148, 163, 184, 0.18)"}
              color={channelStatus.firebaseConfigured ? dashboardPalette.success : textMuted}
            >
              <Icon as={FiSmartphone} boxSize={4} />
            </Circle>
            <Box>
              <Text fontSize="xs" fontWeight="800" color={textCol}>
                Send Mobile & Web Push (FCM)
              </Text>
              <Text fontSize="11px" color={textMuted}>
                {channelStatus.firebaseConfigured
                  ? `Ready for ${channelStatus.usersWithFcmTokens} registered device(s)`
                  : "In-app bell only — Firebase service account not active"}
              </Text>
            </Box>
          </HStack>
          <Switch
            colorScheme="brand"
            isChecked={sendPush}
            isDisabled={!channelStatus.firebaseConfigured}
            onChange={(e) => setSendPush(e.target.checked)}
          />
        </Flex>

        <Divider borderColor={borderCol} />

        <Flex
          direction={{ base: "column-reverse", md: "row" }}
          justify="space-between"
          align={{ base: "stretch", md: "center" }}
          gap={2.5}
        >
          <Flex gap={2.5} w={{ base: "full", md: "auto" }}>
            <Button
              size={{ base: "md", md: "sm" }}
              flex={{ base: 1, md: "initial" }}
              variant="outline"
              borderColor={borderCol}
              borderRadius="12px"
              leftIcon={<FiSmartphone />}
              isLoading={testing}
              loadingText="Testing..."
              onClick={handleSendTest}
            >
              Test to Me
            </Button>
            <Button
              display={{ base: "inline-flex", md: "none" }}
              flex={1}
              {...merchantGhostButtonProps}
              borderRadius="12px"
              onClick={onComposeClose}
            >
              Cancel
            </Button>
          </Flex>
          <HStack spacing={2.5} w={{ base: "full", md: "auto" }}>
            <Button
              display={{ base: "none", md: "inline-flex" }}
              {...merchantGhostButtonProps}
              borderRadius="14px"
              onClick={onComposeClose}
            >
              Cancel
            </Button>
            <Button
              w={{ base: "full", md: "auto" }}
              leftIcon={scheduleEnabled ? <FiCalendar /> : <FiSend />}
              isLoading={submitting}
              loadingText={scheduleEnabled ? "Scheduling..." : "Sending..."}
              bg="var(--color-primary, #065F68)"
              _hover={{ bg: "var(--color-primary-hover, #044249)" }}
              color="white"
              borderRadius="14px"
              px={6}
              onClick={() => handleSubmit()}
            >
              {scheduleEnabled ? "Schedule Broadcast" : "Send Broadcast"}
            </Button>
          </HStack>
        </Flex>
      </VStack>
    </Box>
  );

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FiBell}
        title="Broadcast Center"
        description="Send announcements, offer alerts, and order/wallet updates to Business Sahayata buyers and sellers."
        badges={
          <HStack spacing={2}>
            <MerchantBadge tone={channelStatus.firebaseConfigured ? "success" : "accent"}>
              <Icon as={FiSmartphone} mr={1} />
              {channelStatus.firebaseConfigured ? "In-App + FCM Push Ready" : "In-App Ready"}
            </MerchantBadge>
            <MerchantBadge tone={filterCounts.all > 0 ? "accent" : "soft"}>
              {filterCounts.all} Broadcasts
            </MerchantBadge>
          </HStack>
        }
        actions={
          <HStack spacing={2.5}>
            <Button
              leftIcon={<FiRefreshCw />}
              {...merchantGhostButtonProps}
              borderRadius="14px"
              onClick={() => loadBroadcastData()}
              isLoading={historyLoading}
            >
              Refresh
            </Button>
            <Button
              leftIcon={<FiPlusCircle />}
              onClick={onComposeOpen}
              bg="var(--color-primary, #065F68)"
              _hover={{ bg: "var(--color-primary-hover, #044249)" }}
              color="white"
              borderRadius="14px"
              px={5}
            >
              New Broadcast
            </Button>
          </HStack>
        }
        mobileActions={
          <Button
            size="sm"
            bg="var(--color-primary, #065F68)"
            _hover={{ bg: "var(--color-primary-hover, #044249)" }}
            color="white"
            borderRadius="full"
            leftIcon={<FiPlusCircle />}
            onClick={onComposeOpen}
          >
            Broadcast
          </Button>
        }
      />

      <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={{ base: 3, md: 4 }} mb={{ base: 4, md: 6 }}>
        <MerchantStatCard
          label="Sent Broadcasts"
          value={filterCounts.all}
          icon={FiCheckCircle}
          variant="panel"
          iconColor={dashboardPalette.accentStrong}
          iconBg="rgba(99, 102, 241, 0.12)"
        />
        <MerchantStatCard
          label="Active Users"
          value={channelStatus.totalActiveUsers}
          icon={FiUsers}
          variant="panel"
          iconColor={dashboardPalette.success}
          iconBg="rgba(70, 201, 139, 0.14)"
          valueColor={dashboardPalette.success}
        />
        <MerchantStatCard
          label="FCM Push Devices"
          value={channelStatus.usersWithFcmTokens}
          icon={FiSmartphone}
          variant="panel"
          iconColor="#7c3aed"
          iconBg="rgba(124, 58, 237, 0.12)"
        />
        <MerchantStatCard
          label="Push Channel"
          value={channelStatus.firebaseConfigured ? "FCM Active" : "In-App Only"}
          icon={FiGlobe}
          variant="panel"
          iconColor={channelStatus.firebaseConfigured ? dashboardPalette.success : "#f59e0b"}
          iconBg={
            channelStatus.firebaseConfigured
              ? "rgba(70, 201, 139, 0.14)"
              : "rgba(245, 158, 11, 0.14)"
          }
        />
      </SimpleGrid>

      {/* Filter, Search & Count Summary Bar */}
      <Flex justify="space-between" align="center" mb={4} flexWrap="wrap" gap={3}>
        <HStack spacing={2} flexWrap="wrap">
          {[
            { key: "all", label: `All Broadcasts (${filterCounts.all})` },
            { key: "broadcast", label: `All Users (${filterCounts.broadcast})` },
            { key: "buyers", label: `Buyers (${filterCounts.buyers})` },
            { key: "sellers", label: `Sellers (${filterCounts.sellers})` },
            { key: "user", label: `Specific (${filterCounts.user})` },
            { key: "scheduled", label: `Scheduled (${filterCounts.scheduled})` },
          ].map((tab) => {
            const active = historyFilter === tab.key;
            return (
              <Button
                key={tab.key}
                size="xs"
                onClick={() => handleFilterChange(tab.key as any)}
                bg={active ? "var(--color-primary, #065F68)" : surfaceBg}
                color={active ? "white" : textMuted}
                border="1px solid"
                borderColor={active ? "var(--color-primary, #065F68)" : borderCol}
                _hover={{
                  bg: active ? "var(--color-primary-hover, #044249)" : shellBg,
                }}
                borderRadius="10px"
                px={3.5}
                py={4}
                fontWeight="700"
              >
                {tab.label}
              </Button>
            );
          })}
        </HStack>

        <HStack spacing={2.5} flexWrap="wrap">
          <InputGroup size="sm" w={{ base: "full", sm: "230px" }}>
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color={textMuted} />
            </InputLeftElement>
            <Input
              placeholder="Search title or message..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              bg={surfaceBg}
              borderColor={borderCol}
              borderRadius="10px"
              fontSize="xs"
            />
          </InputGroup>
          <MerchantBadge tone="soft">{totalFiltered} Matching</MerchantBadge>
        </HStack>
      </Flex>

      {!historyLoading && sentHistory.length === 0 ? (
        <VStack
          py={12}
          px={4}
          spacing={3}
          borderRadius="18px"
          border="1px dashed"
          borderColor={borderCol}
          bg={surfaceBg}
          textAlign="center"
        >
          <Circle size="48px" bg={shellBg} border="1px solid" borderColor={borderCol}>
            <Icon as={FiBell} boxSize={5} color={dashboardPalette.accentStrong} />
          </Circle>
          <VStack spacing={1}>
            <Text fontWeight="800" fontSize="md" color={textCol}>
              {filterCounts.all === 0 ? "No broadcasts sent yet" : "No broadcasts in this filter"}
            </Text>
            <Text fontSize="sm" color={textMuted} maxW="420px">
              {filterCounts.all === 0
                ? "Send your first Business Sahayata announcement, festival offer, or seller update. Every broadcast is saved here with delivery and read counts."
                : "Try switching the audience filter above or compose a new broadcast."}
            </Text>
          </VStack>
          {filterCounts.all > 0 && historyFilter !== "all" ? (
            <Button
              {...merchantGhostButtonProps}
              borderRadius="14px"
              onClick={() => handleFilterChange("all")}
              mt={2}
            >
              Show All Broadcasts
            </Button>
          ) : (
            <Button
              leftIcon={<FiSend />}
              bg="var(--color-primary, #065F68)"
              _hover={{ bg: "var(--color-primary-hover, #044249)" }}
              color="white"
              borderRadius="14px"
              onClick={onComposeOpen}
              mt={2}
            >
              {filterCounts.all === 0 ? "Send First Broadcast" : "New Broadcast"}
            </Button>
          )}
        </VStack>
      ) : (
        <>
          <Box
            display={{ base: "none", md: "block" }}
            dir="ltr"
            w="100%"
            sx={{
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
            }}
          >
            <CustomTable
              {...getMerchantTableProps()}
              columns={columns}
              data={sentHistory}
              loading={historyLoading}
              serial={{ show: true, text: "S.No." }}
            />
          </Box>

          <VStack display={{ base: "flex", md: "none" }} spacing={3} align="stretch">
            {historyLoading && sentHistory.length === 0 ? (
              <Flex py={10} justify="center" align="center" gap={3}>
                <Spinner size="md" color={dashboardPalette.accent} />
                <Text fontSize="sm" color={textMuted}>
                  Loading broadcast history...
                </Text>
              </Flex>
            ) : (
              sentHistory.map((row) => (
              <Box
                key={row.id}
                p={3.5}
                borderRadius="16px"
                border="1px solid"
                borderColor={borderCol}
                bg={surfaceBg}
              >
                <Flex justify="space-between" align="start" gap={2} mb={1.5}>
                  <Text fontWeight="800" fontSize="sm" color={textCol} noOfLines={1}>
                    {row.title}
                  </Text>
                  <Badge
                    colorScheme={
                      row.priority === "high"
                        ? "red"
                        : row.priority === "medium"
                        ? "orange"
                        : "gray"
                    }
                    borderRadius="full"
                    fontSize="10px"
                  >
                    {row.priority}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color={textMuted} noOfLines={2} mb={2.5}>
                  {row.message}
                </Text>
                <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
                  <HStack spacing={2}>
                    <MerchantBadge tone="accent">
                      {formatAudienceLabel(row.targetMode, row.roles)}
                    </MerchantBadge>
                    <Text fontSize="11px" color={textMuted}>
                      {row.recipientCount} sent · {row.readCount} read
                    </Text>
                  </HStack>
                  <HStack spacing={1}>
                    <IconButton
                      aria-label="View details"
                      icon={<Icon as={FiEye} />}
                      size="xs"
                      variant="ghost"
                      color={textMuted}
                      onClick={() => setSelectedBroadcast(row)}
                    />
                    <IconButton
                      aria-label="Reuse broadcast"
                      icon={<Icon as={FiRepeat} />}
                      size="xs"
                      variant="ghost"
                      color={dashboardPalette.accentStrong}
                      onClick={() => handleReuseBroadcast(row)}
                    />
                    <IconButton
                      aria-label="Delete broadcast"
                      icon={<Icon as={FiTrash2} />}
                      size="xs"
                      variant="ghost"
                      colorScheme="red"
                      onClick={() => setRecordToDelete(row)}
                    />
                  </HStack>
                </Flex>
              </Box>
            ))
            )}
          </VStack>

          {totalPages > 1 && (
            <Flex
              mt={4}
              px={4}
              py={3}
              borderRadius="14px"
              border="1px solid"
              borderColor={borderCol}
              bg={surfaceBg}
              justify="space-between"
              align="center"
              flexWrap="wrap"
              gap={3}
            >
              <Text fontSize="xs" fontWeight="600" color={textMuted}>
                Page {page} of {totalPages} ({totalFiltered} records)
              </Text>
              <HStack spacing={2}>
                <Button
                  size="xs"
                  {...merchantGhostButtonProps}
                  borderRadius="10px"
                  isDisabled={page <= 1 || historyLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="xs"
                  {...merchantGhostButtonProps}
                  borderRadius="10px"
                  isDisabled={page >= totalPages || historyLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          )}
        </>
      )}

      {isMobile ? (
        <BottomSheetDrawer
          isOpen={isComposeOpen}
          onClose={onComposeClose}
          title="New Broadcast"
        >
          {renderComposeForm()}
        </BottomSheetDrawer>
      ) : (
        <CustomDrawer
          open={isComposeOpen}
          close={onComposeClose}
          title="New Business Sahayata Broadcast"
          width="540px"
        >
          {renderComposeForm()}
        </CustomDrawer>
      )}

      <ConfirmationModal
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(null)}
        onConfirm={handleDeleteHistory}
        title="Delete Broadcast"
        message={
          recordToDelete
            ? `Delete "${recordToDelete.title}"? This removes it from broadcast history and user notification inboxes.`
            : ""
        }
        confirmText={deleting ? "Deleting..." : "Delete"}
      />

      {/* Broadcast Details Drawer */}
      <CustomDrawer
        open={Boolean(selectedBroadcast)}
        close={() => setSelectedBroadcast(null)}
        title="Broadcast Details"
        width="460px"
      >
        {selectedBroadcast && (
          <VStack spacing={4} align="stretch" pb={4}>
            <HStack justify="space-between" flexWrap="wrap" gap={2}>
              <MerchantBadge tone="accent">
                {formatAudienceLabel(selectedBroadcast.targetMode, selectedBroadcast.roles)}
              </MerchantBadge>
              <Badge
                colorScheme={selectedBroadcast.status === "scheduled" ? "purple" : "green"}
                borderRadius="full"
                px={3}
                py={0.5}
                fontSize="11px"
              >
                {selectedBroadcast.status === "scheduled" ? "Scheduled" : "Sent"}
              </Badge>
            </HStack>

            <Box p={4} borderRadius="16px" border="1px solid" borderColor={borderCol} bg={shellBg}>
              <Text fontSize="md" fontWeight="800" color={textCol} mb={1.5}>
                {selectedBroadcast.title}
              </Text>
              <Text fontSize="sm" color={textMuted} whiteSpace="pre-wrap">
                {selectedBroadcast.message}
              </Text>
              {selectedBroadcast.imageUrl ? (
                <Box mt={3} borderRadius="12px" overflow="hidden">
                  <Image
                    src={selectedBroadcast.imageUrl}
                    alt={selectedBroadcast.title}
                    w="full"
                    maxH="180px"
                    objectFit="cover"
                  />
                </Box>
              ) : null}
              {selectedBroadcast.actionUrl ? (
                <HStack spacing={1.5} mt={3} fontSize="xs" color={dashboardPalette.accentStrong}>
                  <Icon as={FiExternalLink} boxSize={3.5} />
                  <Text>{selectedBroadcast.actionUrl}</Text>
                </HStack>
              ) : null}
            </Box>

            <SimpleGrid columns={2} spacing={3}>
              <Box p={3} borderRadius="14px" border="1px solid" borderColor={borderCol} bg={surfaceBg}>
                <Text fontSize="11px" color={textMuted} fontWeight="700">
                  In-App Delivered
                </Text>
                <Text fontSize="lg" fontWeight="800" color={textCol}>
                  {selectedBroadcast.recipientCount}
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" border="1px solid" borderColor={borderCol} bg={surfaceBg}>
                <Text fontSize="11px" color={textMuted} fontWeight="700">
                  Read Count
                </Text>
                <Text fontSize="lg" fontWeight="800" color={dashboardPalette.success}>
                  {selectedBroadcast.readCount} (
                  {selectedBroadcast.recipientCount > 0
                    ? Math.round(
                        (selectedBroadcast.readCount / selectedBroadcast.recipientCount) * 100
                      )
                    : 0}
                  %)
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" border="1px solid" borderColor={borderCol} bg={surfaceBg}>
                <Text fontSize="11px" color={textMuted} fontWeight="700">
                  FCM Push Sent
                </Text>
                <Text fontSize="lg" fontWeight="800" color={textCol}>
                  {selectedBroadcast.pushSentCount} / {selectedBroadcast.pushTokenCount}
                </Text>
              </Box>
              <Box p={3} borderRadius="14px" border="1px solid" borderColor={borderCol} bg={surfaceBg}>
                <Text fontSize="11px" color={textMuted} fontWeight="700">
                  Clicks & CTR
                </Text>
                <Text fontSize="lg" fontWeight="800" color={dashboardPalette.accentStrong}>
                  {Number(selectedBroadcast.clickCount || 0)} (
                  {selectedBroadcast.recipientCount > 0
                    ? Math.round(
                        (Number(selectedBroadcast.clickCount || 0) /
                          selectedBroadcast.recipientCount) *
                          100
                      )
                    : 0}
                  %)
                </Text>
              </Box>
              <Box
                p={3}
                borderRadius="14px"
                border="1px solid"
                borderColor={borderCol}
                bg={surfaceBg}
                gridColumn="span 2"
              >
                <Text fontSize="11px" color={textMuted} fontWeight="700">
                  {selectedBroadcast.status === "scheduled" ? "Scheduled For" : "Sent At"}
                </Text>
                <Text fontSize="xs" fontWeight="700" color={textCol} mt={1}>
                  {new Date(
                    selectedBroadcast.scheduledAt || selectedBroadcast.createdAt
                  ).toLocaleString("en-IN")}
                </Text>
              </Box>
            </SimpleGrid>

            <Divider borderColor={borderCol} />

            <HStack justify="flex-end" spacing={2.5}>
              <Button
                {...merchantGhostButtonProps}
                borderRadius="12px"
                leftIcon={<FiRepeat />}
                onClick={() => {
                  const target = selectedBroadcast;
                  setSelectedBroadcast(null);
                  handleReuseBroadcast(target);
                }}
              >
                Reuse
              </Button>
              <Button
                colorScheme="red"
                variant="outline"
                borderRadius="12px"
                leftIcon={<FiTrash2 />}
                onClick={() => {
                  const target = selectedBroadcast;
                  setSelectedBroadcast(null);
                  setRecordToDelete(target);
                }}
              >
                Delete
              </Button>
            </HStack>
          </VStack>
        )}
      </CustomDrawer>
    </MerchantPageShell>
  );
}

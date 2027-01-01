"use client";

import { Box, Button, Center, Flex, HStack, Icon, Select, SimpleGrid, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiCalendar, FiCheckCircle, FiClock, FiDollarSign } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import JobPanel from "../../../component/services/JobPanel";
import { BookingStatusBadge } from "../../../component/services/ServiceUi";
import { formatRupees, formatWhen, getErrorMessage, ServiceBooking } from "../../../utils/serviceBooking";
import { merchantGhostButtonProps, MerchantPanel, merchantPrimaryButtonProps, MerchantStatCard } from "../../components/common/merchantDashboardUI";

const VIEWS = [["open", "Open"], ["disputed", "Problems"], ["completed", "Done"], ["cancelled", "Cancelled"]] as const;

const ServiceJobsTab = ({ companyId, technicians, openId }: { companyId: string; technicians: any[]; openId: string }) => {
  const toast = useToast({ position: "top" });
  const [view, setView] = useState<string>("open");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [jobId, setJobId] = useState(openId);
  const [moving, setMoving] = useState("");
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    setFailed(false);
    try {
      const response = await axios.get(`/services/shop/${companyId}/bookings`, { params: { view, page } });
      if (mine === latest.current) setData(response.data.data);
    } catch {
      if (mine === latest.current) setFailed(true);
    }
  }, [companyId, view, page]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const assign = async (booking: ServiceBooking, technician: string) => {
    setMoving(booking._id);
    try {
      const response = await axios.post(`/services/shop/${companyId}/bookings/${booking._id}/assign`, { technician });
      toast({ title: response.data.message, status: "success", duration: 2500 });
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    } finally {
      await load();
      setMoving("");
    }
  };

  if (failed) return <LoadError onRetry={load} />;
  if (!data) {
    return (
      <VStack align="stretch" spacing={4}>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 3, md: 4 }}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} h={{ base: "96px", md: "118px" }} borderRadius="16px" />
          ))}
        </SimpleGrid>
        <Skeleton h="120px" borderRadius="16px" />
      </VStack>
    );
  }
  const { summary } = data;
  return (
    <VStack align="stretch" spacing={4}>
      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 3, md: 4 }}>
        <MerchantStatCard
          label="Jobs Today"
          value={String(summary.today)}
          helper="Scheduled for today"
          icon={FiCalendar}
          color="#3B82F6"
        />
        <MerchantStatCard
          label="Open Jobs"
          value={String(summary.open)}
          helper="Active & upcoming"
          icon={FiClock}
          color="#F59E0B"
        />
        <MerchantStatCard
          label="Problems"
          value={String(summary.disputed)}
          helper="Needs attention"
          icon={FiAlertCircle}
          color="#EF4444"
        />
        <MerchantStatCard
          label="You Earned"
          value={formatRupees(summary.earned)}
          helper="Completed visits"
          icon={FiDollarSign}
          color="#10B981"
        />
      </SimpleGrid>
      <HStack spacing={2} overflowX="auto" className="no-scrollbar" pb={0.5}>
        {VIEWS.map(([key, label]) => {
          const active = view === key;
          return (
            <Button
              key={key}
              size="sm"
              h={{ base: "30px", md: "34px" }}
              px={{ base: 3.5, md: 4 }}
              borderRadius="full"
              flexShrink={0}
              aria-pressed={active}
              fontWeight={active ? "700" : "600"}
              fontSize={{ base: "xs", md: "13px" }}
              {...(active ? merchantPrimaryButtonProps : merchantGhostButtonProps)}
              onClick={() => { setView(key); setPage(1); setData(null); }}
            >
              {label}
            </Button>
          );
        })}
      </HStack>
      {!data.bookings.length ? (
        <MerchantPanel p={6}>
          <Center
            py={6}
            px={4}
            borderRadius="16px"
            bg="var(--merchant-surface-alt)"
            border="1px dashed"
            borderColor="var(--merchant-border)"
          >
            <VStack spacing={1.5}>
              <Center boxSize="36px" borderRadius="full" bg="rgba(59, 130, 246, 0.12)" color="#3B82F6">
                <Icon as={FiCheckCircle} boxSize={4} />
              </Center>
              <Text fontWeight="700" fontSize="sm">No jobs here</Text>
              <Text fontSize="xs" color="var(--color-text-muted)">Bookings in this tab will appear here.</Text>
            </VStack>
          </Center>
        </MerchantPanel>
      ) : data.bookings.map((booking: ServiceBooking) => (
        <MerchantPanel key={booking._id} p={4} data-testid="shop-job">
          <Flex justify="space-between" gap={3}><Text fontWeight="800" noOfLines={2}>{booking.service.name}</Text><BookingStatusBadge status={booking.status} /></Flex>
          <Text fontSize="sm" fontWeight="600">{formatWhen(booking.startAt)}{booking.isUrgent ? " · Urgent" : ""}</Text>
          <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={2}>{booking.bookingNo} · {booking.address.fullName} · {booking.address.text}</Text>
          <Flex mt={3} gap={3} justify="space-between" align="center" wrap="wrap">
            {["booked", "on_the_way"].includes(booking.status) ? (
              <Select aria-label={`Technician for ${booking.bookingNo}`} size="sm" w="190px" borderRadius="lg" value={booking.technician?._id || ""} isDisabled={moving === booking._id} onChange={(event) => assign(booking, event.target.value)}>
                {!technicians.some((item) => item._id === booking.technician?._id) ? <option value={booking.technician?._id || ""}>{booking.technician?.name || "Choose"}</option> : null}
                {technicians.filter((item) => item._id === booking.technician?._id || (item.isActive && item.verificationStatus === "verified" && item.skills.includes(booking.service.category))).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </Select>
            ) : <Text fontSize="sm">{booking.technician?.name}</Text>}
            <HStack><Text fontWeight="800">{booking.total ? formatRupees(booking.total) : "Free"}</Text><Button size="sm" {...merchantGhostButtonProps} aria-label={`Open ${booking.bookingNo}`} onClick={() => setJobId(booking._id)}>Open</Button></HStack>
          </Flex>
        </MerchantPanel>
      ))}
      {data.totalPages > 1 ? (
        <HStack justify="center"><Button size="sm" isDisabled={page <= 1} onClick={() => setPage(page - 1)}>Back</Button><Text fontSize="sm">{page} of {data.totalPages}</Text><Button size="sm" isDisabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button></HStack>
      ) : null}
      <CustomDrawer open={Boolean(jobId)} close={() => setJobId("")} title="Job" width={{ base: "100%", md: "620px" }}>
        {jobId ? <JobPanel key={jobId} id={jobId} isShop onChanged={load} /> : null}
      </CustomDrawer>
    </VStack>
  );
};

export default ServiceJobsTab;

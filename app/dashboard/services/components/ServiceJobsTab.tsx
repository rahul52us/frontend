"use client";

import { Button, Flex, HStack, Select, SimpleGrid, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import JobPanel from "../../../component/services/JobPanel";
import { BookingStatusBadge } from "../../../component/services/ServiceUi";
import { formatRupees, formatWhen, getErrorMessage, ServiceBooking } from "../../../utils/serviceBooking";
import { merchantGhostButtonProps, MerchantPanel, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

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
  if (!data) return <Skeleton h="300px" borderRadius="2xl" />;
  const { summary } = data;
  return (
    <VStack align="stretch" spacing={4}>
      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
        {[["Jobs today", summary.today], ["Open jobs", summary.open], ["Problems", summary.disputed], ["You earned", formatRupees(summary.earned)]].map(([label, value]) => (
          <MerchantPanel key={label} p={4}><Text fontSize="xs" color="var(--color-text-muted)">{label}</Text><Text fontSize="xl" fontWeight="800">{value}</Text></MerchantPanel>
        ))}
      </SimpleGrid>
      <HStack spacing={2} overflowX="auto" className="no-scrollbar">
        {VIEWS.map(([key, label]) => <Button key={key} size="sm" flexShrink={0} aria-pressed={view === key} {...(view === key ? merchantPrimaryButtonProps : merchantGhostButtonProps)} onClick={() => { setView(key); setPage(1); setData(null); }}>{label}</Button>)}
      </HStack>
      {!data.bookings.length ? <MerchantPanel textAlign="center" py={10}><Text fontWeight="700">No jobs here</Text></MerchantPanel> : data.bookings.map((booking: ServiceBooking) => (
        <MerchantPanel key={booking._id} p={4} data-testid="shop-job">
          <Flex justify="space-between" gap={3}><Text fontWeight="800" noOfLines={2}>{booking.service.name}</Text><BookingStatusBadge status={booking.status} /></Flex>
          <Text fontSize="sm" fontWeight="600">{formatWhen(booking.startAt)}{booking.isUrgent ? " · Urgent" : ""}</Text>
          <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={2}>{booking.bookingNo} · {booking.address.fullName} · {booking.address.text}</Text>
          <Flex mt={3} gap={3} justify="space-between" align="center" wrap="wrap">
            {["booked", "on_the_way"].includes(booking.status) ? (
              <Select aria-label={`Technician for ${booking.bookingNo}`} size="sm" w="190px" borderRadius="lg" value={booking.technician?._id || ""} isDisabled={moving === booking._id} onChange={(event) => assign(booking, event.target.value)}>
                {!technicians.some((item) => item._id === booking.technician?._id) ? <option value={booking.technician?._id || ""}>{booking.technician?.name || "Choose"}</option> : null}
                {technicians.filter((item) => item._id === booking.technician?._id || (item.isActive && item.skills.includes(booking.service.category))).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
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

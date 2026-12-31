"use client";

import { Box, Button, Flex, FormControl, FormLabel, HStack, Image, Input, Link, SimpleGrid, Skeleton, Text, Textarea, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { FiTool } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import { BillLines, ProofPhotos } from "../../../component/services/ServiceUi";
import { formatRupees, formatWhen, getErrorMessage, ServiceBooking } from "../../../utils/serviceBooking";
import { MerchantPageHeader, MerchantPageShell, MerchantPanel, merchantPrimaryButtonProps } from "../../components/common/merchantDashboardUI";

const ServiceAdminPage = () => {
  const toast = useToast({ position: "top" });
  const [data, setData] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [config, setConfig] = useState({ commissionPercent: "10", autoAcceptHours: "48" });
  const [dispute, setDispute] = useState<ServiceBooking | null>(null);
  const [refund, setRefund] = useState("0");
  const [note, setNote] = useState("");
  const [due, setDue] = useState<any>(null);
  const [reference, setReference] = useState("");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data: response } = await axios.get("/services/admin/overview");
      setData(response.data);
      setConfig({ commissionPercent: String(response.data.config.commissionPercent), autoAcceptHours: String(response.data.config.autoAcceptHours) });
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (name: string, work: () => Promise<any>) => {
    if (busy) return;
    setBusy(name);
    try {
      const { data: response } = await work();
      // The new numbers come first, so the next payment to a shop never opens with an old amount
      await load();
      toast({ title: response.message, status: "success", duration: 3000 });
      setDispute(null);
      setDue(null);
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
      await load();
    } finally {
      setBusy("");
    }
  };

  if (failed && !data) return <MerchantPageShell><LoadError onRetry={load} /></MerchantPageShell>;
  if (!data) return <MerchantPageShell><Skeleton h="400px" borderRadius="2xl" /></MerchantPageShell>;
  return (
    <MerchantPageShell>
      <MerchantPageHeader icon={FiTool} title="Services" description="Commission, complaints and payments to shops" />
      <VStack align="stretch" spacing={5}>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
          {[["App earned", formatRupees(data.totals.commission)], ["Service sales", formatRupees(data.totals.sales)], ["Jobs done", data.totals.jobs], ["Open jobs", data.totals.open]].map(([label, value]) => <MerchantPanel key={label} p={4}><Text fontSize="xs" color="var(--color-text-muted)">{label}</Text><Text fontSize="xl" fontWeight="800">{value}</Text></MerchantPanel>)}
        </SimpleGrid>

        <MerchantPanel>
          <Text fontWeight="800" mb={3}>Rules</Text>
          <Flex gap={4} direction={{ base: "column", md: "row" }} align={{ md: "flex-end" }}>
            <FormControl><FormLabel fontSize="sm">App commission (%)</FormLabel><Input type="number" min={0} max={50} value={config.commissionPercent} onChange={(event) => setConfig({ ...config, commissionPercent: event.target.value })} /></FormControl>
            <FormControl><FormLabel fontSize="sm">Accept work by itself after (hours)</FormLabel><Input type="number" min={1} max={240} value={config.autoAcceptHours} onChange={(event) => setConfig({ ...config, autoAcceptHours: event.target.value })} /></FormControl>
            <Button {...merchantPrimaryButtonProps} flexShrink={0} isLoading={busy === "config"} isDisabled={config.commissionPercent === ""} onClick={() => run("config", () => axios.put("/services/admin/config", { commissionPercent: Number(config.commissionPercent), autoAcceptHours: Number(config.autoAcceptHours) }))}>Save rules</Button>
          </Flex>
        </MerchantPanel>

        <Box><Text fontWeight="800" mb={2}>Complaints ({data.disputed.length})</Text>
          {!data.disputed.length ? <Text fontSize="sm" color="var(--color-text-muted)">No open complaints.</Text> : data.disputed.map((booking: ServiceBooking) => (
            <MerchantPanel key={booking._id} p={4} mb={3}><Flex justify="space-between" gap={3} align="center"><Box minW={0}><Text fontWeight="800">{booking.service.name} · {booking.shop?.name}</Text><Text fontSize="xs" color="var(--color-text-muted)">{booking.bookingNo} · {formatWhen(booking.startAt)}</Text><Text fontSize="sm" noOfLines={2}>{booking.dispute?.reason}</Text></Box>
              <Button size="sm" flexShrink={0} aria-label={`Decide ${booking.bookingNo}`} {...merchantPrimaryButtonProps} onClick={() => { setDispute(booking); setRefund("0"); setNote(""); }}>Decide</Button></Flex></MerchantPanel>
          ))}</Box>

        {data.failedRefunds.length ? <Box><Text fontWeight="800" mb={2}>Refunds that failed</Text>{data.failedRefunds.map((booking: ServiceBooking) => (
          <MerchantPanel key={booking._id} p={4} mb={3}><Flex justify="space-between" gap={3} align="center"><Box><Text fontWeight="800">{booking.bookingNo} · {formatRupees(booking.refund?.amount || 0)}</Text><Text fontSize="xs" color="red.500">{booking.refund?.error}</Text></Box><Button size="sm" isLoading={busy === booking._id} onClick={() => run(booking._id, () => axios.post(`/services/admin/bookings/${booking._id}/retry-refund`))}>Try again</Button></Flex></MerchantPanel>
        ))}</Box> : null}

        <Box><Text fontWeight="800" mb={2}>Money with shops</Text>
          {!data.dues.length ? <Text fontSize="sm" color="var(--color-text-muted)">Nothing is pending.</Text> : data.dues.map((row: any) => (
            <MerchantPanel key={row._id} p={4} mb={3}><Flex justify="space-between" gap={3} align="center"><Box><Text fontWeight="800">{row.shop?.name || "Shop"}</Text><Text fontSize="xs" color="var(--color-text-muted)">{row.jobs} jobs · {row.shop?.phone || ""}</Text><Text fontSize="sm">{row.payable >= 0 ? "Pay the shop" : "Collect from the shop"} <b>{formatRupees(Math.abs(row.payable))}</b></Text></Box>
              <Button size="sm" flexShrink={0} aria-label={`Mark done for ${row.shop?.name}`} {...merchantPrimaryButtonProps} onClick={() => { setDue(row); setReference(""); }}>Mark done</Button></Flex></MerchantPanel>
          ))}</Box>
      </VStack>

      <CustomDrawer open={Boolean(dispute)} close={() => setDispute(null)} title="Close this complaint" subtitle={dispute?.bookingNo} width={{ base: "100%", md: "560px" }}
        footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={busy === "dispute"} isDisabled={note.trim().length < 3 || refund === "" || Number(refund) < 0 || Number(refund) > (dispute?.paidOnline || 0)} onClick={() => run("dispute", () => axios.post(`/services/admin/bookings/${dispute?._id}/resolve`, { refundAmount: Number(refund), note: note.trim() }))}>{Number(refund) > 0 ? `Send back ${formatRupees(Number(refund))} and close` : "Close without refund"}</Button>}>
        {dispute ? (
          <VStack align="stretch" spacing={4} p={2}>
            <Text fontSize="sm"><b>Customer says:</b> {dispute.dispute?.reason}</Text>
            <HStack flexWrap="wrap">{(dispute.dispute?.photos || []).map((photo) => <Link key={photo} href={photo} isExternal><Image src={photo} alt="Complaint" boxSize="90px" objectFit="cover" borderRadius="xl" /></Link>)}</HStack>
            <ProofPhotos title="Before" photos={dispute.beforePhotos} /><ProofPhotos title="After" photos={dispute.afterPhotos} />
            <BillLines lines={dispute.lines} total={dispute.total} paidOnline={dispute.paidOnline} paidCash={dispute.paidCash} due={dispute.due} />
            <FormControl><FormLabel fontSize="sm">Send back to the customer (₹, up to {dispute.paidOnline})</FormLabel><Input type="number" min={0} max={dispute.paidOnline} value={refund} onChange={(event) => setRefund(event.target.value)} /></FormControl>
            <FormControl isRequired><FormLabel fontSize="sm">Your decision (both sides see this)</FormLabel><Textarea maxLength={400} value={note} onChange={(event) => setNote(event.target.value)} /></FormControl>
          </VStack>
        ) : null}
      </CustomDrawer>
      <CustomDrawer open={Boolean(due)} close={() => setDue(null)} title={due?.payable >= 0 ? "Money sent to the shop?" : "Commission received?"} subtitle={due?.shop?.name} width={{ base: "100%", md: "460px" }}
        footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={busy === "payout"} isDisabled={reference.trim().length < 2} onClick={() => run("payout", () => axios.post("/services/admin/payouts", { company: due._id, bookings: due.bookings, amount: due.payable, reference: reference.trim() }))}>Yes, {formatRupees(Math.abs(due?.payable || 0))} is done</Button>}>
        {due ? <VStack align="stretch" spacing={4} p={2}>
          <Text fontSize="sm">First send the money from your bank or UPI. This page only keeps the record.</Text>
          {due.shop?.bankDetails && due.payable >= 0 ? <Box fontSize="sm" p={3} borderRadius="xl" bg="var(--color-bg)">{Object.entries(due.shop.bankDetails).filter(([, value]) => typeof value === "string" && value).map(([key, value]) => <Text key={key}>{key}: <b>{String(value)}</b></Text>)}</Box> : null}
          <FormControl isRequired><FormLabel fontSize="sm">Payment reference (UTR)</FormLabel><Input value={reference} maxLength={120} onChange={(event) => setReference(event.target.value)} /></FormControl>
        </VStack> : null}
      </CustomDrawer>
    </MerchantPageShell>
  );
};

export default ServiceAdminPage;

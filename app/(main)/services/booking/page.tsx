"use client";

import {
  Avatar, Badge, Box, Button, Flex, Grid, Heading, HStack, Icon, IconButton, Skeleton, Text, useToast, VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiPhone, FiShield } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import AskDrawer from "../../../component/services/AskDrawer";
import ServicePage, { ServicePageLoading } from "../../../component/services/ServicePage";
import { BillLines, BookingStatusBadge, Note, Panel, ProofPhotos, SlotPicker } from "../../../component/services/ServiceUi";
import stores from "../../../store/stores";
import { BookingLine, formatDay, formatRupees, formatTime, formatWhen, getErrorMessage, openPayment, ServiceBooking, STATUS_VIEW } from "../../../utils/serviceBooking";

const REFRESH_MS = 15000;
const OPEN = ["pending_payment", "booked", "on_the_way", "in_progress", "work_done", "disputed"];

const BookingPage = observer(() => {
  const router = useRouter();
  const id = useSearchParams()?.get("id") || "";
  const toast = useToast({ position: "top" });
  const { auth } = stores as any;
  const [booking, setBooking] = useState<ServiceBooking | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState("");
  const [drawer, setDrawer] = useState<"" | "cancel" | "problem" | "guarantee" | "move">("");
  const [newTime, setNewTime] = useState("");
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const { data } = await axios.get(`/services/bookings/${id}`);
      if (mine !== latest.current) return;
      setBooking(data.data);
      setFailed("");
    } catch (error: any) {
      if (mine !== latest.current) return;
      setFailed([400, 404].includes(error?.response?.status) ? "gone" : "network");
    }
  }, [id]);

  useEffect(() => {
    if (!auth.token) {
      router.replace(`/login?redirect=${encodeURIComponent(`/services/booking?id=${id}`)}`);
      return;
    }
    void load();
  }, [auth.token, id, load, router]);

  const status = booking?.status;
  useEffect(() => {
    if (!status || !OPEN.includes(status)) return;
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load, status]);

  /** Runs one action, shows its answer and loads the booking again, also when it failed because it changed. */
  const run = async (name: string, path: string, body: any = {}) => {
    if (busy) return false;
    setBusy(name);
    try {
      const { data } = await axios.post(`/services/bookings/${id}/${path}`, body, { timeout: 60000 });
      toast({ title: data.message || "Done", status: "success", duration: 3000 });
      setDrawer("");
      return data.data || true;
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 6000, isClosable: true });
      return false;
    } finally {
      await load();
      setBusy("");
    }
  };

  const pay = async () => {
    if (!booking || busy) return;
    setBusy("pay");
    try {
      const { data } = await axios.post(`/services/bookings/${id}/pay`, { expectedAmount: booking.due });
      const paid = await openPayment(data.data, auth.user, booking.service.name);
      if (!paid) return;
      const { data: result } = await axios.post(`/services/bookings/${id}/verify-payment`, {
        razorpay_order_id: paid.razorpay_order_id, razorpay_payment_id: paid.razorpay_payment_id, razorpay_signature: paid.razorpay_signature,
      });
      toast({ title: result.message, status: "success", duration: 3000 });
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 7000, isClosable: true });
    } finally {
      await load();
      setBusy("");
    }
  };

  if (failed === "gone") {
    return <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "My bookings", href: "/services/bookings" }, { label: "Booking" }]}><Panel textAlign="center" py={10}><Text fontWeight="800" mb={3}>Booking not found</Text><Button colorScheme="brand" onClick={() => router.push("/services/bookings")}>My bookings</Button></Panel></ServicePage>;
  }
  if (!booking) return <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "My bookings", href: "/services/bookings" }, { label: "Booking" }]}>{failed ? <LoadError onRetry={load} /> : <Skeleton h="420px" borderRadius="2xl" />}</ServicePage>;

  const view = STATUS_VIEW[booking.status];
  const answer = (line: BookingLine, accept: boolean) => run(`${line._id}${accept}`, `lines/${line._id}/answer`, { accept, expectedPrice: line.price * line.quantity });
  const cancelFee = booking.status === "on_the_way" && !(Date.now() > new Date(booking.startAt).getTime() + 30 * 60000) ? Math.min(booking.lateCancelFee, booking.paidOnline) : 0;
  const proposed = booking.lines.filter((line) => line.status === "proposed");

  return (
    <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "My bookings", href: "/services/bookings" }, { label: "Booking" }]}>
      <HStack mb={3}>
        <IconButton aria-label="Back to my bookings" icon={<FiArrowLeft />} variant="ghost" size="sm" onClick={() => router.push("/services/bookings")} />
        <Text fontSize="sm" color="var(--color-text-muted)">{booking.bookingNo}</Text>
      </HStack>
      <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 380px" }} gap={{ base: 4, lg: 6 }} alignItems="start">
      <VStack align="stretch" spacing={4}>
        <Panel>
          <Flex justify="space-between" gap={3} align="flex-start">
            <Heading as="h1" fontSize={{ base: "20px", md: "24px" }}>{booking.service.name}</Heading>
            <BookingStatusBadge status={booking.status} />
          </Flex>
          <Text fontWeight="600" mt={1}>{formatWhen(booking.startAt)}</Text>
          <Text fontSize="sm" color="var(--color-text-muted)">{booking.status === "cancelled" && booking.cancelReason ? booking.cancelReason : view.note}</Text>
          {booking.status === "pending_payment" ? (
            <Box mt={3}>
              <Button w="full" colorScheme="brand" isLoading={busy === "pay"} onClick={pay}>Pay {formatRupees(booking.due)}</Button>
              {booking.payBefore ? <Text fontSize="xs" mt={1} textAlign="center">Pay before {formatTime(booking.payBefore)}</Text> : null}
            </Box>
          ) : null}
          {booking.startOtp ? (
            <Box mt={4} p={4} textAlign="center" borderRadius="xl" bg="var(--color-primary-soft)">
              <Text fontSize="xs" fontWeight="700">Start code</Text>
              <Text fontSize="3xl" fontWeight="900" letterSpacing="0.3em" pl="0.3em" data-testid="start-code">{booking.startOtp}</Text>
              <Text fontSize="xs">Tell this to the technician only at your door</Text>
            </Box>
          ) : null}
          {booking.isLate ? (
            <Box mt={3}>
              <Note status="warning">The technician is late. Ask for someone else, or cancel and get everything back.</Note>
              <Button mt={2} w="full" colorScheme="orange" isLoading={busy === "other"} onClick={() => run("other", "another-technician")}>Send someone else</Button>
            </Box>
          ) : null}
          {booking.refund && booking.refund.amount > 0 ? (
            <Box mt={3}><Note status={booking.refund.status === "done" ? "success" : "info"}>
              {booking.refund.status === "done" ? `Refund of ${formatRupees(booking.refund.amount)} sent. It reaches your bank in 5 to 7 days.` : `Refund of ${formatRupees(booking.refund.amount)} is being processed.`}
            </Note></Box>
          ) : null}
        </Panel>

        {proposed.length ? (
          <Panel title="Your yes is needed" borderColor="orange.300" borderWidth="2px">
            {proposed.map((line) => (
              <Box key={line._id} py={2}>
                <Flex justify="space-between" gap={3}><Text fontWeight="700">{line.title}{line.quantity > 1 ? ` × ${line.quantity}` : ""}</Text><Text fontWeight="800">{formatRupees(line.price * line.quantity)}</Text></Flex>
                {line.note ? <Text fontSize="sm" color="var(--color-text-muted)">{line.note}</Text> : null}
                {line.photo ? <Box as="img" src={line.photo} alt={line.title} maxH="180px" borderRadius="xl" mt={2} /> : null}
                <HStack mt={3}>
                  <Button flex={1} variant="outline" isLoading={busy === `${line._id}false`} isDisabled={Boolean(busy)} onClick={() => answer(line, false)}>No</Button>
                  <Button flex={2} colorScheme="green" isLoading={busy === `${line._id}true`} isDisabled={Boolean(busy)} onClick={() => answer(line, true)}>Yes, add {formatRupees(line.price * line.quantity)}</Button>
                </HStack>
              </Box>
            ))}
          </Panel>
        ) : null}

        {booking.status === "work_done" ? (
          <Panel title="Is the work done well?">
            <Text fontSize="sm" color="var(--color-text-muted)" mb={3}>
              {booking.due > 0 ? `Pay ${formatRupees(booking.due)} online here, or in cash to the technician.` : `The shop gets the money after you accept.${booking.autoAcceptAt ? ` If you do nothing, it is accepted on ${formatWhen(booking.autoAcceptAt)}.` : ""}`}
            </Text>
            <VStack align="stretch">
              {booking.due > 0 ? <Button colorScheme="brand" isLoading={busy === "pay"} onClick={pay}>Pay {formatRupees(booking.due)}</Button>
                : <Button colorScheme="green" isLoading={busy === "accept"} onClick={() => run("accept", "accept")}>Yes, accept the work</Button>}
              <Button variant="outline" colorScheme="red" onClick={() => setDrawer("problem")}>Report a problem</Button>
            </VStack>
          </Panel>
        ) : null}

        {booking.dispute?.reason ? (
          <Panel title="Problem you reported">
            <Text fontSize="sm">{booking.dispute.reason}</Text>
            {booking.dispute.answer ? <Text fontSize="sm" mt={2}><b>Answer:</b> {booking.dispute.answer}</Text> : null}
          </Panel>
        ) : null}

      </VStack>
      <VStack align="stretch" spacing={4}>
        {booking.technician && booking.status !== "pending_payment" && booking.status !== "expired" ? (
          <Panel>
            <Flex align="center" justify="space-between" gap={3}>
              <HStack minW={0}><Avatar size="sm" name={booking.technician.name} src={booking.technician.photo || undefined} />
                <Box minW={0}>
                  <HStack spacing={2} flexWrap="wrap">
                    <Text fontWeight="700" noOfLines={1}>{booking.technician.name}</Text>
                    {(booking.technician as any).isVerified ? (
                      <Badge colorScheme="green" borderRadius="full" px={2} py={0.5} fontSize="10px" display="inline-flex" alignItems="center" gap={1}>
                        <Icon as={FiShield} boxSize={2.5} />
                        Verified Technician
                      </Badge>
                    ) : null}
                  </HStack>
                  <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>{booking.shop?.name}</Text>
                </Box>
              </HStack>
              {booking.technician.phone ? <Button as="a" href={`tel:${booking.technician.phone}`} size="sm" leftIcon={<FiPhone />} variant="outline">Call</Button> : null}
            </Flex>
          </Panel>
        ) : null}

        <Panel title="Bill"><BillLines lines={booking.lines} total={booking.total} paidOnline={booking.paidOnline} paidCash={booking.paidCash} due={booking.due} /></Panel>

        {booking.beforePhotos?.length || booking.afterPhotos?.length ? (
          <Panel title="Proof of work"><VStack align="stretch" spacing={4}><ProofPhotos title="Before" photos={booking.beforePhotos} /><ProofPhotos title="After" photos={booking.afterPhotos} /></VStack></Panel>
        ) : null}

        <Panel title="Address"><Text fontSize="sm">{booking.address.text}</Text>{booking.problem?.text ? <Text fontSize="sm" mt={2} color="var(--color-text-muted)">Problem: {booking.problem.text}</Text> : null}</Panel>

        {booking.canClaimGuarantee ? (
          <Panel><Text fontSize="sm" mb={2}>Same problem again? A free visit is included till <b>{formatDay(booking.guaranteeUntil)}</b>.</Text>
            <Button w="full" variant="outline" colorScheme="brand" onClick={() => { setNewTime(""); setDrawer("guarantee"); }}>Book a free visit</Button></Panel>
        ) : null}

        {booking.status === "booked" ? <Button variant="outline" onClick={() => { setNewTime(""); setDrawer("move"); }}>Change time</Button> : null}
        {["pending_payment", "booked", "on_the_way"].includes(booking.status) ? <Button variant="ghost" colorScheme="red" onClick={() => setDrawer("cancel")}>Cancel booking</Button> : null}
        {["completed", "cancelled", "expired"].includes(booking.status) ? <Button variant="outline" onClick={() => router.push(`/services/book?id=${booking.offering}`)}>Book again</Button> : null}
      </VStack>
      </Grid>

      <AskDrawer
        isOpen={drawer === "cancel"} onClose={() => setDrawer("")} title="Cancel this booking?" label="Why? (optional)" minLength={0} button="Cancel booking" isDanger isSaving={busy === "cancel"}
        note={cancelFee > 0 ? `The technician has already left. ${formatRupees(cancelFee)} is cut and ${formatRupees(booking.paidOnline - cancelFee)} comes back to you.` : booking.paidOnline > 0 ? `You get all ${formatRupees(booking.paidOnline)} back.` : "There is no charge."}
        onSubmit={(reason) => run("cancel", "cancel", { reason, expectedFee: cancelFee })}
      />
      <AskDrawer
        isOpen={drawer === "problem"} onClose={() => setDrawer("")} title="Report a problem" label="What is wrong with the work?" button="Send to the shop" maxPhotos={3} isDanger isSaving={busy === "problem"}
        note="Your payment stays on hold till this is solved." onSubmit={(reason, photos) => run("problem", "problem", { reason, photos })}
      />
      <AskDrawer
        isOpen={drawer === "guarantee"} onClose={() => setDrawer("")} title="Free visit under guarantee" label="What happened again?" button="Book free visit" isReady={Boolean(newTime)} isSaving={busy === "guarantee"}
        onSubmit={async (reason) => {
          const made = await run("guarantee", "guarantee", { reason, startAt: newTime });
          if (made && made._id) router.push(`/services/booking?id=${made._id}`);
        }}
      >
        {drawer === "guarantee" ? <SlotPicker source={`bookings/${id}`} value={newTime} onChange={setNewTime} /> : null}
      </AskDrawer>
      <CustomDrawer
        open={drawer === "move"} close={() => setDrawer("")} title="Change time" width={{ base: "100%", md: "520px" }}
        footer={<Button w="full" colorScheme="brand" isDisabled={!newTime} isLoading={busy === "move"} onClick={() => run("move", "reschedule", { startAt: newTime })}>{newTime ? `Move to ${formatWhen(newTime)}` : "Choose a time"}</Button>}
      >
        {drawer === "move" ? <SlotPicker source={`bookings/${id}`} value={newTime} onChange={setNewTime} /> : null}
      </CustomDrawer>
    </ServicePage>
  );
});

const Page = () => <Suspense fallback={<ServicePageLoading />}><BookingPage /></Suspense>;

export default Page;

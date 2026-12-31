"use client";

import {
  Badge, Box, Button, Flex, FormControl, FormLabel, HStack, IconButton, Input, Select, SimpleGrid, Skeleton, Text, useToast, VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import ServicePage, { ChipRow, ServicePageLoading } from "../../../component/services/ServicePage";
import { BookingStatusBadge, Panel } from "../../../component/services/ServiceUi";
import stores from "../../../store/stores";
import { formatDay, formatRupees, formatWhen, getCategoryName, getErrorMessage, indianDay, SERVICE_CATEGORIES, ServiceBooking } from "../../../utils/serviceBooking";

const CARDS = { base: 1, md: 2, xl: 3 };
const EMPTY_DEVICE = { _id: "", name: "", category: "ac_repair", brand: "", lastServiceAt: "", reminderMonths: 6 };

const BookingsTab = ({ view }: { view: "open" | "past" }) => {
  const router = useRouter();
  const [bookings, setBookings] = useState<ServiceBooking[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (nextPage: number) => {
    setFailed(false);
    try {
      const { data } = await axios.get("/services/bookings", { params: { view, page: nextPage } });
      setBookings((current) => (nextPage === 1 ? data.data.bookings : [...(current || []), ...data.data.bookings]));
      setPage(nextPage);
      setTotalPages(data.data.totalPages);
    } catch {
      setFailed(true);
    }
  }, [view]);
  useEffect(() => {
    setBookings(null);
    void load(1);
  }, [load]);

  if (failed) return <LoadError onRetry={() => load(1)} />;
  if (!bookings) return <Skeleton h="220px" borderRadius="2xl" />;
  if (!bookings.length) {
    return <Panel textAlign="center" py={10}><Text fontWeight="800" mb={3}>{view === "open" ? "No open bookings" : "Nothing here yet"}</Text><Button colorScheme="brand" onClick={() => router.push("/services")}>Book a service</Button></Panel>;
  }
  return (
    <>
      <SimpleGrid columns={CARDS} spacing={{ base: 3, md: 4 }}>
      {bookings.map((booking) => (
        <Panel key={booking._id} as="button" type="button" textAlign="left" onClick={() => router.push(`/services/booking?id=${booking._id}`)}>
          <Flex justify="space-between" gap={3}><Text fontWeight="800" noOfLines={2}>{booking.service.name}</Text><BookingStatusBadge status={booking.status} /></Flex>
          <Text fontSize="sm">{formatWhen(booking.startAt)}</Text>
          <Text fontSize="xs" color="var(--color-text-muted)">{booking.shop?.name} · {booking.bookingNo} · {booking.total ? formatRupees(booking.total) : "Free visit"}</Text>
        </Panel>
      ))}
      </SimpleGrid>
      {page < totalPages ? <Flex justify="center" mt={4}><Button variant="outline" rounded="full" onClick={() => load(page + 1)}>Show more</Button></Flex> : null}
    </>
  );
};

const DevicesTab = () => {
  const router = useRouter();
  const toast = useToast({ position: "top" });
  const [devices, setDevices] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<typeof EMPTY_DEVICE | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setDevices((await axios.get("/services/devices")).data.data);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const change = async (work: () => Promise<any>) => {
    setIsSaving(true);
    try {
      const { data } = await work();
      toast({ title: data.message, status: "success", duration: 2500 });
      setDraft(null);
      await load();
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 4000, isClosable: true });
    } finally {
      setIsSaving(false);
    }
  };
  const save = () => {
    if (!draft) return;
    const { _id, ...body } = draft;
    void change(() => (_id ? axios.put(`/services/devices/${_id}`, body) : axios.post("/services/devices", body)));
  };

  if (failed) return <LoadError onRetry={load} />;
  if (!devices) return <Skeleton h="220px" borderRadius="2xl" />;
  return (
    <VStack align="stretch" spacing={3}>
      <Flex justify="space-between" align="center" gap={3}>
        <Text fontSize="sm" color="var(--color-text-muted)">We remind you before these need service.</Text>
        <Button size="sm" colorScheme="brand" leftIcon={<FiPlus />} flexShrink={0} onClick={() => setDraft({ ...EMPTY_DEVICE })}>Add</Button>
      </Flex>
      {!devices.length ? <Panel textAlign="center" py={8}><Text fontWeight="700">Add your AC, purifier or geyser</Text><Text fontSize="sm" color="var(--color-text-muted)">You will get a reminder on time.</Text></Panel> : null}
      <SimpleGrid columns={CARDS} spacing={{ base: 3, md: 4 }}>
      {devices.map((device) => (
        <Panel key={device._id}>
          <Flex justify="space-between" gap={3}>
            <Box minW={0}>
              <HStack><Text fontWeight="800" noOfLines={1}>{device.name}</Text>{device.isDue ? <Badge colorScheme="orange" textTransform="none">Service due</Badge> : null}</HStack>
              <Text fontSize="xs" color="var(--color-text-muted)">{[getCategoryName(device.category), device.brand].filter(Boolean).join(" · ")}</Text>
              <Text fontSize="sm">{device.nextServiceAt ? `Next service: ${formatDay(device.nextServiceAt)}` : "Reminder is off"}</Text>
              {device.lastServiceAt ? <Text fontSize="xs" color="var(--color-text-muted)">Last service: {formatDay(device.lastServiceAt)}</Text> : null}
            </Box>
            <IconButton aria-label={`Remove ${device.name}`} icon={<FiTrash2 />} size="sm" variant="ghost" colorScheme="red" isDisabled={isSaving} onClick={() => { if (window.confirm(`Remove ${device.name}?`)) void change(() => axios.delete(`/services/devices/${device._id}`)); }} />
          </Flex>
          <HStack mt={3}>
            <Button size="sm" colorScheme="brand" onClick={() => router.push(device.offering ? `/services/book?id=${device.offering}&device=${device._id}` : `/services?category=${device.category}`)}>Book service</Button>
            <Button size="sm" variant="outline" onClick={() => setDraft({ _id: device._id, name: device.name, category: device.category, brand: device.brand || "", lastServiceAt: device.lastServiceAt ? device.lastServiceAt.slice(0, 10) : "", reminderMonths: device.reminderMonths })}>Edit</Button>
          </HStack>
        </Panel>
      ))}
      </SimpleGrid>
      <CustomDrawer open={Boolean(draft)} close={() => setDraft(null)} title={draft?._id ? "Edit" : "Add to my home"} width={{ base: "100%", md: "460px" }}
        footer={<Button w="full" colorScheme="brand" isLoading={isSaving} isDisabled={(draft?.name.trim().length || 0) < 2} onClick={save}>Save</Button>}>
        {draft ? (
          <VStack align="stretch" spacing={4} p={2}>
            <FormControl isRequired><FormLabel fontSize="sm">Name</FormLabel><Input value={draft.name} maxLength={60} placeholder="Bedroom AC" onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></FormControl>
            <FormControl><FormLabel fontSize="sm">Kind of service</FormLabel><Select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{SERVICE_CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}</Select></FormControl>
            <FormControl><FormLabel fontSize="sm">Brand (optional)</FormLabel><Input value={draft.brand} maxLength={60} onChange={(event) => setDraft({ ...draft, brand: event.target.value })} /></FormControl>
            <FormControl><FormLabel fontSize="sm">Last service (optional)</FormLabel><Input type="date" max={indianDay()} value={draft.lastServiceAt} onChange={(event) => setDraft({ ...draft, lastServiceAt: event.target.value })} /></FormControl>
            <FormControl><FormLabel fontSize="sm">Remind me</FormLabel><Select value={draft.reminderMonths} onChange={(event) => setDraft({ ...draft, reminderMonths: Number(event.target.value) })}>{[0, 1, 3, 6, 12, 24].map((months) => <option key={months} value={months}>{months ? `Every ${months} month${months > 1 ? "s" : ""}` : "No reminder"}</option>)}</Select></FormControl>
          </VStack>
        ) : null}
      </CustomDrawer>
    </VStack>
  );
};

const MyBookingsPage = observer(() => {
  const router = useRouter();
  const { auth } = stores as any;
  const [tab, setTab] = useState<"open" | "past" | "home">(useSearchParams()?.get("tab") === "home" ? "home" : "open");
  useEffect(() => {
    if (!auth.token) router.replace("/login?redirect=/services/bookings");
  }, [auth.token, router]);
  if (!auth.token) return null;
  return (
    <ServicePage
      crumbs={[{ label: "Home Services", href: "/services" }, { label: "My bookings" }]} title="My service bookings"
      actions={<Button size="sm" rounded="full" colorScheme="brand" onClick={() => router.push("/services")}>Book new</Button>}
    >
      <ChipRow mb={4} value={tab} onChange={setTab} items={[{ key: "open", label: "Open" }, { key: "past", label: "Past" }, { key: "home", label: "My home" }]} />
      {tab === "home" ? <DevicesTab /> : <BookingsTab view={tab} />}
    </ServicePage>
  );
});

const Page = () => <Suspense fallback={<ServicePageLoading />}><MyBookingsPage /></Suspense>;

export default Page;

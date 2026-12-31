"use client";

import {
  Box, Button, Flex, FormControl, FormLabel, Grid, Heading, Radio, RadioGroup, Select, Skeleton, Stack, Switch, Text, Textarea, useDisclosure, useToast, VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import AddressModal from "../../../component/Cart/component/DeliveryAddressModal/DelivaryAddressModal";
import LoadError from "../../../component/common/LoadError/LoadError";
import ServicePage, { ServicePageLoading } from "../../../component/services/ServicePage";
import { Note, Panel, PhotoPicker, SlotPicker } from "../../../component/services/ServiceUi";
import stores from "../../../store/stores";
import { getAddressPoint } from "../../../utils/mapAddress";
import { Diagnosis, formatMinutes, formatRupees, formatTime, formatWhen, getErrorMessage, newRequestId, openPayment } from "../../../utils/serviceBooking";

const PROBLEM_KEY = "serviceProblem";
const idOf = (address: any) => String(address?._id || address?.id || "");

const BookServicePage = observer(() => {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast({ position: "top" });
  const { auth } = stores as any;
  const id = params?.get("id") || "";
  const [service, setService] = useState<any>(null);
  const [failed, setFailed] = useState("");
  const [startAt, setStartAt] = useState("");
  const [urgentStart, setUrgentStart] = useState<string | null>(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [addressId, setAddressId] = useState("");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [devices, setDevices] = useState<any[]>([]);
  const [device, setDevice] = useState(params?.get("device") || "");
  const [mode, setMode] = useState<"online" | "cash">("online");
  const [isSaving, setIsSaving] = useState(false);
  const requestId = useRef(newRequestId());
  const addressModal = useDisclosure();

  const load = useCallback(async () => {
    setFailed("");
    try {
      const { data } = await axios.get(`/services/offers/${id}`);
      setService(data.data);
    } catch (error: any) {
      setFailed(error?.response?.status === 404 || error?.response?.status === 400 ? "gone" : "network");
    }
  }, [id]);

  useEffect(() => {
    void load();
    try {
      const saved = JSON.parse(sessionStorage.getItem(PROBLEM_KEY) || "null");
      if (saved) {
        setText(saved.text || "");
        setPhotos(saved.photos || []);
        setDiagnosis(saved.diagnosis || null);
      }
    } catch {
      // Nothing was carried over; the customer can write it here
    }
  }, [load]);

  useEffect(() => {
    if (!auth.token) return;
    if (!auth.addresses?.length) void auth.fetchAddresses();
    axios.get("/services/devices").then(({ data }) => setDevices(data.data)).catch(() => {});
  }, [auth, auth.token]);

  const addresses: any[] = auth.addresses || [];
  const address = addresses.find((item) => idOf(item) === addressId) || addresses.find((item) => item.isDefault && getAddressPoint(item)) || addresses.find((item) => getAddressPoint(item));
  const total = service ? service.price + (isUrgent ? service.urgentCharge : 0) : 0;
  const matching = devices.filter((item) => item.category === service?.category);

  // Any change makes it a different booking, so an old try must not be sent again as this one
  useEffect(() => {
    requestId.current = newRequestId();
  }, [startAt, isUrgent, address, mode, text, device]);

  const book = async () => {
    if (!auth.token) {
      router.push(`/login?redirect=${encodeURIComponent(`/services/book?id=${id}`)}`);
      return;
    }
    if (!startAt && !isUrgent) {
      toast({ title: "Choose a time", status: "warning", duration: 3000 });
      return;
    }
    if (!address) {
      addressModal.onOpen();
      return;
    }
    setIsSaving(true);
    let saved: any = null;
    try {
      const { data } = await axios.post("/services/bookings", {
        offering: id, address: idOf(address), paymentMode: mode, expectedTotal: total, requestId: requestId.current,
        ...(isUrgent ? { urgent: true } : { startAt }), problem: { text: text.trim(), photos, diagnosis },
        ...(matching.some((item) => item._id === device) ? { device } : {}),
      }, { timeout: 60000 });
      saved = data.data;
      sessionStorage.removeItem(PROBLEM_KEY);
      if (saved.status === "pending_payment") {
        const { data: payment } = await axios.post(`/services/bookings/${saved._id}/pay`, { expectedAmount: saved.due });
        const paid = await openPayment(payment.data, auth.user, service.name);
        if (paid) await axios.post(`/services/bookings/${saved._id}/verify-payment`, {
          razorpay_order_id: paid.razorpay_order_id, razorpay_payment_id: paid.razorpay_payment_id, razorpay_signature: paid.razorpay_signature,
        });
        toast(paid ? { title: "Booking confirmed", status: "success", duration: 3000 } : { title: "Payment not finished", description: "Your time is held for 15 minutes. You can pay from the booking.", status: "info", duration: 6000, isClosable: true });
      } else {
        toast({ title: "Booking confirmed", status: "success", duration: 3000 });
      }
      router.replace(`/services/booking?id=${saved._id}`);
    } catch (error: any) {
      toast({ title: saved ? "Payment problem" : "Could not book", description: getErrorMessage(error), status: "error", duration: 6000, isClosable: true });
      if (saved) router.replace(`/services/booking?id=${saved._id}`);
      else if (error?.response?.status === 409) {
        requestId.current = newRequestId();
        setStartAt("");
        setIsUrgent(false);
        setRefreshKey((key) => key + 1);
        void load();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const saveAddress = async (work: () => Promise<any>) => {
    try {
      const result = await work();
      await auth.fetchAddresses();
      const newId = result?.data?._id || result?.data?.id;
      if (newId) setAddressId(String(newId));
    } catch (error: any) {
      toast({ title: "Could not save the address", description: getErrorMessage(error), status: "error", duration: 4000 });
      throw error;
    }
  };

  if (failed === "gone") {
    return (
      <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "Book" }]}><Panel textAlign="center" py={10}>
        <Text fontWeight="800" mb={3}>This service is not available any more</Text>
        <Button colorScheme="brand" onClick={() => router.push("/services")}>See other services</Button>
      </Panel></ServicePage>
    );
  }
  if (failed) return <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "Book" }]}><LoadError onRetry={load} /></ServicePage>;
  if (!service) return <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "Book" }]}><Skeleton h="420px" borderRadius="2xl" /></ServicePage>;

  return (
    <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "Book" }]}>
      <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 380px" }} gap={{ base: 4, lg: 6 }} alignItems="start">
      <VStack align="stretch" spacing={4}>
        <Panel>
          <Flex justify="space-between" gap={3}>
            <Heading as="h1" fontSize={{ base: "20px", md: "24px" }}>{service.name}</Heading>
            <Text fontSize="xl" fontWeight="800" flexShrink={0}>{formatRupees(service.price)}</Text>
          </Flex>
          <Text fontSize="sm" color="var(--color-text-muted)">
            {[service.shop.name, formatMinutes(service.durationMinutes), service.guaranteeDays ? `${service.guaranteeDays}-day guarantee` : ""].filter(Boolean).join(" · ")}
          </Text>
          {service.description ? <Text fontSize="sm" mt={2} whiteSpace="pre-line">{service.description}</Text> : null}
          {service.priceType === "visit" ? <Box mt={3}><Note>This is only the visit charge. The technician checks the problem and sends you the price of the work. You pay for it only if you say yes.</Note></Box> : null}
          {service.parts?.length ? (
            <Box mt={3}>
              <Text fontSize="sm" fontWeight="700">Parts the shop keeps ready for you</Text>
              {service.parts.map((part: any) => (
                <Text key={part.title} fontSize="sm" color="var(--color-text-muted)">{part.title}{part.quantity > 1 ? ` × ${part.quantity}` : ""} · {formatRupees(part.price * part.quantity)}</Text>
              ))}
              <Text fontSize="xs" color="var(--color-text-muted)">Charged only if used, after you say yes.</Text>
            </Box>
          ) : null}
        </Panel>

        <Panel title="When should we come?">
          {urgentStart && service.isOpen ? (
            <Flex justify="space-between" align="center" gap={3} mb={4} p={3} borderRadius="xl" bg="var(--color-primary-soft)">
              <Box>
                <Text fontSize="sm" fontWeight="800">Urgent visit, around {formatTime(urgentStart)} today</Text>
                <Text fontSize="xs">{service.urgentCharge > 0 ? `${formatRupees(service.urgentCharge)} extra` : "No extra charge"}</Text>
              </Box>
              <Switch aria-label="Urgent visit" colorScheme="brand" isChecked={isUrgent} onChange={(event) => { setIsUrgent(event.target.checked); setStartAt(""); }} />
            </Flex>
          ) : null}
          <Box display={isUrgent ? "none" : "block"}>
            <SlotPicker source={`offers/${id}`} value={startAt} onChange={setStartAt} onUrgent={setUrgentStart} refreshKey={refreshKey} />
          </Box>
        </Panel>

        <Panel title="Your address">
          {address ? (
            <Flex justify="space-between" align="flex-start" gap={3}>
              <Box minW={0}>
                <Text fontSize="sm" fontWeight="700">{address.name}</Text>
                <Text fontSize="sm" color="var(--color-text-muted)">{[address.addressLine1, address.addressLine2, address.city, address.postalCode].filter(Boolean).join(", ")}</Text>
              </Box>
              <Button size="sm" variant="outline" flexShrink={0} onClick={addressModal.onOpen}>Change</Button>
            </Flex>
          ) : (
            <Button w="full" variant="outline" colorScheme="brand" onClick={() => (auth.token ? addressModal.onOpen() : book())}>{auth.token ? "Choose your address" : "Sign in to add your address"}</Button>
          )}
        </Panel>

        <Panel title="About the problem">
          {diagnosis ? <Text fontSize="sm" mb={2}>Our guess: <b>{diagnosis.problem}</b></Text> : null}
          <Textarea aria-label="About the problem" rows={3} maxLength={500} placeholder="Tell the technician what is wrong (optional)" value={text} onChange={(event) => setText(event.target.value)} />
          <Box mt={3}><PhotoPicker photos={photos} onChange={setPhotos} allowVideo label="Photo or video" /></Box>
          {matching.length ? (
            <FormControl mt={3}>
              <FormLabel fontSize="sm">Which one?</FormLabel>
              <Select value={device} onChange={(event) => setDevice(event.target.value)}>
                <option value="">Not in my list</option>
                {matching.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </Select>
            </FormControl>
          ) : null}
        </Panel>

      </VStack>

        <Panel title="Payment" position={{ lg: "sticky" }} top={{ lg: "136px" }}>
          <RadioGroup value={mode} onChange={(value) => setMode(value as "online" | "cash")}>
            <Stack spacing={3}>
              <Radio value="online" colorScheme="brand" alignItems="flex-start">
                <Text fontSize="sm" fontWeight="700">Pay online now</Text>
                <Text fontSize="xs" color="var(--color-text-muted)">We hold your money and give it to the shop only after you accept the work.</Text>
              </Radio>
              {service.acceptsCash ? (
                <Radio value="cash" colorScheme="brand" alignItems="flex-start">
                  <Text fontSize="sm" fontWeight="700">Pay after the work</Text>
                  <Text fontSize="xs" color="var(--color-text-muted)">Cash to the technician, or online from the booking.</Text>
                </Radio>
              ) : null}
            </Stack>
          </RadioGroup>
          <Box borderTop="1px solid" borderColor="var(--color-border)" mt={4} pt={3}>
            <Flex justify="space-between" fontSize="sm"><Text>{service.name}</Text><Text>{formatRupees(service.price)}</Text></Flex>
            {isUrgent && service.urgentCharge > 0 ? <Flex justify="space-between" fontSize="sm"><Text>Urgent visit</Text><Text>{formatRupees(service.urgentCharge)}</Text></Flex> : null}
            <Flex justify="space-between" fontWeight="800" mt={1}><Text>Total</Text><Text data-testid="book-total">{formatRupees(total)}</Text></Flex>
          </Box>
          <Text fontSize="xs" color="var(--color-text-muted)" mt={2}>
            Free cancellation till the technician leaves.{service.lateCancelFee > 0 ? ` After that ${formatRupees(service.lateCancelFee)} is cut from an online payment.` : ""}
          </Text>
          <Button mt={4} w="full" size="lg" colorScheme="brand" isLoading={isSaving} loadingText="Please wait" isDisabled={!service.isOpen} onClick={book}>
            {!service.isOpen ? "Not taking bookings now" : mode === "online" && total > 0 ? `Pay ${formatRupees(total)} and book` : "Book now"}
          </Button>
          {startAt || isUrgent ? <Text textAlign="center" fontSize="sm" mt={2}>{isUrgent ? `Today, around ${formatTime(urgentStart || "")}` : formatWhen(startAt)}</Text> : null}
        </Panel>
      </Grid>

      <AddressModal
        isOpen={addressModal.isOpen} onClose={addressModal.onClose} addresses={addresses} selectedAddress={idOf(address)} onSelectAddress={setAddressId}
        onAddNewAddress={(value) => saveAddress(() => auth.addAddress(value))} onUpdateAddress={(key, value) => saveAddress(() => auth.updateAddress(key, value))}
      />
    </ServicePage>
  );
});

const Page = () => <Suspense fallback={<ServicePageLoading />}><BookServicePage /></Suspense>;

export default Page;

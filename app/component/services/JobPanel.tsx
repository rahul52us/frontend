"use client";

import { Box, Button, Flex, FormControl, FormLabel, HStack, Image, Input, Link, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiNavigation, FiPhone } from "react-icons/fi";
import { BookingLine, formatRupees, formatWhen, getErrorMessage, readPlace, ServiceBooking, STATUS_VIEW } from "../../utils/serviceBooking";
import LoadError from "../common/LoadError/LoadError";
import AskDrawer from "./AskDrawer";
import { BillLines, BookingStatusBadge, Note, Panel, PhotoPicker, ProofPhotos } from "./ServiceUi";

const REFRESH_MS = 12000;

/** One job, from leaving the shop to taking the money. Used by the technician and by the shop. */
const JobPanel = ({ id, isShop = false, onChanged }: { id: string; isShop?: boolean; onChanged?: () => void }) => {
  const toast = useToast({ position: "top" });
  const [job, setJob] = useState<ServiceBooking | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState("");
  const [otp, setOtp] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [extra, setExtra] = useState({ title: "", price: "", note: "", photo: [] as string[] });
  const [form, setForm] = useState<"" | "extra" | "part" | "cancel">("");
  const [partSearch, setPartSearch] = useState("");
  const [products, setProducts] = useState<any[] | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const { data } = await axios.get(`/services/jobs/${id}`);
      if (mine !== latest.current) return;
      setJob(data.data);
      setFailed("");
    } catch (error: any) {
      if (mine === latest.current) setFailed(error?.response?.status === 404 ? "gone" : "network");
    }
  }, [id]);

  useEffect(() => {
    setJob(null);
    setPhotos([]);
    setOtp("");
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const run = async (name: string, path: string, body: any = {}, withPlace = false) => {
    if (busy) return false;
    setBusy(name);
    try {
      const place = withPlace ? await readPlace() : null;
      const { data } = await axios.post(`/services/jobs/${id}/${path}`, { ...body, ...(place || {}) }, { timeout: 90000 });
      toast({ title: data.message, status: "success", duration: 3000 });
      setForm("");
      onChanged?.();
      return true;
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
      return false;
    } finally {
      await load();
      setBusy("");
    }
  };

  const company = job?.company;
  useEffect(() => {
    if (form !== "part" || !company) return;
    let isLive = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get(`/services/jobs/${id}/products`, { params: { search: partSearch.trim() } });
        if (isLive) setProducts(data.data);
      } catch {
        if (isLive) setProducts([]);
      }
    }, 300);
    return () => {
      isLive = false;
      clearTimeout(timer);
    };
  }, [form, partSearch, company, id]);

  if (failed === "gone") return <Panel textAlign="center"><Text fontWeight="700">This job is not with you any more</Text></Panel>;
  if (!job) return failed ? <LoadError onRetry={load} /> : <Skeleton h="360px" borderRadius="2xl" />;

  const isLive = !["completed", "cancelled"].includes(job.status);
  const lineActions = (line: BookingLine) => {
    if (job.status !== "in_progress") return null;
    if (line.status === "held" && line.kind === "part") {
      return <Button size="xs" mt={2} colorScheme="brand" variant="outline" isLoading={busy === line._id} isDisabled={line.stock !== "taken"} onClick={() => run(line._id, "part", { line: line._id, quantity: line.quantity })}>Use this part</Button>;
    }
    if (line.status === "proposed") return <Button size="xs" mt={2} variant="ghost" colorScheme="red" isLoading={busy === line._id} onClick={() => run(line._id, `lines/${line._id}/withdraw`)}>Take back</Button>;
    return null;
  };

  return (
    <VStack align="stretch" spacing={4}>
      <Panel>
        <Flex justify="space-between" gap={3}><Text fontWeight="800" fontSize="lg">{job.service.name}</Text><BookingStatusBadge status={job.status} /></Flex>
        <Text fontWeight="600">{formatWhen(job.startAt)}{job.isUrgent ? " · Urgent" : ""}</Text>
        <Text fontSize="xs" color="var(--color-text-muted)">{job.bookingNo}{isShop && job.technician ? ` · ${job.technician.name}` : ""}{job.guaranteeOf ? " · Free guarantee visit" : ""}</Text>
        <Box mt={3}>
          <Text fontSize="sm" fontWeight="700">{job.address.fullName}</Text>
          <Text fontSize="sm">{job.address.text}</Text>
          {job.address.landmark ? <Text fontSize="xs" color="var(--color-text-muted)">Near {job.address.landmark}</Text> : null}
        </Box>
        {isLive ? (
          <HStack mt={3}>
            {job.address.phone ? <Button as="a" href={`tel:${job.address.phone}`} size="sm" variant="outline" leftIcon={<FiPhone />}>Call</Button> : null}
            {job.address.lat ? <Button as={Link} isExternal href={`https://www.google.com/maps/dir/?api=1&destination=${job.address.lat},${job.address.lng}`} size="sm" variant="outline" leftIcon={<FiNavigation />}>Way</Button> : null}
          </HStack>
        ) : null}
        {job.status === "cancelled" ? <Box mt={3}><Note status="error">{job.cancelReason || "Cancelled"}</Note></Box> : null}
      </Panel>

      {job.problem?.text || job.problem?.photos?.length || job.problem?.diagnosis ? (
        <Panel title="Problem">
          {job.problem.text ? <Text fontSize="sm">{job.problem.text}</Text> : null}
          {job.problem.diagnosis ? <Text fontSize="sm" color="var(--color-text-muted)">App&apos;s guess: {job.problem.diagnosis.problem}{job.problem.diagnosis.parts?.length ? `. May need: ${job.problem.diagnosis.parts.join(", ")}` : ""}</Text> : null}
          <HStack mt={2} flexWrap="wrap">{(job.problem.photos || []).map((photo) => <Link key={photo} href={photo} isExternal><Image src={photo} alt="Problem" boxSize="84px" objectFit="cover" borderRadius="xl" /></Link>)}</HStack>
        </Panel>
      ) : null}

      {job.status === "disputed" ? <Note status="error"><Box><Text fontWeight="700">Customer reported a problem</Text><Text>{job.dispute?.reason}</Text></Box></Note> : null}

      {job.status === "booked" ? (
        <Button size="lg" colorScheme="brand" isLoading={busy === "leave"} onClick={() => run("leave", "leave")}>On the way</Button>
      ) : null}

      {job.status === "on_the_way" ? (
        <Panel title="Reached? Start the work">
          <FormControl><FormLabel fontSize="sm">Code from the customer</FormLabel>
            <Input inputMode="numeric" autoComplete="off" maxLength={4} value={otp} placeholder="4 digits" onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} /></FormControl>
          <Text fontSize="sm" mt={3} mb={2}>Photo before the work</Text>
          <PhotoPicker photos={photos} onChange={setPhotos} max={4} label="Take photo" />
          <Button mt={4} w="full" colorScheme="green" isLoading={busy === "start"} isDisabled={otp.length !== 4 || !photos.length} onClick={async () => { if (await run("start", "start", { otp, photos }, true)) { setPhotos([]); setOtp(""); } }}>Start work</Button>
        </Panel>
      ) : null}

      <Panel title="Bill">
        <BillLines lines={job.lines} total={job.total} paidOnline={job.paidOnline} paidCash={job.paidCash} due={job.due} actions={lineActions} />
        {job.settlement && !isLive ? (
          <Box mt={3} p={3} borderRadius="xl" bg="var(--color-bg)" fontSize="sm">
            <Flex justify="space-between"><Text>App commission</Text><Text>− {formatRupees(job.settlement.commission)}</Text></Flex>
            <Flex justify="space-between" fontWeight="800"><Text>You earned</Text><Text>{formatRupees(job.settlement.total - job.settlement.commission)}</Text></Flex>
          </Box>
        ) : null}
        {job.status === "in_progress" ? (
          <HStack mt={4}>
            <Button flex={1} size="sm" variant="outline" onClick={() => { setExtra({ title: "", price: "", note: "", photo: [] }); setForm(form === "extra" ? "" : "extra"); }}>Extra work</Button>
            <Button flex={1} size="sm" variant="outline" onClick={() => { setProducts(null); setPartSearch(""); setForm(form === "part" ? "" : "part"); }}>Add a part</Button>
          </HStack>
        ) : null}
        {form === "extra" && job.status === "in_progress" ? (
          <VStack align="stretch" mt={4} spacing={3}>
            <Input aria-label="What work" placeholder="What work? Example: new wire" maxLength={120} value={extra.title} onChange={(event) => setExtra({ ...extra, title: event.target.value })} />
            <Input aria-label="Price of extra work" type="number" min={1} placeholder="Price in ₹" value={extra.price} onChange={(event) => setExtra({ ...extra, price: event.target.value })} />
            <Input aria-label="Why is it needed" placeholder="Why is it needed? (optional)" maxLength={300} value={extra.note} onChange={(event) => setExtra({ ...extra, note: event.target.value })} />
            <PhotoPicker photos={extra.photo} onChange={(photo) => setExtra({ ...extra, photo })} max={1} label="Photo" />
            <Button colorScheme="brand" isLoading={busy === "extra"} isDisabled={extra.title.trim().length < 2 || !(Number(extra.price) >= 1)} onClick={() => run("extra", "extra", { title: extra.title.trim(), price: Number(extra.price), note: extra.note.trim(), photo: extra.photo[0] || "" })}>Ask the customer</Button>
          </VStack>
        ) : null}
        {form === "part" && job.status === "in_progress" ? (
          <VStack align="stretch" mt={4} spacing={2}>
            <Input aria-label="Search a part" placeholder="Search in the shop" value={partSearch} maxLength={80} onChange={(event) => setPartSearch(event.target.value)} />
            {products === null ? <Skeleton h="60px" borderRadius="lg" /> : products.length === 0 ? <Text fontSize="sm" color="var(--color-text-muted)">No part found in stock</Text> : products.map((product) => (
              <Flex key={`${product.product}${product.skuKey}`} justify="space-between" align="center" gap={3} py={1}>
                <Box minW={0}><Text fontSize="sm" fontWeight="600" noOfLines={2}>{product.title}</Text><Text fontSize="xs" color="var(--color-text-muted)">{formatRupees(product.price)} · {product.stock} in stock</Text></Box>
                <Button size="xs" colorScheme="brand" flexShrink={0} aria-label={`Ask for ${product.title}`} isLoading={busy === product.product + product.skuKey} onClick={() => run(product.product + product.skuKey, "part", { product: product.product, skuKey: product.skuKey, quantity: 1 })}>Ask customer</Button>
              </Flex>
            ))}
          </VStack>
        ) : null}
      </Panel>

      {["in_progress", "disputed"].includes(job.status) ? (
        <Panel title={job.status === "disputed" ? "Fixed it? Finish again" : "Work finished?"}>
          <Text fontSize="sm" mb={2}>Photo after the work</Text>
          <PhotoPicker photos={photos} onChange={setPhotos} max={4} label="Take photo" />
          <Button mt={4} w="full" colorScheme="green" isLoading={busy === "finish"} isDisabled={!photos.length} onClick={async () => { if (await run("finish", "finish", { photos }, true)) setPhotos([]); }}>Finish work</Button>
        </Panel>
      ) : null}

      {job.status === "work_done" ? (
        <Panel>
          {job.due > 0 ? (
            <>
              <Text fontSize="sm" mb={3}>Customer has to pay <b>{formatRupees(job.due)}</b>. They can pay online, or give you cash.</Text>
              <Button w="full" colorScheme="brand" isLoading={busy === "cash"} onClick={() => { if (window.confirm(`Did you get ${formatRupees(job.due)} in cash?`)) void run("cash", "cash", { amount: job.due }); }}>I got {formatRupees(job.due)} cash</Button>
            </>
          ) : <Text fontSize="sm">Paid. Waiting for the customer to accept the work.</Text>}
        </Panel>
      ) : null}

      {job.beforePhotos?.length || job.afterPhotos?.length ? <Panel title="Proof of work"><VStack align="stretch" spacing={4}><ProofPhotos title="Before" photos={job.beforePhotos} /><ProofPhotos title="After" photos={job.afterPhotos} /></VStack></Panel> : null}

      {isShop && ["booked", "on_the_way"].includes(job.status) ? <Button variant="ghost" colorScheme="red" onClick={() => setForm("cancel")}>Cancel this job</Button> : null}
      <AskDrawer isOpen={form === "cancel"} onClose={() => setForm("")} title="Cancel this job?" note={job.paidOnline > 0 ? `The customer gets all ${formatRupees(job.paidOnline)} back.` : "The customer will be told."} label="Reason for the customer" button="Cancel job" isDanger isSaving={busy === "cancel"} onSubmit={(reason) => run("cancel", "cancel", { reason })} />
      <Text fontSize="xs" color="var(--color-text-muted)" textAlign="center">{isLive && job.status !== "booked" ? STATUS_VIEW[job.status].label : ""}</Text>
    </VStack>
  );
};

export default JobPanel;

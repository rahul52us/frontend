"use client";

import {
  Alert, AlertIcon, Badge, Box, Button, Center, Flex, HStack, Icon, IconButton, Image, Input, Link, SimpleGrid, Skeleton, Text, useToast, Wrap, WrapItem,
} from "@chakra-ui/react";
import axios from "axios";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { FiCamera, FiX } from "react-icons/fi";
import {
  BookingLine, BookingStatus, formatRupees, formatTime, formatWhen, getErrorMessage, indianDay, ProofPhoto, readPhotos, STATUS_VIEW,
} from "../../utils/serviceBooking";
import LoadError from "../common/LoadError/LoadError";

export const Panel = ({ title, children, ...props }: { title?: ReactNode; children: ReactNode; [key: string]: any }) => (
  <Box bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)" borderRadius="2xl" p={{ base: 4, md: 5 }} {...props}>
    {title ? <Text fontWeight="800" fontSize="md" mb={3} color="var(--color-text)">{title}</Text> : null}
    {children}
  </Box>
);

export const BookingStatusBadge = ({ status }: { status: BookingStatus }) => (
  <Badge colorScheme={STATUS_VIEW[status]?.color || "gray"} borderRadius="full" px={2.5} py={1} textTransform="none" flexShrink={0}>
    {STATUS_VIEW[status]?.label || status}
  </Badge>
);

/** Adds photos from the camera or gallery. With `allowVideo`, a video becomes three pictures. */
export const PhotoPicker = ({ photos, onChange, max = 3, allowVideo = false, label = "Add photo", fullWidth = false }: {
  photos: string[]; onChange: (photos: string[]) => void; max?: number; allowVideo?: boolean; label?: string; fullWidth?: boolean;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast({ position: "top" });
  const [isReading, setIsReading] = useState(false);

  const add = async (files: FileList | null) => {
    const chosen = Array.from(files || []);
    if (input.current) input.current.value = "";
    if (!chosen.length) return;
    setIsReading(true);
    try {
      onChange([...photos, ...(await readPhotos(chosen))].slice(0, max));
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 4000, isClosable: true });
    } finally {
      setIsReading(false);
    }
  };

  return (
    <Wrap spacing={2}>
      {photos.map((photo, index) => (
        <WrapItem key={index} position="relative">
          <Image src={photo} alt={`Photo ${index + 1}`} boxSize="72px" objectFit="cover" borderRadius="xl" />
          <IconButton
            aria-label={`Remove photo ${index + 1}`} icon={<FiX />} size="xs" isRound position="absolute" top="-6px" right="-6px" colorScheme="red"
            onClick={() => onChange(photos.filter((_, row) => row !== index))}
          />
        </WrapItem>
      ))}
      {photos.length < max ? (
        <WrapItem w={fullWidth && photos.length === 0 ? "full" : "auto"}>
          <Button
            h={fullWidth && photos.length === 0 ? "44px" : "72px"}
            w={fullWidth && photos.length === 0 ? "full" : "auto"}
            minW="104px"
            px={3}
            variant="outline"
            borderStyle="dashed"
            borderRadius="12px"
            fontSize="xs"
            fontWeight="700"
            flexDirection={fullWidth && photos.length === 0 ? "row" : "column"}
            gap={fullWidth && photos.length === 0 ? 2 : 1}
            isLoading={isReading}
            onClick={() => input.current?.click()}
          >
            <Icon as={FiCamera} boxSize={fullWidth && photos.length === 0 ? 4 : 5} />
            {label}
          </Button>
          <Input ref={input} type="file" accept={allowVideo ? "image/*,video/*" : "image/*"} multiple={max > 1} display="none" data-testid="photo-input" onChange={(event) => add(event.target.files)} />
        </WrapItem>
      ) : null}
    </Wrap>
  );
};

/** Day buttons and the free times of the chosen day. */
export const SlotPicker = ({ source, value, onChange, onUrgent, refreshKey = 0 }: {
  source: string; value: string; onChange: (startAt: string) => void; onUrgent?: (startAt: string | null) => void; refreshKey?: number;
}) => {
  const [day, setDay] = useState(indianDay());
  const [slots, setSlots] = useState<Array<{ startAt: string; free: number }> | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const report = useRef(onUrgent);
  report.current = onUrgent;

  const load = useCallback(async () => {
    const mine = ++latest.current;
    setSlots(null);
    setFailed(false);
    try {
      const { data } = await axios.get(`/services/${source}/slots`, { params: { day } });
      if (mine !== latest.current) return;
      setSlots(data.data.slots);
      if (day === indianDay()) report.current?.(data.data.urgentStart);
    } catch {
      if (mine === latest.current) setFailed(true);
    }
  }, [source, day]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  return (
    <Box>
      <HStack spacing={2} overflowX="auto" pb={2} className="no-scrollbar">
        {Array.from({ length: 14 }, (_, index) => indianDay(index)).map((item, index) => {
          const date = new Date(`${item}T06:00:00.000Z`);
          return (
            <Button key={item} size="sm" h="52px" minW="68px" flexShrink={0} flexDirection="column" borderRadius="xl" aria-pressed={item === day} colorScheme={item === day ? "brand" : "gray"} variant={item === day ? "solid" : "outline"} onClick={() => { setDay(item); onChange(""); }}>
              <Text fontSize="xs" fontWeight="600">{index === 0 ? "Today" : date.toLocaleDateString("en-IN", { weekday: "short" })}</Text>
              <Text fontSize="xs">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</Text>
            </Button>
          );
        })}
      </HStack>
      {failed ? <LoadError onRetry={load} /> : slots === null ? (
        <SimpleGrid columns={{ base: 3, sm: 4, md: 6 }} spacing={2} mt={2}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} h="38px" borderRadius="lg" />)}</SimpleGrid>
      ) : slots.length === 0 ? (
        <Text fontSize="sm" color="var(--color-text-muted)" py={5} textAlign="center">No free time on this day. Please choose another day.</Text>
      ) : (
        <SimpleGrid columns={{ base: 3, sm: 4, md: 6 }} spacing={2} mt={2}>
          {slots.map((slot) => (
            <Button key={slot.startAt} size="sm" h="38px" borderRadius="lg" aria-pressed={value === slot.startAt} colorScheme={value === slot.startAt ? "brand" : "gray"} variant={value === slot.startAt ? "solid" : "outline"} onClick={() => onChange(slot.startAt)}>
              {formatTime(slot.startAt)}
            </Button>
          ))}
        </SimpleGrid>
      )}
    </Box>
  );
};

const LINE_NOTE: Record<BookingLine["status"], string> = {
  approved: "", proposed: "Waiting for customer", held: "Kept ready, not charged", declined: "Customer said no", removed: "Not used",
};

/** The bill. `actions` adds buttons to a row, for the customer's yes/no or the technician's changes. */
export const BillLines = ({ lines, total, paidOnline, paidCash, due, actions }: {
  lines: BookingLine[]; total: number; paidOnline: number; paidCash: number; due: number; actions?: (line: BookingLine) => ReactNode;
}) => {
  const row = (label: string, value: string, strong = false) => (
    <Flex justify="space-between" fontSize="sm" fontWeight={strong ? "800" : "500"} py={0.5}><Text>{label}</Text><Text>{value}</Text></Flex>
  );
  return (
    <Box>
      {lines.filter((line) => line.status !== "removed").map((line) => (
        <Box key={line._id} py={2.5} borderBottom="1px solid" borderColor="var(--color-border)">
          <Flex justify="space-between" gap={3}>
            <HStack align="flex-start" minW={0} spacing={3}>
              {line.photo ? <Image src={line.photo} alt="" boxSize="42px" borderRadius="lg" objectFit="cover" flexShrink={0} /> : null}
              <Box minW={0}>
                <Text fontSize="sm" fontWeight="600" wordBreak="break-word">{line.title}{line.quantity > 1 ? ` × ${line.quantity}` : ""}</Text>
                {line.note ? <Text fontSize="xs" color="var(--color-text-muted)">{line.note}</Text> : null}
                {LINE_NOTE[line.status] ? <Text fontSize="xs" color={line.status === "proposed" ? "orange.500" : "var(--color-text-muted)"} fontWeight="600">{LINE_NOTE[line.status]}</Text> : null}
              </Box>
            </HStack>
            <Text fontSize="sm" fontWeight="700" flexShrink={0} color={line.status === "approved" ? "var(--color-text)" : "var(--color-text-muted)"} textDecoration={line.status === "declined" ? "line-through" : "none"}>
              {line.price === 0 ? "Free" : formatRupees(line.price * line.quantity)}
            </Text>
          </Flex>
          {actions?.(line)}
        </Box>
      ))}
      <Box pt={3}>
        {row("Total", formatRupees(total), true)}
        {paidOnline > 0 ? row("Paid online", formatRupees(paidOnline)) : null}
        {paidCash > 0 ? row("Paid in cash", formatRupees(paidCash)) : null}
        {due > 0 ? row("To pay", formatRupees(due), true) : null}
      </Box>
    </Box>
  );
};

/** Before and after photos with the server's time and the distance from the customer's address. */
export const ProofPhotos = ({ title, photos }: { title: string; photos: ProofPhoto[] }) =>
  photos?.length ? (
    <Box>
      <Text fontSize="sm" fontWeight="700" mb={2}>{title}</Text>
      <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={3}>
        {photos.map((photo, index) => (
          <Link key={index} href={photo.url} isExternal _hover={{ textDecoration: "none" }}>
            <Image src={photo.url} alt={`${title} ${index + 1}`} w="full" h="110px" objectFit="cover" borderRadius="xl" fallback={<Center h="110px" bg="var(--color-bg)" borderRadius="xl"><Icon as={FiCamera} /></Center>} />
            <Text fontSize="xs" mt={1} color="var(--color-text-muted)">{formatWhen(photo.at)}</Text>
            {photo.metersAway !== undefined ? (
              <Text fontSize="xs" fontWeight="600" color={photo.metersAway <= 300 ? "green.500" : "orange.500"}>
                {photo.metersAway <= 300 ? "At the address" : `${photo.metersAway < 1000 ? `${photo.metersAway} m` : `${(photo.metersAway / 1000).toFixed(1)} km`} from the address`}
              </Text>
            ) : <Text fontSize="xs" color="var(--color-text-muted)">Place not shared</Text>}
          </Link>
        ))}
      </SimpleGrid>
    </Box>
  ) : null;

export const Note = ({ status = "info", children }: { status?: "info" | "warning" | "success" | "error"; children: ReactNode }) => (
  <Alert status={status} borderRadius="xl" fontSize="sm" alignItems="flex-start"><AlertIcon />{children}</Alert>
);

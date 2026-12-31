"use client";

import {
  Badge, Box, Button, Center, Flex, Grid, HStack, Icon, Input, InputGroup, InputLeftElement, SimpleGrid, Skeleton, Text, Textarea, useToast, VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FiBriefcase, FiCalendar, FiCheckCircle, FiMapPin, FiSearch, FiShield, FiZap } from "react-icons/fi";
import LoadError from "../../component/common/LoadError/LoadError";
import ServicePage, { ChipRow, SERVICE_LOOK, ServicePageLoading } from "../../component/services/ServicePage";
import { Note, Panel, PhotoPicker } from "../../component/services/ServiceUi";
import stores from "../../store/stores";
import { getAddressPoint } from "../../utils/mapAddress";
import {
  Diagnosis, formatMinutes, formatRupees, getCategoryName, getErrorMessage, readPlace, SERVICE_CATEGORIES,
} from "../../utils/serviceBooking";

const GRID = { base: 2, md: 3, xl: 4, "2xl": 5 };
const PLACE_KEY = "servicePlace";
const PROBLEM_KEY = "serviceProblem";
type Place = { lat: number; lng: number };

const readSavedPlace = (): Place | null => {
  try {
    const place = JSON.parse(sessionStorage.getItem(PLACE_KEY) || "null");
    return Number.isFinite(place?.lat) && Number.isFinite(place?.lng) ? place : null;
  } catch {
    return null;
  }
};

const ServicesPage = observer(() => {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast({ position: "top" });
  const { auth } = stores as any;
  const [category, setCategory] = useState(params?.get("category") || "");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [gps, setGps] = useState<Place | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [services, setServices] = useState<any[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [failed, setFailed] = useState(false);
  const [isTechnician, setIsTechnician] = useState(false);
  const [problem, setProblem] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [checkNote, setCheckNote] = useState("");
  const latest = useRef(0);

  useEffect(() => setGps(readSavedPlace()), []);
  useEffect(() => {
    if (!auth.token) return;
    if (!auth.addresses?.length) void auth.fetchAddresses();
    axios.get("/services/jobs").then(({ data }) => setIsTechnician(Boolean(data.data.isTechnician))).catch(() => {});
  }, [auth, auth.token]);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const saved = [...(auth.addresses || [])].sort((a: any, b: any) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault))).find((address: any) => getAddressPoint(address));
  const home = saved ? getAddressPoint(saved) : null;
  const place = gps || home;
  const lat = place?.lat;
  const lng = place?.lng;

  const load = useCallback(async (nextPage: number) => {
    if (lat === undefined || lng === undefined) return;
    const mine = ++latest.current;
    setFailed(false);
    if (nextPage === 1) setServices(null);
    try {
      const { data } = await axios.get("/services", { params: { lat, lng, category, search: query, page: nextPage } });
      if (mine !== latest.current) return;
      setServices((current) => (nextPage === 1 ? data.data.services : [...(current || []), ...data.data.services]));
      setPage(nextPage);
      setTotalPages(data.data.totalPages);
    } catch {
      if (mine === latest.current) setFailed(true);
    }
  }, [lat, lng, category, query]);

  useEffect(() => {
    void load(1);
  }, [load]);

  const useGps = async () => {
    setIsLocating(true);
    const found = await readPlace();
    setIsLocating(false);
    if (!found) {
      toast({ title: "Location is off", description: "Please allow location, or save your address first.", status: "warning", duration: 5000, isClosable: true });
      return;
    }
    sessionStorage.setItem(PLACE_KEY, JSON.stringify(found));
    setGps(found);
  };

  const check = async () => {
    if (!auth.token) {
      router.push("/login?redirect=/services");
      return;
    }
    if (!problem.trim() && !photos.length) {
      toast({ title: "Write what is wrong, or add a photo", status: "warning", duration: 3000 });
      return;
    }
    setIsChecking(true);
    try {
      const { data } = await axios.post("/services/diagnose", { text: problem.trim(), photos, category }, { timeout: 45000 });
      setDiagnosis(data.data);
      setCheckNote(data.message);
      if (data.data) setCategory(data.data.category);
    } catch (error) {
      toast({ title: "Could not check this", description: getErrorMessage(error), status: "error", duration: 4000, isClosable: true });
    } finally {
      setIsChecking(false);
    }
  };

  const open = (id: string) => {
    // Carried to the booking page, so the customer does not write it again
    try {
      sessionStorage.setItem(PROBLEM_KEY, JSON.stringify({ text: problem.trim(), photos, diagnosis }));
    } catch {
      sessionStorage.setItem(PROBLEM_KEY, JSON.stringify({ text: problem.trim(), photos: [], diagnosis }));
    }
    router.push(`/services/book?id=${id}`);
  };

  return (
    <ServicePage
      crumbs={[{ label: "Home Services" }]} title="Home Services" subtitle="Trusted technicians from shops near you"
      actions={<>
        {isTechnician ? <Button size="sm" rounded="full" colorScheme="brand" leftIcon={<FiBriefcase />} onClick={() => router.push("/services/jobs")}>My jobs</Button> : null}
        {auth.token ? <Button size="sm" rounded="full" variant="outline" bg="var(--color-surface)" leftIcon={<FiCalendar />} onClick={() => router.push("/services/bookings")}>My bookings</Button> : null}
      </>}
    >
      <ChipRow mb={{ base: 3, md: 5 }} value={category} onChange={setCategory} items={[{ key: "", name: "All" }, ...SERVICE_CATEGORIES].map((item) => ({ key: item.key, label: item.name, icon: SERVICE_LOOK[item.key].icon }))} />

      <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "300px minmax(0, 1fr)" }} gap={{ base: 4, lg: 6 }} alignItems="start">
        <VStack align="stretch" spacing={4} position={{ lg: "sticky" }} top={{ lg: "136px" }}>
          <Panel title="What is wrong?" p={4}>
            <Textarea aria-label="What is wrong" fontSize="sm" value={problem} maxLength={500} rows={2} placeholder="Example: fan is very slow" onChange={(event) => setProblem(event.target.value)} />
            <Box mt={3}><PhotoPicker photos={photos} onChange={setPhotos} allowVideo label="Photo or video" /></Box>
            <Button mt={3} w="full" colorScheme="brand" borderRadius="xl" isLoading={isChecking} loadingText="Checking" onClick={check}>Check the problem</Button>
            {diagnosis ? (
              <Box mt={4} p={3} borderRadius="xl" bg="var(--color-bg)" border="1px solid" borderColor="var(--color-border)" data-testid="diagnosis">
                <Text fontSize="xs" color="var(--color-text-muted)" fontWeight="700">Probable problem · {getCategoryName(diagnosis.category)}</Text>
                <Text fontWeight="800" fontSize="sm">{diagnosis.problem}</Text>
                <Text fontSize="sm" mt={1}>Usual cost: <b>{formatRupees(diagnosis.estimateMin)} to {formatRupees(diagnosis.estimateMax)}</b></Text>
                {diagnosis.parts.length ? <Text fontSize="sm">May need: {diagnosis.parts.join(", ")}</Text> : null}
                {diagnosis.safetyTip ? <Box mt={2}><Note status={diagnosis.urgency === "high" ? "error" : "warning"}>{diagnosis.safetyTip}</Note></Box> : null}
              </Box>
            ) : null}
            {checkNote ? <Text fontSize="xs" mt={2} color="var(--color-text-muted)">{checkNote}</Text> : null}
          </Panel>
          <Panel p={4} display={{ base: "none", lg: "block" }}>
            <VStack align="stretch" spacing={3}>
              {[[FiShield, "Money safe till work is done"], [FiCheckCircle, "No extra charge without your yes"], [FiZap, "Urgent visit in 2 hours"]].map(([icon, text]: any) => (
                <HStack key={text} spacing={3}><Icon as={icon} color="var(--color-primary)" /><Text fontSize="sm" fontWeight="600">{text}</Text></HStack>
              ))}
            </VStack>
          </Panel>
        </VStack>

        <Box minW={0}>
          <Flex gap={2} mb={4} align="center">
            <InputGroup size="md" flex={1}>
              <InputLeftElement pointerEvents="none"><Icon as={FiSearch} color="var(--color-text-muted)" boxSize={3.5} /></InputLeftElement>
              <Input aria-label="Search services" placeholder="Search a service" value={search} maxLength={80} fontSize="sm" rounded="full" bg="var(--color-surface)" borderColor="var(--color-border)" onChange={(event) => setSearch(event.target.value)} />
            </InputGroup>
            {place ? (
              <Button flexShrink={0} size="sm" h="40px" rounded="full" variant="outline" bg="var(--color-surface)" leftIcon={<FiMapPin />} isLoading={isLocating} onClick={useGps}>
                {gps ? "Near me" : `Near ${saved?.name || "home"}`}
              </Button>
            ) : null}
          </Flex>

          {!place ? (
            <Panel textAlign="center" py={10}>
              <Icon as={FiMapPin} boxSize={8} color="var(--color-primary)" mb={2} />
              <Text fontWeight="800">Where do you need help?</Text>
              <Text fontSize="sm" color="var(--color-text-muted)" mb={4}>We show shops that can come to your place.</Text>
              <HStack justify="center" flexWrap="wrap">
                <Button colorScheme="brand" borderRadius="xl" isLoading={isLocating} onClick={useGps}>Use my location</Button>
                <Button variant="outline" borderRadius="xl" onClick={() => router.push(auth.token ? "/account?tab=addresses" : "/login?redirect=/services")}>{auth.token ? "Add my address" : "Sign in"}</Button>
              </HStack>
            </Panel>
          ) : failed ? <LoadError onRetry={() => load(1)} /> : services === null ? (
            <SimpleGrid columns={GRID} spacing={{ base: 3, md: 4 }}>{Array.from({ length: 8 }, (_, item) => <Skeleton key={item} h="232px" borderRadius="2xl" />)}</SimpleGrid>
          ) : services.length === 0 ? (
            <Panel textAlign="center" py={10}>
              <Text fontWeight="800">No service found near you</Text>
              <Text fontSize="sm" color="var(--color-text-muted)">Try another kind of work or a different word.</Text>
            </Panel>
          ) : (
            <>
              <SimpleGrid columns={GRID} spacing={{ base: 3, md: 4 }}>
                {services.map((service) => (
                  <Flex
                    key={service._id} direction="column" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)" borderRadius="2xl" overflow="hidden" cursor="pointer"
                    transition="all 0.2s ease" _hover={{ transform: "translateY(-2px)", boxShadow: "md", borderColor: "var(--color-primary-border)" }} onClick={() => open(service._id)}
                  >
                    <Center h={{ base: "84px", md: "104px" }} position="relative" sx={{ background: SERVICE_LOOK[service.category]?.tint }}>
                      <Icon as={SERVICE_LOOK[service.category]?.icon} boxSize={7} color={SERVICE_LOOK[service.category]?.color} />
                      {service.guaranteeDays ? <Badge position="absolute" top={2} left={2} rounded="full" px={2} textTransform="none" fontSize="10px" bg="var(--color-surface)" color="var(--color-text-primary)">{service.guaranteeDays}-day guarantee</Badge> : null}
                    </Center>
                    <Flex direction="column" flex={1} p={3} gap={1}>
                      <Text fontWeight="800" fontSize="md">{formatRupees(service.price)}{service.priceType === "visit" ? <Text as="span" fontSize="xs" fontWeight="600" color="var(--color-text-muted)"> visit</Text> : null}</Text>
                      <Text fontSize="sm" fontWeight="600" noOfLines={2}>{service.name}</Text>
                      <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>{service.shop.name}</Text>
                      <Text fontSize="xs" color="var(--color-text-muted)">{formatMinutes(service.durationMinutes)} · {service.shop.meters < 1000 ? "under 1 km" : `${(service.shop.meters / 1000).toFixed(1)} km`}</Text>
                      <Button mt="auto" size="sm" w="full" borderRadius="xl" color="white" bgGradient="linear(to-r, brand.500, brand.400)" _hover={{ opacity: 0.92 }} aria-label={`Book ${service.name}`} onClick={(event) => { event.stopPropagation(); open(service._id); }}>Book</Button>
                    </Flex>
                  </Flex>
                ))}
              </SimpleGrid>
              {page < totalPages ? <Flex justify="center" mt={5}><Button variant="outline" rounded="full" onClick={() => load(page + 1)}>Show more</Button></Flex> : null}
            </>
          )}
        </Box>
      </Grid>
    </ServicePage>
  );
});

const Page = () => (
  <Suspense fallback={<ServicePageLoading />}>
    <ServicesPage />
  </Suspense>
);

export default Page;

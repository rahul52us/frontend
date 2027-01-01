"use client";

import {
  Badge, Box, Button, Center, Flex, HStack, Icon, Input, InputGroup, InputLeftElement, SimpleGrid, Skeleton, Text, Textarea, useToast, VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FiBriefcase, FiCalendar, FiCheckCircle, FiChevronDown, FiChevronUp, FiMapPin, FiSearch, FiShield, FiZap } from "react-icons/fi";
import LoadError from "../../component/common/LoadError/LoadError";
import { SERVICE_LOOK, ServicePageLoading } from "../../component/services/ServicePage";
import { Note, Panel, PhotoPicker } from "../../component/services/ServiceUi";
import stores from "../../store/stores";
import { getAddressPoint } from "../../utils/mapAddress";
import {
  Diagnosis, formatMinutes, formatRupees, getCategoryName, getErrorMessage, readPlace, SERVICE_CATEGORIES,
} from "../../utils/serviceBooking";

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
  const [kycInvites, setKycInvites] = useState<any[]>([]);
  const [problem, setProblem] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [showAiChecker, setShowAiChecker] = useState(false);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [checkNote, setCheckNote] = useState("");
  const latest = useRef(0);

  useEffect(() => setGps(readSavedPlace()), []);
  useEffect(() => {
    if (!auth.token) return;
    if (!auth.addresses?.length) void auth.fetchAddresses();
    axios.get("/services/jobs").then(({ data }) => setIsTechnician(Boolean(data.data.isTechnician))).catch(() => {});
    axios.get("/services/my-kyc").then(({ data }) => setKycInvites(Array.isArray(data?.data) ? data.data : [])).catch(() => {});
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
    <Box py={{ base: 3, md: 5 }} px={{ base: 3, sm: 4, md: 6 }} pb={{ base: "110px", md: 8 }} maxW="1200px" mx="auto" w="full">
      {/* Compact Single-Line Header Row */}
      <Flex justify="space-between" align="center" gap={2} mb={3}>
        <Text fontSize={{ base: "md", md: "2xl" }} fontWeight="800" lineHeight="1.2" whiteSpace="nowrap">
          Home Services
        </Text>
        <HStack spacing={1.5} flexShrink={0}>
          {place ? (
            <Button size="xs" h="30px" px={2.5} rounded="full" variant="outline" bg="var(--color-surface)" leftIcon={<FiMapPin />} isLoading={isLocating} onClick={useGps}>
              {gps ? "Near me" : "Location"}
            </Button>
          ) : null}
          {isTechnician ? (
            <Button size="xs" h="30px" px={2.5} rounded="full" colorScheme="brand" leftIcon={<FiBriefcase />} onClick={() => router.push("/services/jobs")}>
              Jobs
            </Button>
          ) : null}
          {auth.token ? (
            <Button size="xs" h="30px" px={2.5} rounded="full" variant="outline" bg="var(--color-surface)" leftIcon={<FiCalendar />} onClick={() => router.push("/services/bookings")}>
              Bookings
            </Button>
          ) : null}
        </HStack>
      </Flex>

      {kycInvites.some((k) => k.verificationStatus === "unverified" || k.verificationStatus === "rejected") ? (
        <Flex
          mb={3}
          px={3.5}
          py={2}
          borderRadius="14px"
          bg="rgba(249, 115, 22, 0.1)"
          border="1px solid"
          borderColor="rgba(249, 115, 22, 0.35)"
          align="center"
          justify="space-between"
          gap={2}
        >
          <HStack spacing={2} minW={0}>
            <Center boxSize="26px" borderRadius="full" bg="orange.500" color="white" flexShrink={0}>
              <Icon as={FiShield} boxSize={3} />
            </Center>
            <Text fontSize="xs" fontWeight="700" noOfLines={1}>
              Complete Technician KYC to get jobs
            </Text>
          </HStack>
          <Button size="xs" colorScheme="orange" borderRadius="full" px={3} h="28px" flexShrink={0} onClick={() => router.push("/services/kyc")}>
            Verify →
          </Button>
        </Flex>
      ) : null}

      {/* Clean Search Bar */}
      <InputGroup size="md" mb={3.5}>
        <InputLeftElement pointerEvents="none" h="42px">
          <Icon as={FiSearch} color="var(--color-text-muted)" boxSize={4} />
        </InputLeftElement>
        <Input
          aria-label="Search services"
          placeholder="Search electrician, plumber, AC repair..."
          value={search}
          maxLength={80}
          fontSize="sm"
          h="42px"
          rounded="full"
          bg="var(--color-surface)"
          borderColor="var(--color-border)"
          onChange={(event) => setSearch(event.target.value)}
        />
      </InputGroup>

      {/* Sleek Single-Row Circular Category Tiles */}
      <HStack spacing={3.5} overflowX="auto" className="no-scrollbar" pb={2} mb={3.5}>
        {[{ key: "", name: "All" }, ...SERVICE_CATEGORIES].map((item) => {
          const isActive = item.key === category;
          const look = SERVICE_LOOK[item.key] || SERVICE_LOOK[""];
          return (
            <VStack
              key={item.key}
              as="button"
              type="button"
              spacing={1.5}
              flexShrink={0}
              minW="60px"
              onClick={() => setCategory(item.key)}
            >
              <Center
                boxSize="48px"
                borderRadius="full"
                sx={{ background: look.tint }}
                border="2px solid"
                borderColor={isActive ? "brand.500" : "transparent"}
                boxShadow={isActive ? "0 4px 12px rgba(124, 58, 237, 0.2)" : "none"}
                transition="all 0.15s ease"
              >
                <Icon as={look.icon} boxSize={5} color={look.color} />
              </Center>
              <Text fontSize="11px" fontWeight={isActive ? "800" : "600"} color={isActive ? "brand.600" : "var(--color-text-muted)"} whiteSpace="nowrap">
                {item.name}
              </Text>
            </VStack>
          );
        })}
      </HStack>

      {/* Services List Right Up Front */}
      <Box minW={0} mb={6}>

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
            <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>{Array.from({ length: 6 }, (_, item) => <Skeleton key={item} h="96px" borderRadius="18px" />)}</SimpleGrid>
          ) : services.length === 0 ? (
            <Panel textAlign="center" py={5} px={4}>
              <Center boxSize="42px" borderRadius="full" bg="rgba(124, 58, 237, 0.1)" color="brand.500" mx="auto" mb={2}>
                <Icon as={FiMapPin} boxSize={4} />
              </Center>
              <Text fontWeight="800" fontSize="sm">No service found near you</Text>
              <Text fontSize="xs" color="var(--color-text-muted)" mt={0.5} maxW="280px" mx="auto">
                {(category || query)
                  ? "No matching services in this area right now. Try clearing your filter."
                  : "No open shops with verified technicians are available near this location yet."}
              </Text>
              <HStack justify="center" spacing={2} mt={3} flexWrap="wrap">
                {(category || query) ? (
                  <Button size="xs" h="32px" px={3.5} rounded="full" colorScheme="brand" onClick={() => { setCategory(""); setSearch(""); setQuery(""); }}>
                    Show all services
                  </Button>
                ) : null}
                <Button size="xs" h="32px" px={3.5} rounded="full" variant="outline" leftIcon={<FiMapPin />} isLoading={isLocating} onClick={useGps}>
                  Update Location
                </Button>
              </HStack>
            </Panel>
          ) : (
            <>
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
                {services.map((service) => (
                  <Flex
                    key={service._id}
                    align="center"
                    gap={3}
                    p={3}
                    bg="var(--color-surface)"
                    border="1px solid"
                    borderColor="var(--color-border)"
                    borderRadius="18px"
                    cursor="pointer"
                    transition="all 0.18s ease"
                    _hover={{ borderColor: "brand.400", boxShadow: "sm" }}
                    onClick={() => open(service._id)}
                  >
                    <Center boxSize="68px" borderRadius="14px" flexShrink={0} position="relative" sx={{ background: SERVICE_LOOK[service.category]?.tint }}>
                      <Icon as={SERVICE_LOOK[service.category]?.icon} boxSize={6} color={SERVICE_LOOK[service.category]?.color} />
                      {service.guaranteeDays ? (
                        <Badge position="absolute" bottom="-6px" rounded="full" px={1.5} py={0.5} textTransform="none" fontSize="9px" fontWeight="800" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)" color="var(--color-text-primary)">
                          {service.guaranteeDays}d
                        </Badge>
                      ) : null}
                    </Center>

                    <Box flex={1} minW={0}>
                      <Text fontSize="sm" fontWeight="800" noOfLines={1}>{service.name}</Text>
                      <HStack spacing={1} color="var(--color-text-muted)" mt={0.5}>
                        <Icon as={FiCheckCircle} color="green.500" boxSize={3} flexShrink={0} />
                        <Text fontSize="xs" fontWeight="600" noOfLines={1}>{service.shop.name}</Text>
                      </HStack>
                      <HStack spacing={2} mt={1.5} align="center">
                        <Text fontSize="sm" fontWeight="800" color="brand.600">
                          {formatRupees(service.price)}{service.priceType === "visit" ? <Text as="span" fontSize="10px" fontWeight="600" color="var(--color-text-muted)"> /visit</Text> : null}
                        </Text>
                        <Text fontSize="11px" color="var(--color-text-muted)">
                          · {formatMinutes(service.durationMinutes)} · {service.shop.meters < 1000 ? "<1 km" : `${(service.shop.meters / 1000).toFixed(1)} km`}
                        </Text>
                      </HStack>
                    </Box>

                    <Button
                      size="sm"
                      h="36px"
                      px={4}
                      borderRadius="full"
                      color="white"
                      fontWeight="700"
                      flexShrink={0}
                      bgGradient="linear(135deg, #5b21b6 0%, #7c3aed 100%)"
                      _hover={{ opacity: 0.92 }}
                      aria-label={`Book ${service.name}`}
                      onClick={(event) => { event.stopPropagation(); open(service._id); }}
                    >
                      Book
                    </Button>
                  </Flex>
                ))}
              </SimpleGrid>
              {page < totalPages ? <Flex justify="center" mt={5}><Button variant="outline" rounded="full" onClick={() => load(page + 1)}>Show more</Button></Flex> : null}
            </>
          )}
      </Box>

      {/* AI Problem Check cleanly at the bottom */}
      <Box
        borderRadius="18px"
        bg="var(--color-surface)"
        border="1px solid"
        borderColor={showAiChecker || diagnosis ? "brand.300" : "var(--color-border)"}
        overflow="hidden"
      >
        <Flex
          as="button"
          type="button"
          w="full"
          px={3.5}
          py={3}
          align="center"
          justify="space-between"
          gap={2.5}
          bg="rgba(124, 58, 237, 0.05)"
          onClick={() => setShowAiChecker((v) => !v)}
        >
          <HStack spacing={2.5} minW={0}>
            <Center boxSize="30px" borderRadius="10px" bgGradient="linear(135deg, #6d28d9, #7c3aed)" color="white" flexShrink={0}>
              <Icon as={FiZap} boxSize={3.5} />
            </Center>
            <Box textAlign="left" minW={0}>
              <Text fontWeight="800" fontSize="xs" noOfLines={1}>Not sure what’s wrong? Ask AI</Text>
              <Text fontSize="11px" color="var(--color-text-muted)" noOfLines={1}>
                Get instant issue &amp; cost estimate
              </Text>
            </Box>
          </HStack>
          <Center boxSize="26px" borderRadius="full" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)" flexShrink={0}>
            <Icon as={showAiChecker ? FiChevronUp : FiChevronDown} boxSize={3.5} />
          </Center>
        </Flex>

        {showAiChecker || diagnosis ? (
          <Box p={3.5} borderTop="1px solid" borderColor="var(--color-border)">
            <HStack spacing={1.5} mb={2.5} overflowX="auto" className="no-scrollbar">
              {["AC not cooling", "Fan slow", "Tap leaking"].map((sample) => {
                const activeSample = problem.trim().toLowerCase() === sample.toLowerCase();
                return (
                  <Button
                    key={sample}
                    size="xs"
                    h="26px"
                    px={3}
                    rounded="full"
                    variant={activeSample ? "solid" : "outline"}
                    colorScheme={activeSample ? "brand" : "gray"}
                    bg={activeSample ? undefined : "var(--color-bg)"}
                    fontSize="11px"
                    fontWeight="600"
                    flexShrink={0}
                    onClick={() => setProblem(sample)}
                  >
                    {sample}
                  </Button>
                );
              })}
            </HStack>
            <Textarea aria-label="What is wrong" fontSize="sm" borderRadius="12px" bg="var(--color-bg)" value={problem} maxLength={500} rows={2} placeholder="Describe what is wrong..." onChange={(event) => setProblem(event.target.value)} />
            <VStack mt={2.5} spacing={2.5} align="stretch">
              <PhotoPicker photos={photos} onChange={setPhotos} allowVideo fullWidth label="Add Photo / Video" />
              <Button h="44px" w="full" colorScheme="brand" borderRadius="12px" fontSize="sm" fontWeight="700" isLoading={isChecking} loadingText="Checking" onClick={check}>
                Check Issue
              </Button>
            </VStack>
            {diagnosis ? (
              <Box mt={3} p={3} borderRadius="xl" bg="var(--color-bg)" border="1px solid" borderColor="var(--color-border)" data-testid="diagnosis">
                <Text fontSize="xs" color="var(--color-text-muted)" fontWeight="700">Probable problem · {getCategoryName(diagnosis.category)}</Text>
                <Text fontWeight="800" fontSize="sm">{diagnosis.problem}</Text>
                <Text fontSize="sm" mt={1}>Usual cost: <b>{formatRupees(diagnosis.estimateMin)} to {formatRupees(diagnosis.estimateMax)}</b></Text>
                {diagnosis.parts.length ? <Text fontSize="sm">May need: {diagnosis.parts.join(", ")}</Text> : null}
                {diagnosis.safetyTip ? <Box mt={2}><Note status={diagnosis.urgency === "high" ? "error" : "warning"}>{diagnosis.safetyTip}</Note></Box> : null}
              </Box>
            ) : null}
            {checkNote ? <Text fontSize="xs" mt={2} color="var(--color-text-muted)">{checkNote}</Text> : null}
          </Box>
        ) : null}
      </Box>
    </Box>
  );
});

const Page = () => (
  <Suspense fallback={<ServicePageLoading />}>
    <ServicesPage />
  </Suspense>
);

export default Page;

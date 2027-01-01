"use client";

import {
  Box, Button, Flex, Heading, HStack, IconButton, SimpleGrid, Skeleton, Text,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FiArrowLeft } from "react-icons/fi";
import LoadError from "../../../component/common/LoadError/LoadError";
import JobPanel from "../../../component/services/JobPanel";
import ServicePage, { ChipRow, ServicePageLoading } from "../../../component/services/ServicePage";
import { BookingStatusBadge, Panel } from "../../../component/services/ServiceUi";
import stores from "../../../store/stores";
import { formatWhen, ServiceBooking } from "../../../utils/serviceBooking";

const JobsPage = observer(() => {
  const router = useRouter();
  const id = useSearchParams()?.get("id") || "";
  const { auth } = stores as any;
  const [view, setView] = useState<"open" | "past">("open");
  const [data, setData] = useState<{ isTechnician: boolean; jobs: ServiceBooking[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    setFailed(false);
    try {
      const response = await axios.get("/services/jobs", { params: { view } });
      if (mine === latest.current) setData(response.data.data);
    } catch {
      if (mine === latest.current) setFailed(true);
    }
  }, [view]);

  useEffect(() => {
    if (!auth.token) {
      router.replace(`/login?redirect=${encodeURIComponent(id ? `/services/jobs?id=${id}` : "/services/jobs")}`);
      return;
    }
    if (id) return;
    setData(null);
    void load();
  }, [auth.token, id, load, router]);

  if (id) {
    return (
      <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "My jobs", href: "/services/jobs" }, { label: "Job" }]}>
        <Box maxW="860px">
          <HStack mb={3}><IconButton aria-label="Back to my jobs" icon={<FiArrowLeft />} size="sm" variant="ghost" onClick={() => router.push("/services/jobs")} /><Heading as="h1" fontSize={{ base: "xl", md: "2xl" }}>Job</Heading></HStack>
          {auth.token ? <JobPanel key={id} id={id} /> : null}
        </Box>
      </ServicePage>
    );
  }
  return (
    <ServicePage crumbs={[{ label: "Home Services", href: "/services" }, { label: "My jobs" }]} title="My jobs">
      <ChipRow mb={4} value={view} onChange={setView} items={[{ key: "open", label: "To do" }, { key: "past", label: "Done" }]} />
      {failed ? <LoadError onRetry={load} /> : !data ? <Skeleton h="240px" borderRadius="2xl" /> : !data.isTechnician ? (
        <Panel textAlign="center" py={8}>
          <Text fontWeight="800">No verified technician profile active</Text>
          <Text fontSize="sm" color="var(--color-text-muted)" mt={1} mb={3}>
            If a shop added you, complete your KYC and wait for Admin approval to start receiving jobs.
          </Text>
          <Button size="sm" colorScheme="brand" borderRadius="full" onClick={() => router.push("/services/kyc")}>
            Check Technician KYC
          </Button>
        </Panel>
      ) : !data.jobs.length ? <Panel textAlign="center" py={8}><Text fontWeight="700">No jobs here</Text></Panel> : (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={{ base: 3, md: 4 }}>
          {data.jobs.map((job) => (
            <Panel key={job._id} as="button" type="button" textAlign="left" onClick={() => router.push(`/services/jobs?id=${job._id}`)}>
              <Flex justify="space-between" gap={3}><Text fontWeight="800">{job.service.name}</Text><BookingStatusBadge status={job.status} /></Flex>
              <Text fontSize="sm" fontWeight="600">{formatWhen(job.startAt)}</Text>
              <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={2}>{job.address.text}</Text>
            </Panel>
          ))}
        </SimpleGrid>
      )}
    </ServicePage>
  );
});

const Page = () => <Suspense fallback={<ServicePageLoading />}><JobsPage /></Suspense>;

export default Page;

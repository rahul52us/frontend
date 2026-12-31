"use client";

import { Badge, Box, Button, Flex, HStack, IconButton, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { FiEdit2, FiPlus, FiTool, FiTrash2 } from "react-icons/fi";
import LoadError from "../../component/common/LoadError/LoadError";
import { Note } from "../../component/services/ServiceUi";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";
import { formatDay, formatMinutes, formatRupees, getCategoryName, getErrorMessage, SERVICE_CATEGORIES } from "../../utils/serviceBooking";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import { merchantGhostButtonProps, MerchantPageHeader, MerchantPageShell, MerchantPanel, merchantPrimaryButtonProps } from "../components/common/merchantDashboardUI";
import OfferingDrawer from "./components/OfferingDrawer";
import ServiceJobsTab from "./components/ServiceJobsTab";
import ServiceSettingForm from "./components/ServiceSettingForm";
import TechnicianDrawer from "./components/TechnicianDrawer";

const TABS = [["jobs", "Jobs"], ["services", "Services"], ["team", "Technicians"], ["money", "Money"], ["settings", "Settings"]] as const;

const MoneyTab = ({ companyId, commissionPercent }: { companyId: string; commissionPercent: number }) => {
  const [data, setData] = useState<{ summary: any; payouts: any[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [jobs, payouts] = await Promise.all([axios.get(`/services/shop/${companyId}/bookings`, { params: { limit: 1 } }), axios.get(`/services/shop/${companyId}/payouts`)]);
      setData({ summary: jobs.data.data.summary, payouts: payouts.data.data });
    } catch {
      setFailed(true);
    }
  }, [companyId]);
  useEffect(() => {
    void load();
  }, [load]);
  if (failed) return <LoadError onRetry={load} />;
  if (!data) return <Skeleton h="220px" borderRadius="2xl" />;
  const { payable, earned, commission } = data.summary;
  return (
    <VStack align="stretch" spacing={4} maxW="760px">
      <MerchantPanel>
        <Text fontSize="sm" color="var(--color-text-muted)">{payable >= 0 ? "To come to you" : "You have to pay the app"}</Text>
        <Text fontSize="3xl" fontWeight="900">{formatRupees(Math.abs(payable))}</Text>
        <Text fontSize="xs" color="var(--color-text-muted)">{payable >= 0 ? "From jobs the customers paid online and accepted." : "Commission on jobs paid to you in cash."}</Text>
        <HStack mt={4} spacing={6}><Box><Text fontSize="xs">Earned so far</Text><Text fontWeight="800">{formatRupees(earned)}</Text></Box><Box><Text fontSize="xs">App commission ({commissionPercent}%)</Text><Text fontWeight="800">{formatRupees(commission)}</Text></Box></HStack>
      </MerchantPanel>
      <Text fontWeight="800">Payments</Text>
      {!data.payouts.length ? <Text fontSize="sm" color="var(--color-text-muted)">No payment yet.</Text> : data.payouts.map((payout) => (
        <MerchantPanel key={payout._id} p={4}><Flex justify="space-between" gap={3}><Box><Text fontWeight="800">{payout.amount >= 0 ? "Received" : "Paid to app"} {formatRupees(Math.abs(payout.amount))}</Text><Text fontSize="xs" color="var(--color-text-muted)">{payout.bookings.length} jobs · Ref: {payout.reference}</Text></Box><Text fontSize="sm" flexShrink={0}>{formatDay(payout.createdAt)}</Text></Flex></MerchantPanel>
      ))}
    </VStack>
  );
};

const ServicesDashboard = observer(() => {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast({ position: "top" });
  const { user } = stores.auth as any;
  const { hasCompany, isBuyerOnly } = getDashboardCapabilities(user);
  const companyId = String((typeof user?.company === "object" ? user?.company?._id : user?.company) || "");
  const askedTab = params?.get("tab");
  const [tab, setTab] = useState<string>(TABS.some(([key]) => key === askedTab) ? String(askedTab) : "jobs");
  const [setup, setSetup] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [offering, setOffering] = useState<any>(null);
  const [technician, setTechnician] = useState<any>(null);

  const load = useCallback(async () => {
    if (!companyId) return;
    setFailed(false);
    try {
      setSetup((await axios.get(`/services/shop/${companyId}/setup`)).data.data);
    } catch {
      setFailed(true);
    }
  }, [companyId]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (user && isBuyerOnly) router.replace("/dashboard/my-orders");
  }, [user, isBuyerOnly, router]);

  if (user && isBuyerOnly) return null;
  if (!hasCompany || !companyId) return <CompanyRequiredState />;

  const remove = async (path: string, question: string) => {
    if (!window.confirm(question)) return;
    try {
      const { data } = await axios.delete(`/services/shop/${companyId}/${path}`);
      toast({ title: data.message, status: "success", duration: 3000 });
      await load();
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
    }
  };

  const steps = setup ? [
    [setup.technicians.some((item: any) => item.isActive), "Add a technician", "team"],
    [setup.offerings.some((item: any) => item.isActive), "Add a service", "services"],
    [setup.setting.isOpen, "Turn on bookings", "settings"],
    ...SERVICE_CATEGORIES
      .filter(({ key }) => setup.technicians.some((item: any) => item.isActive) && setup.offerings.some((item: any) => item.isActive && item.category === key))
      .map(({ key, name }) => [setup.technicians.some((item: any) => item.isActive && item.skills.includes(key)), `No technician for ${name}`, "team"]),
  ].filter(([done]) => !done) : [];

  return (
    <MerchantPageShell>
      <MerchantPageHeader icon={FiTool} title="Services" description="Send your technicians to customers' homes and earn from every visit" />
      <HStack spacing={2} mb={4} overflowX="auto" className="no-scrollbar">
        {TABS.map(([key, label]) => <Button key={key} size="sm" flexShrink={0} aria-pressed={tab === key} {...(tab === key ? merchantPrimaryButtonProps : merchantGhostButtonProps)} onClick={() => setTab(key)}>{label}</Button>)}
      </HStack>
      {failed ? <LoadError onRetry={load} /> : !setup ? <Skeleton h="320px" borderRadius="2xl" /> : (
        <>
          {steps.length ? (
            <Box mb={4}><Note status="warning"><Box><Text fontWeight="700">Finish these to get bookings</Text>
              <HStack mt={2} flexWrap="wrap">{steps.map(([, label, target]: any) => <Button key={label} size="xs" colorScheme="orange" onClick={() => setTab(target)}>{label}</Button>)}</HStack></Box></Note></Box>
          ) : null}
          {tab === "jobs" ? <ServiceJobsTab companyId={companyId} technicians={setup.technicians} openId={params?.get("booking") || ""} /> : null}
          {tab === "services" ? (
            <VStack align="stretch" spacing={3}>
              <Button alignSelf="flex-start" size="sm" leftIcon={<FiPlus />} {...merchantPrimaryButtonProps} onClick={() => setOffering({})}>Add service</Button>
              {!setup.offerings.length ? <MerchantPanel textAlign="center" py={10}><Text fontWeight="700">No services yet</Text><Text fontSize="sm" color="var(--color-text-muted)">Example: Fan repair, ₹199, 1 hour</Text></MerchantPanel> : setup.offerings.map((item: any) => (
                <MerchantPanel key={item._id} p={4}><Flex justify="space-between" gap={3}>
                  <Box minW={0}><HStack><Text fontWeight="800" noOfLines={2}>{item.name}</Text>{!item.isActive ? <Badge>Hidden</Badge> : null}</HStack>
                    <Text fontSize="xs" color="var(--color-text-muted)">{[getCategoryName(item.category), formatMinutes(item.durationMinutes), item.guaranteeDays ? `${item.guaranteeDays}-day guarantee` : "", item.parts.length ? `${item.parts.length} parts` : ""].filter(Boolean).join(" · ")}</Text>
                    <Text fontWeight="700" mt={1}>{formatRupees(item.price)}{item.priceType === "visit" ? " visit" : ""}</Text></Box>
                  <HStack flexShrink={0} align="flex-start"><IconButton aria-label={`Edit ${item.name}`} icon={<FiEdit2 />} size="sm" variant="ghost" onClick={() => setOffering(item)} /><IconButton aria-label={`Remove ${item.name}`} icon={<FiTrash2 />} size="sm" variant="ghost" colorScheme="red" onClick={() => remove(`offerings/${item._id}`, `Remove ${item.name}?`)} /></HStack>
                </Flex></MerchantPanel>
              ))}
            </VStack>
          ) : null}
          {tab === "team" ? (
            <VStack align="stretch" spacing={3}>
              <Button alignSelf="flex-start" size="sm" leftIcon={<FiPlus />} {...merchantPrimaryButtonProps} onClick={() => setTechnician({})}>Add technician</Button>
              {!setup.technicians.length ? <MerchantPanel textAlign="center" py={10}><Text fontWeight="700">No technicians yet</Text><Text fontSize="sm" color="var(--color-text-muted)">You can add yourself too.</Text></MerchantPanel> : setup.technicians.map((item: any) => (
                <MerchantPanel key={item._id} p={4}><Flex justify="space-between" gap={3}>
                  <Box minW={0}><HStack><Text fontWeight="800" noOfLines={1}>{item.name}</Text>{!item.isActive ? <Badge>Off</Badge> : null}</HStack><Text fontSize="sm">{item.phone}</Text><Text fontSize="xs" color="var(--color-text-muted)">{item.skills.map(getCategoryName).join(", ")}</Text></Box>
                  <HStack flexShrink={0} align="flex-start"><IconButton aria-label={`Edit ${item.name}`} icon={<FiEdit2 />} size="sm" variant="ghost" onClick={() => setTechnician(item)} /><IconButton aria-label={`Remove ${item.name}`} icon={<FiTrash2 />} size="sm" variant="ghost" colorScheme="red" onClick={() => remove(`technicians/${item._id}`, `Remove ${item.name}?`)} /></HStack>
                </Flex></MerchantPanel>
              ))}
            </VStack>
          ) : null}
          {tab === "money" ? <MoneyTab companyId={companyId} commissionPercent={setup.commissionPercent} /> : null}
          {tab === "settings" ? <ServiceSettingForm companyId={companyId} setting={setup.setting} onSaved={load} /> : null}
        </>
      )}
      <OfferingDrawer companyId={companyId} offering={offering} onClose={() => setOffering(null)} onSaved={() => { setOffering(null); void load(); }} />
      <TechnicianDrawer companyId={companyId} technician={technician} onClose={() => setTechnician(null)} onSaved={() => { setTechnician(null); void load(); }} />
    </MerchantPageShell>
  );
});

const Page = () => <Suspense fallback={<Skeleton h="320px" borderRadius="2xl" />}><ServicesDashboard /></Suspense>;

export default Page;

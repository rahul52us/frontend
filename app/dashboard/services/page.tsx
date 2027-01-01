"use client";

import { Avatar, Badge, Box, Button, Center, Flex, HStack, Icon, IconButton, SimpleGrid, Skeleton, Text, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { FiClock, FiDollarSign, FiEdit2, FiPercent, FiPhone, FiPlus, FiRefreshCw, FiShield, FiTool, FiTrash2, FiTrendingUp } from "react-icons/fi";
import LoadError from "../../component/common/LoadError/LoadError";
import { SERVICE_LOOK } from "../../component/services/ServicePage";
import { Note } from "../../component/services/ServiceUi";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";
import { formatDay, formatMinutes, formatRupees, getCategoryName, getErrorMessage, SERVICE_CATEGORIES } from "../../utils/serviceBooking";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import { MerchantBadge, merchantGhostButtonProps, MerchantPageHeader, MerchantPageShell, MerchantPanel, merchantPrimaryButtonProps, MerchantSectionHeader, MerchantStatCard } from "../components/common/merchantDashboardUI";
import OfferingDrawer from "./components/OfferingDrawer";
import ServiceJobsTab from "./components/ServiceJobsTab";
import ServiceSettingForm from "./components/ServiceSettingForm";
import TechnicianDrawer from "./components/TechnicianDrawer";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  if (!data) {
    return (
      <VStack align="stretch" spacing={4}>
        <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 4 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} h={{ base: "98px", md: "120px" }} borderRadius="16px" />
          ))}
        </SimpleGrid>
        <Skeleton h="20px" w="140px" borderRadius="md" />
        <Skeleton h="72px" borderRadius="16px" />
        <Skeleton h="72px" borderRadius="16px" />
      </VStack>
    );
  }
  const { payable, earned, commission } = data.summary;
  return (
    <VStack align="stretch" spacing={4}>
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={{ base: 3, md: 4 }}>
        <MerchantStatCard
          label={payable >= 0 ? "To Come to You" : "Payable to App"}
          value={formatRupees(Math.abs(payable))}
          helper={payable >= 0 ? "Online jobs accepted" : "Commission on cash jobs"}
          icon={FiDollarSign}
          color={payable >= 0 ? "#10B981" : "#F59E0B"}
        />
        <MerchantStatCard
          label="Earned So Far"
          value={formatRupees(earned)}
          helper="Total service earnings"
          icon={FiTrendingUp}
          color="#3B82F6"
        />
        <MerchantStatCard
          label={`App Commission (${commissionPercent}%)`}
          value={formatRupees(commission)}
          helper="Platform service fee"
          icon={FiPercent}
          color="#8B5CF6"
        />
      </SimpleGrid>
      <MerchantSectionHeader title="Payout History" subtitle="Settlements between your shop and the platform" mb={1} />
      {!data.payouts.length ? (
        <MerchantPanel textAlign="center" py={8}>
          <Text fontSize="sm" color="var(--color-text-muted)">No payment yet.</Text>
        </MerchantPanel>
      ) : data.payouts.map((payout) => (
        <MerchantPanel key={payout._id} p={4}>
          <Flex justify="space-between" align="center" gap={3}>
            <HStack spacing={3} minW={0}>
              <Box>
                <Text fontWeight="800">{payout.amount >= 0 ? "Received" : "Paid to app"} {formatRupees(Math.abs(payout.amount))}</Text>
                <Text fontSize="xs" color="var(--color-text-muted)">{payout.bookings.length} jobs · Ref: {payout.reference}</Text>
              </Box>
            </HStack>
            <Text fontSize="sm" fontWeight="600" flexShrink={0}>{formatDay(payout.createdAt)}</Text>
          </Flex>
        </MerchantPanel>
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

  const isVerifiedTech = (item: any) => item.isActive && item.verificationStatus === "verified";
  const steps = setup ? [
    [setup.technicians.some((item: any) => item.isActive), "Add a technician", "team"],
    [setup.technicians.some(isVerifiedTech) || !setup.technicians.some((item: any) => item.isActive), "Technician KYC approval pending", "team"],
    [setup.offerings.some((item: any) => item.isActive), "Add a service", "services"],
    [setup.setting.isOpen, "Turn on bookings", "settings"],
    ...SERVICE_CATEGORIES
      .filter(({ key }) => setup.technicians.some(isVerifiedTech) && setup.offerings.some((item: any) => item.isActive && item.category === key))
      .map(({ key, name }) => [setup.technicians.some((item: any) => isVerifiedTech(item) && item.skills.includes(key)), `No verified technician for ${name}`, "team"]),
  ].filter(([done]) => !done) : [];

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FiTool}
        title="Services"
        description="Send your technicians to customers' homes and earn from every visit"
        badges={
          setup ? (
            <HStack spacing={2}>
              <MerchantBadge tone={setup.setting?.isOpen ? "success" : "warning"}>
                {setup.setting?.isOpen ? "Bookings On" : "Bookings Off"}
              </MerchantBadge>
              <MerchantBadge tone="accent">
                {setup.offerings?.length || 0} Services
              </MerchantBadge>
            </HStack>
          ) : null
        }
        actions={
          <HStack spacing={2}>
            <Button
              size="sm"
              h="36px"
              borderRadius="12px"
              leftIcon={<FiRefreshCw />}
              {...merchantGhostButtonProps}
              onClick={load}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              h="36px"
              borderRadius="12px"
              leftIcon={<FiPlus />}
              {...merchantPrimaryButtonProps}
              onClick={() => (tab === "team" ? setTechnician({}) : setOffering({}))}
            >
              {tab === "team" ? "Add Technician" : "Add Service"}
            </Button>
          </HStack>
        }
        mobileActions={
          <HStack spacing={1.5}>
            <IconButton
              aria-label="Refresh"
              icon={<FiRefreshCw />}
              size="sm"
              w="36px"
              h="36px"
              borderRadius="12px"
              variant="outline"
              onClick={load}
            />
            <IconButton
              aria-label={tab === "team" ? "Add Technician" : "Add Service"}
              icon={<FiPlus />}
              size="sm"
              w="36px"
              h="36px"
              borderRadius="12px"
              {...merchantPrimaryButtonProps}
              onClick={() => (tab === "team" ? setTechnician({}) : setOffering({}))}
            />
          </HStack>
        }
      />
      <HStack spacing={2} mb={4} overflowX="auto" className="no-scrollbar" pb={0.5}>
        {TABS.map(([key, label]) => {
          const active = tab === key;
          return (
            <Button
              key={key}
              size="sm"
              h={{ base: "32px", md: "36px" }}
              px={{ base: 3.5, md: 4 }}
              borderRadius="full"
              flexShrink={0}
              aria-pressed={active}
              fontWeight={active ? "700" : "600"}
              fontSize={{ base: "xs", md: "13px" }}
              {...(active ? merchantPrimaryButtonProps : merchantGhostButtonProps)}
              onClick={() => setTab(key)}
            >
              {label}
            </Button>
          );
        })}
      </HStack>
      {failed ? <LoadError onRetry={load} /> : !setup ? (
        <VStack align="stretch" spacing={4}>
          <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3}>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} h="92px" borderRadius="16px" />
            ))}
          </SimpleGrid>
          <Skeleton h="84px" borderRadius="16px" />
          <Skeleton h="84px" borderRadius="16px" />
        </VStack>
      ) : (
        <>
          {steps.length ? (
            <Box mb={4}>
              <Note status="warning">
                <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5} w="full">
                  <Box>
                    <Text fontWeight="700" fontSize="sm">Finish setup to start receiving bookings</Text>
                    <Text fontSize="xs" opacity={0.85}>Complete the remaining step{steps.length > 1 ? "s" : ""} below.</Text>
                  </Box>
                  <HStack spacing={2} flexWrap="wrap" flexShrink={0}>
                    {steps.map(([, label, target]: any) => (
                      <Button key={label} size="xs" h="28px" px={3} borderRadius="full" colorScheme="orange" onClick={() => setTab(target)}>
                        {label}
                      </Button>
                    ))}
                  </HStack>
                </Flex>
              </Note>
            </Box>
          ) : null}
          {tab === "jobs" ? <ServiceJobsTab companyId={companyId} technicians={setup.technicians} openId={params?.get("booking") || ""} /> : null}
          {tab === "services" ? (
            <VStack align="stretch" spacing={3}>
              <MerchantSectionHeader
                title={`Service Offerings (${setup.offerings.length})`}
                subtitle="Services visible to customers near your shop"
                mb={1}
              />
              {!setup.offerings.length ? (
                <MerchantPanel textAlign="center" py={10}>
                  <Text fontWeight="700">No services yet</Text>
                  <Text fontSize="sm" color="var(--color-text-muted)" mb={3}>Example: Fan repair, ₹199, 1 hour</Text>
                  <Button size="sm" leftIcon={<FiPlus />} {...merchantPrimaryButtonProps} onClick={() => setOffering({})}>Add service</Button>
                </MerchantPanel>
              ) : (
                <SimpleGrid columns={{ base: 1, md: setup.offerings.length === 1 ? 1 : 2 }} spacing={4}>
                  {setup.offerings.map((item: any) => {
                    const look = SERVICE_LOOK[item.category] || SERVICE_LOOK[""];
                    return (
                      <Box
                        key={item._id}
                        borderRadius="18px"
                        border="1px solid"
                        borderColor="var(--merchant-border)"
                        bg="var(--merchant-surface)"
                        overflow="hidden"
                        position="relative"
                        boxShadow="sm"
                      >
                        <Box h="3px" w="full" bg={look.color} opacity={item.isActive ? 0.9 : 0.35} />
                        <Box p={{ base: 4, md: 5 }}>
                          <Flex justify="space-between" align="flex-start" gap={3}>
                            <HStack spacing={3} minW={0} align="center">
                              <Center
                                boxSize="44px"
                                borderRadius="13px"
                                bg={look.tint}
                                color={look.color}
                                flexShrink={0}
                              >
                                <Icon as={look.icon} boxSize="20px" />
                              </Center>
                              <Box minW={0}>
                                <HStack spacing={2} flexWrap="wrap">
                                  <Text fontWeight="800" fontSize="md" noOfLines={1}>{item.name}</Text>
                                  <Badge borderRadius="full" colorScheme={item.isActive ? "green" : "gray"} fontSize="10px" px={2}>
                                    {item.isActive ? "Live" : "Hidden"}
                                  </Badge>
                                </HStack>
                                <Text fontSize="xs" color="var(--color-text-muted)" fontWeight="600" mt={0.5}>
                                  {getCategoryName(item.category)}
                                </Text>
                              </Box>
                            </HStack>
                            <Box textAlign="right" flexShrink={0}>
                              <Text fontSize="xl" fontWeight="900" letterSpacing="-0.02em" lineHeight="1.1">
                                {formatRupees(item.price)}
                              </Text>
                              <Text fontSize="10px" fontWeight="700" color="var(--color-text-muted)" textTransform="uppercase">
                                {item.priceType === "visit" ? "Visit charge" : "Fixed price"}
                              </Text>
                            </Box>
                          </Flex>

                          {item.description ? (
                            <Text fontSize="xs" color="var(--color-text-muted)" mt={3} noOfLines={2} lineHeight="1.5">
                              {item.description}
                            </Text>
                          ) : null}

                          <Flex
                            mt={4}
                            pt={3}
                            borderTop="1px solid"
                            borderColor="var(--merchant-border)"
                            justify="space-between"
                            align="center"
                            gap={2}
                            flexWrap="wrap"
                          >
                            <HStack spacing={2} flexWrap="wrap">
                              <HStack spacing={1} px={2.5} py={1} borderRadius="full" bg="var(--merchant-surface-alt)" fontSize="11px" fontWeight="600">
                                <Icon as={FiClock} boxSize={3} color="brand.500" />
                                <Text>{formatMinutes(item.durationMinutes)}</Text>
                              </HStack>
                              {item.guaranteeDays ? (
                                <HStack spacing={1} px={2.5} py={1} borderRadius="full" bg="var(--merchant-surface-alt)" fontSize="11px" fontWeight="600">
                                  <Icon as={FiShield} boxSize={3} color="green.500" />
                                  <Text>{item.guaranteeDays}d guarantee</Text>
                                </HStack>
                              ) : null}
                              {item.parts?.length ? (
                                <Badge borderRadius="full" colorScheme="purple" fontSize="10px" px={2.5} py={0.5}>
                                  {item.parts.length} parts
                                </Badge>
                              ) : null}
                            </HStack>
                            <HStack spacing={1} flexShrink={0}>
                              <Button size="xs" h="30px" px={3} borderRadius="9px" variant="outline" borderColor="var(--merchant-border)" leftIcon={<FiEdit2 />} onClick={() => setOffering(item)}>
                                Edit
                              </Button>
                              <IconButton aria-label={`Remove ${item.name}`} icon={<FiTrash2 />} size="xs" h="30px" w="30px" borderRadius="9px" variant="ghost" colorScheme="red" onClick={() => remove(`offerings/${item._id}`, `Remove ${item.name}?`)} />
                            </HStack>
                          </Flex>
                        </Box>
                      </Box>
                    );
                  })}
                </SimpleGrid>
              )}
            </VStack>
          ) : null}
          {tab === "team" ? (
            <VStack align="stretch" spacing={3}>
              <MerchantSectionHeader
                title={`Technicians (${setup.technicians.length})`}
                subtitle="Assign bookings to your field team"
                mb={1}
              />
              {!setup.technicians.length ? (
                <MerchantPanel textAlign="center" py={10}>
                  <Text fontWeight="700">No technicians yet</Text>
                  <Text fontSize="sm" color="var(--color-text-muted)" mb={3}>You can add yourself too.</Text>
                  <Button size="sm" leftIcon={<FiPlus />} {...merchantPrimaryButtonProps} onClick={() => setTechnician({})}>Add technician</Button>
                </MerchantPanel>
              ) : (
                <SimpleGrid columns={{ base: 1, md: setup.technicians.length === 1 ? 1 : 2 }} spacing={4}>
                  {setup.technicians.map((item: any) => {
                    const initials = String(item.name || "T").trim().split(/\s+/).map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                    const workingSet = new Set(Array.isArray(item.workingDays) ? item.workingDays.map(Number) : []);
                    return (
                      <Box
                        key={item._id}
                        borderRadius="18px"
                        border="1px solid"
                        borderColor="var(--merchant-border)"
                        bg="var(--merchant-surface)"
                        overflow="hidden"
                        boxShadow="sm"
                      >
                        <Box h="3px" w="full" bg={item.isActive ? "brand.500" : "gray.400"} />
                        <Box p={{ base: 4, md: 5 }}>
                          <Flex justify="space-between" align="flex-start" gap={3}>
                            <HStack spacing={3} minW={0} align="center">
                              <Box position="relative" flexShrink={0}>
                                <Avatar
                                  boxSize="44px"
                                  borderRadius="13px"
                                  name={item.name}
                                  src={item.photo || undefined}
                                  bg="rgba(124, 58, 237, 0.12)"
                                  color="brand.500"
                                  fontWeight="800"
                                  fontSize="sm"
                                >
                                  {!item.photo ? initials : null}
                                </Avatar>
                                <Box
                                  position="absolute"
                                  bottom="-2px"
                                  right="-2px"
                                  boxSize="11px"
                                  borderRadius="full"
                                  bg={item.isActive ? "green.400" : "gray.400"}
                                  border="2px solid"
                                  borderColor="var(--merchant-surface)"
                                />
                              </Box>
                              <Box minW={0}>
                                <HStack spacing={2} flexWrap="wrap">
                                  <Text fontWeight="800" fontSize="md" noOfLines={1}>{item.name}</Text>
                                  <Badge borderRadius="full" colorScheme={item.isActive ? "green" : "gray"} fontSize="10px" px={2}>
                                    {item.isActive ? "Active" : "Off"}
                                  </Badge>
                                  <Badge
                                    borderRadius="full"
                                    fontSize="10px"
                                    px={2}
                                    colorScheme={
                                      item.verificationStatus === "verified"
                                        ? "teal"
                                        : item.verificationStatus === "pending"
                                          ? "orange"
                                          : item.verificationStatus === "rejected"
                                            ? "red"
                                            : "gray"
                                    }
                                  >
                                    {item.verificationStatus === "verified"
                                      ? "✓ Verified"
                                      : item.verificationStatus === "pending"
                                        ? "Pending KYC"
                                        : item.verificationStatus === "rejected"
                                          ? "KYC Rejected"
                                          : "Unverified"}
                                  </Badge>
                                </HStack>
                                <HStack spacing={1.5} fontSize="xs" color="var(--color-text-muted)" mt={0.5}>
                                  <Icon as={FiPhone} boxSize={3} />
                                  <Text fontWeight="600">{item.phone}</Text>
                                </HStack>
                              </Box>
                            </HStack>
                            <HStack spacing={1} flexShrink={0}>
                              <Button size="xs" h="30px" px={3} borderRadius="9px" variant="outline" borderColor="var(--merchant-border)" leftIcon={<FiEdit2 />} onClick={() => setTechnician(item)}>
                                Edit
                              </Button>
                              <IconButton aria-label={`Remove ${item.name}`} icon={<FiTrash2 />} size="xs" h="30px" w="30px" borderRadius="9px" variant="ghost" colorScheme="red" onClick={() => remove(`technicians/${item._id}`, `Remove ${item.name}?`)} />
                            </HStack>
                          </Flex>

                          <VStack align="stretch" spacing={2.5} mt={3.5} p={3} borderRadius="12px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
                            <Flex gap={1.5} flexWrap="wrap" align="center">
                              <Text fontSize="10px" fontWeight="800" textTransform="uppercase" color="var(--color-text-muted)" mr={1}>
                                Skills:
                              </Text>
                              {item.skills.map((skill: string) => (
                                <Badge key={skill} variant="subtle" colorScheme="purple" borderRadius="full" px={2.5} py={0.5} fontSize="10px" textTransform="none">
                                  {getCategoryName(skill)}
                                </Badge>
                              ))}
                            </Flex>
                            <Flex gap={1.5} flexWrap="wrap" align="center">
                              <Text fontSize="10px" fontWeight="800" textTransform="uppercase" color="var(--color-text-muted)" mr={1}>
                                Days:
                              </Text>
                              {DAYS.map((day, idx) => {
                                const on = workingSet.has(idx);
                                return (
                                  <Box
                                    key={day}
                                    px={2}
                                    py={0.5}
                                    borderRadius="6px"
                                    fontSize="10px"
                                    fontWeight={on ? "700" : "500"}
                                    bg={on ? "rgba(124, 58, 237, 0.14)" : "transparent"}
                                    color={on ? "brand.500" : "var(--color-text-muted)"}
                                    opacity={on ? 1 : 0.5}
                                  >
                                    {day}
                                  </Box>
                                );
                              })}
                            </Flex>
                          </VStack>
                        </Box>
                      </Box>
                    );
                  })}
                </SimpleGrid>
              )}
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

const Page = () => (
  <Suspense
    fallback={
      <MerchantPageShell>
        <VStack align="stretch" spacing={4}>
          <Skeleton h="52px" borderRadius="14px" />
          <HStack spacing={2}>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} h="32px" w="84px" borderRadius="full" />
            ))}
          </HStack>
          <Skeleton h="96px" borderRadius="16px" />
          <Skeleton h="96px" borderRadius="16px" />
        </VStack>
      </MerchantPageShell>
    }
  >
    <ServicesDashboard />
  </Suspense>
);

export default Page;

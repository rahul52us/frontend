"use client";

import { Avatar, Badge, Box, Button, Center, Flex, FormControl, FormLabel, HStack, Icon, IconButton, Image, Input, InputGroup, InputRightElement, Link, SimpleGrid, Skeleton, Text, Textarea, useToast, VStack } from "@chakra-ui/react";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiClock, FiDollarSign, FiRefreshCw, FiSliders, FiTool, FiTrendingUp } from "react-icons/fi";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import LoadError from "../../../component/common/LoadError/LoadError";
import { BillLines, ProofPhotos } from "../../../component/services/ServiceUi";
import { formatRupees, formatWhen, getErrorMessage, ServiceBooking } from "../../../utils/serviceBooking";
import { MerchantBadge, merchantGhostButtonProps, MerchantPageHeader, MerchantPageShell, MerchantPanel, merchantPrimaryButtonProps, MerchantSectionHeader, MerchantStatCard } from "../../components/common/merchantDashboardUI";

const CircleIcon = ({ icon, color }: { icon: any; color: string }) => (
  <Center boxSize="36px" borderRadius="full" bg={`${color}1A`} color={color}>
    <Icon as={icon} boxSize={4} />
  </Center>
);

const ServiceAdminPage = () => {
  const toast = useToast({ position: "top" });
  const [data, setData] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [config, setConfig] = useState({ commissionPercent: "10", autoAcceptHours: "48" });
  const [dispute, setDispute] = useState<ServiceBooking | null>(null);
  const [refund, setRefund] = useState("0");
  const [note, setNote] = useState("");
  const [due, setDue] = useState<any>(null);
  const [reference, setReference] = useState("");
  const [reviewTech, setReviewTech] = useState<any>(null);
  const [rejectNote, setRejectNote] = useState("");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data: response } = await axios.get("/services/admin/overview");
      setData(response.data);
      setConfig({ commissionPercent: String(response.data.config.commissionPercent), autoAcceptHours: String(response.data.config.autoAcceptHours) });
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (name: string, work: () => Promise<any>) => {
    if (busy) return;
    setBusy(name);
    try {
      const { data: response } = await work();
      // The new numbers come first, so the next payment to a shop never opens with an old amount
      await load();
      toast({ title: response.message, status: "success", duration: 3000 });
      setDispute(null);
      setDue(null);
      setReviewTech(null);
    } catch (error) {
      toast({ title: getErrorMessage(error), status: "error", duration: 5000, isClosable: true });
      await load();
    } finally {
      setBusy("");
    }
  };

  if (failed && !data) return <MerchantPageShell><LoadError onRetry={load} /></MerchantPageShell>;
  if (!data) {
    return (
      <MerchantPageShell>
        <VStack align="stretch" spacing={5}>
          <Flex justify="space-between" align="center" pb={3} borderBottom="1px solid" borderColor="var(--merchant-border)">
            <HStack spacing={3}>
              <Skeleton boxSize="42px" borderRadius="12px" display={{ base: "none", md: "block" }} />
              <VStack align="start" spacing={1.5}>
                <Skeleton h="22px" w="140px" borderRadius="md" />
                <Skeleton h="14px" w={{ base: "200px", md: "280px" }} borderRadius="md" />
              </VStack>
            </HStack>
            <Skeleton h="36px" w="96px" borderRadius="12px" />
          </Flex>
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 3, md: 4 }}>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} h={{ base: "96px", md: "118px" }} borderRadius="16px" />
            ))}
          </SimpleGrid>
          <Skeleton h="130px" borderRadius="20px" />
          <VStack align="stretch" spacing={3}>
            <Skeleton h="20px" w="160px" borderRadius="md" />
            <Skeleton h="76px" borderRadius="16px" />
            <Skeleton h="76px" borderRadius="16px" />
          </VStack>
        </VStack>
      </MerchantPageShell>
    );
  }
  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FiTool}
        title="Services"
        description="Commission, complaints and payments to shops"
        badges={
          <HStack spacing={2}>
            <MerchantBadge tone={data.disputed.length > 0 ? "warning" : "success"}>
              {data.disputed.length} Open Complaints
            </MerchantBadge>
            <MerchantBadge tone="accent">
              {config.commissionPercent}% Commission
            </MerchantBadge>
          </HStack>
        }
        actions={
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
        }
        mobileActions={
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
        }
      />
      <VStack align="stretch" spacing={5}>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 3, md: 4 }}>
          <MerchantStatCard
            label="App Earned"
            value={formatRupees(data.totals.commission)}
            helper="Platform commission"
            icon={FiDollarSign}
            color="#8B5CF6"
          />
          <MerchantStatCard
            label="Service Sales"
            value={formatRupees(data.totals.sales)}
            helper="Total service volume"
            icon={FiTrendingUp}
            color="#3B82F6"
          />
          <MerchantStatCard
            label="Jobs Done"
            value={String(data.totals.jobs)}
            helper="Completed visits"
            icon={FiCheckCircle}
            color="#10B981"
          />
          <MerchantStatCard
            label="Open Jobs"
            value={String(data.totals.open)}
            helper="In progress / scheduled"
            icon={FiClock}
            color="#F59E0B"
          />
        </SimpleGrid>

        <MerchantPanel p={{ base: 4, md: 5 }}>
          <MerchantSectionHeader
            title="Platform Rules"
            subtitle="Default commission and auto-accept window"
            right={
              <HStack spacing={1.5} color="var(--merchant-text-muted)" fontSize="xs" fontWeight="600">
                <Icon as={FiSliders} boxSize={3.5} />
                <Text>Global Config</Text>
              </HStack>
            }
            mb={4}
          />
          <Flex gap={{ base: 3, md: 4 }} direction={{ base: "column", md: "row" }} align={{ md: "flex-end" }}>
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="700" color="var(--merchant-text-muted)" textTransform="uppercase" letterSpacing="wider">
                App Commission
              </FormLabel>
              <InputGroup>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  h="42px"
                  pr={10}
                  borderRadius="12px"
                  bg="var(--merchant-surface-alt)"
                  borderColor="var(--merchant-border)"
                  fontWeight="600"
                  value={config.commissionPercent}
                  onChange={(event) => setConfig({ ...config, commissionPercent: event.target.value })}
                />
                <InputRightElement h="42px" pointerEvents="none" color="var(--merchant-text-muted)" fontSize="xs" fontWeight="700">
                  %
                </InputRightElement>
              </InputGroup>
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="700" color="var(--merchant-text-muted)" textTransform="uppercase" letterSpacing="wider">
                Auto-Accept Window
              </FormLabel>
              <InputGroup>
                <Input
                  type="number"
                  min={1}
                  max={240}
                  h="42px"
                  pr={12}
                  borderRadius="12px"
                  bg="var(--merchant-surface-alt)"
                  borderColor="var(--merchant-border)"
                  fontWeight="600"
                  value={config.autoAcceptHours}
                  onChange={(event) => setConfig({ ...config, autoAcceptHours: event.target.value })}
                />
                <InputRightElement h="42px" w="48px" pointerEvents="none" color="var(--merchant-text-muted)" fontSize="xs" fontWeight="700">
                  hrs
                </InputRightElement>
              </InputGroup>
            </FormControl>
            <Button
              h="42px"
              px={6}
              borderRadius="12px"
              {...merchantPrimaryButtonProps}
              flexShrink={0}
              isLoading={busy === "config"}
              isDisabled={
                config.commissionPercent === "" ||
                config.autoAcceptHours === "" ||
                (String(data.config.commissionPercent) === config.commissionPercent &&
                  String(data.config.autoAcceptHours) === config.autoAcceptHours)
              }
              onClick={() => run("config", () => axios.put("/services/admin/config", { commissionPercent: Number(config.commissionPercent), autoAcceptHours: Number(config.autoAcceptHours) }))}
            >
              Save Rules
            </Button>
          </Flex>
        </MerchantPanel>

        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 4, md: 5 }} alignItems="stretch">
          <MerchantPanel p={{ base: 4, md: 5 }} h="full">
            <MerchantSectionHeader
              title={`Complaints (${data.disputed.length})`}
              subtitle="Review customer disputes and process refunds"
              right={
                <MerchantBadge tone={data.disputed.length > 0 ? "warning" : "success"}>
                  {data.disputed.length > 0 ? `${data.disputed.length} Pending` : "All Clear"}
                </MerchantBadge>
              }
              mb={3}
            />
            {!data.disputed.length ? (
              <Center
                py={7}
                px={4}
                borderRadius="16px"
                bg="var(--merchant-surface-alt)"
                border="1px dashed"
                borderColor="var(--merchant-border)"
              >
                <VStack spacing={1.5}>
                  <CircleIcon icon={FiCheckCircle} color="#10B981" />
                  <Text fontSize="sm" fontWeight="700">No open complaints</Text>
                  <Text fontSize="xs" color="var(--merchant-text-muted)">All service visits are running smoothly.</Text>
                </VStack>
              </Center>
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {data.disputed.map((booking: ServiceBooking) => (
                  <Box
                    key={booking._id}
                    p={3.5}
                    borderRadius="14px"
                    bg="var(--merchant-surface-alt)"
                    border="1px solid"
                    borderColor="var(--merchant-border)"
                  >
                    <Flex justify="space-between" gap={3} align="center">
                      <Box minW={0}>
                        <Text fontWeight="800" fontSize="sm" noOfLines={1}>{booking.service.name} · {booking.shop?.name}</Text>
                        <Text fontSize="xs" color="var(--merchant-text-muted)">{booking.bookingNo} · {formatWhen(booking.startAt)}</Text>
                        <Text fontSize="xs" mt={1} noOfLines={2}>{booking.dispute?.reason}</Text>
                      </Box>
                      <Button size="sm" borderRadius="10px" flexShrink={0} aria-label={`Decide ${booking.bookingNo}`} {...merchantPrimaryButtonProps} onClick={() => { setDispute(booking); setRefund("0"); setNote(""); }}>
                        Decide
                      </Button>
                    </Flex>
                  </Box>
                ))}
              </VStack>
            )}
          </MerchantPanel>

          <MerchantPanel p={{ base: 4, md: 5 }} h="full">
            <MerchantSectionHeader
              title="Money with Shops"
              subtitle="Pending settlements with service providers"
              right={
                <MerchantBadge tone={data.dues.length > 0 ? "accent" : "soft"}>
                  {data.dues.length} {data.dues.length === 1 ? "Shop" : "Shops"}
                </MerchantBadge>
              }
              mb={3}
            />
            {!data.dues.length ? (
              <Center
                py={7}
                px={4}
                borderRadius="16px"
                bg="var(--merchant-surface-alt)"
                border="1px dashed"
                borderColor="var(--merchant-border)"
              >
                <VStack spacing={1.5}>
                  <CircleIcon icon={FiDollarSign} color="#3B82F6" />
                  <Text fontSize="sm" fontWeight="700">Nothing pending</Text>
                  <Text fontSize="xs" color="var(--merchant-text-muted)">All shop settlements are up to date.</Text>
                </VStack>
              </Center>
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {data.dues.map((row: any) => {
                  const isPayToShop = row.payable >= 0;
                  const shopName = String(row.shop?.name || "Shop").trim();
                  const initials = shopName.slice(0, 2).toUpperCase();
                  return (
                    <Box
                      key={row._id}
                      p={3.5}
                      borderRadius="14px"
                      bg="var(--merchant-surface-alt)"
                      border="1px solid"
                      borderColor="var(--merchant-border)"
                    >
                      <Flex justify="space-between" gap={3} align="center">
                        <HStack spacing={3} minW={0}>
                          <Center
                            boxSize="38px"
                            borderRadius="11px"
                            bg={isPayToShop ? "rgba(16, 185, 129, 0.14)" : "rgba(245, 158, 11, 0.14)"}
                            color={isPayToShop ? "#10B981" : "#F59E0B"}
                            fontWeight="800"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {initials}
                          </Center>
                          <Box minW={0}>
                            <HStack spacing={2} flexWrap="wrap">
                              <Text fontWeight="800" fontSize="sm" noOfLines={1}>{shopName}</Text>
                              <Badge colorScheme={isPayToShop ? "green" : "orange"} borderRadius="full" fontSize="10px" px={2}>
                                {isPayToShop ? "Pay Shop" : "Collect"}
                              </Badge>
                            </HStack>
                            <Text fontSize="xs" color="var(--merchant-text-muted)" mt={0.5}>
                              {row.jobs} {row.jobs === 1 ? "job" : "jobs"}{row.shop?.phone ? ` · ${row.shop.phone}` : ""}
                            </Text>
                          </Box>
                        </HStack>
                        <HStack spacing={3} flexShrink={0}>
                          <Text fontSize="sm" fontWeight="800" color={isPayToShop ? "green.500" : "orange.500"}>
                            {formatRupees(Math.abs(row.payable))}
                          </Text>
                          <Button size="sm" borderRadius="10px" aria-label={`Mark done for ${shopName}`} {...merchantPrimaryButtonProps} onClick={() => { setDue(row); setReference(""); }}>
                            Mark done
                          </Button>
                        </HStack>
                      </Flex>
                    </Box>
                  );
                })}
              </VStack>
            )}
          </MerchantPanel>
        </SimpleGrid>

        {data.failedRefunds.length ? (
          <MerchantPanel p={{ base: 4, md: 5 }}>
            <MerchantSectionHeader title="Failed Refunds" subtitle="Retry pending Razorpay refunds" mb={3} />
            <VStack align="stretch" spacing={2.5}>
              {data.failedRefunds.map((booking: ServiceBooking) => (
                <Box
                  key={booking._id}
                  p={3.5}
                  borderRadius="14px"
                  bg="var(--merchant-surface-alt)"
                  border="1px solid"
                  borderColor="var(--merchant-border)"
                >
                  <Flex justify="space-between" gap={3} align="center">
                    <Box minW={0}>
                      <Text fontWeight="800" fontSize="sm">{booking.bookingNo} · {formatRupees(booking.refund?.amount || 0)}</Text>
                      <Text fontSize="xs" color="red.500">{booking.refund?.error}</Text>
                    </Box>
                    <Button size="sm" borderRadius="10px" isLoading={busy === booking._id} onClick={() => run(booking._id, () => axios.post(`/services/admin/bookings/${booking._id}/retry-refund`))}>
                      Try again
                    </Button>
                  </Flex>
                </Box>
              ))}
            </VStack>
          </MerchantPanel>
        ) : null}

        <MerchantPanel p={{ base: 4, md: 5 }}>
          <MerchantSectionHeader
            title={`Technician Verification (${(data.pendingTechnicians || []).length})`}
            subtitle="Review technician face photo and ID proof before approving"
            right={
              <MerchantBadge tone={(data.pendingTechnicians || []).length > 0 ? "warning" : "success"}>
                {(data.pendingTechnicians || []).length > 0 ? `${data.pendingTechnicians.length} Pending` : "All Verified"}
              </MerchantBadge>
            }
            mb={3}
          />
          {!(data.pendingTechnicians || []).length ? (
            <Center py={6} px={4} borderRadius="16px" bg="var(--merchant-surface-alt)" border="1px dashed" borderColor="var(--merchant-border)">
              <Text fontSize="sm" fontWeight="600" color="var(--merchant-text-muted)">No pending technician KYC requests.</Text>
            </Center>
          ) : (
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
              {(data.pendingTechnicians || []).map((tech: any) => (
                <Box key={tech._id} p={3.5} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
                  <Flex justify="space-between" gap={3} align="center">
                    <HStack spacing={3} minW={0}>
                      <Avatar size="md" name={tech.name} src={tech.photo || undefined} />
                      <Box minW={0}>
                        <Text fontWeight="800" fontSize="sm" noOfLines={1}>{tech.name}</Text>
                        <Text fontSize="xs" color="var(--merchant-text-muted)">{tech.phone} · {tech.company?.name || "Shop"}</Text>
                        <Text fontSize="xs" fontWeight="600" mt={0.5}>
                          {String(tech.idType || "ID").toUpperCase()} {tech.idLast4 ? `•••• ${tech.idLast4}` : ""}
                        </Text>
                      </Box>
                    </HStack>
                    <Button size="sm" borderRadius="10px" {...merchantPrimaryButtonProps} flexShrink={0} onClick={() => { setReviewTech(tech); setRejectNote(""); }}>
                      Review
                    </Button>
                  </Flex>
                </Box>
              ))}
            </SimpleGrid>
          )}
        </MerchantPanel>
      </VStack>

      <CustomDrawer open={Boolean(dispute)} close={() => setDispute(null)} title="Close this complaint" subtitle={dispute?.bookingNo} width={{ base: "100%", md: "560px" }}
        footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={busy === "dispute"} isDisabled={note.trim().length < 3 || refund === "" || Number(refund) < 0 || Number(refund) > (dispute?.paidOnline || 0)} onClick={() => run("dispute", () => axios.post(`/services/admin/bookings/${dispute?._id}/resolve`, { refundAmount: Number(refund), note: note.trim() }))}>{Number(refund) > 0 ? `Send back ${formatRupees(Number(refund))} and close` : "Close without refund"}</Button>}>
        {dispute ? (
          <VStack align="stretch" spacing={4} p={2}>
            <Text fontSize="sm"><b>Customer says:</b> {dispute.dispute?.reason}</Text>
            <HStack flexWrap="wrap">{(dispute.dispute?.photos || []).map((photo) => <Link key={photo} href={photo} isExternal><Image src={photo} alt="Complaint" boxSize="90px" objectFit="cover" borderRadius="xl" /></Link>)}</HStack>
            <ProofPhotos title="Before" photos={dispute.beforePhotos} /><ProofPhotos title="After" photos={dispute.afterPhotos} />
            <BillLines lines={dispute.lines} total={dispute.total} paidOnline={dispute.paidOnline} paidCash={dispute.paidCash} due={dispute.due} />
            <FormControl><FormLabel fontSize="sm">Send back to the customer (₹, up to {dispute.paidOnline})</FormLabel><Input type="number" min={0} max={dispute.paidOnline} value={refund} onChange={(event) => setRefund(event.target.value)} /></FormControl>
            <FormControl isRequired><FormLabel fontSize="sm">Your decision (both sides see this)</FormLabel><Textarea maxLength={400} value={note} onChange={(event) => setNote(event.target.value)} /></FormControl>
          </VStack>
        ) : null}
      </CustomDrawer>
      <CustomDrawer open={Boolean(due)} close={() => setDue(null)} title={due?.payable >= 0 ? "Money sent to the shop?" : "Commission received?"} subtitle={due?.shop?.name} width={{ base: "100%", md: "460px" }}
        footer={<Button {...merchantPrimaryButtonProps} w="full" isLoading={busy === "payout"} isDisabled={reference.trim().length < 2} onClick={() => run("payout", () => axios.post("/services/admin/payouts", { company: due._id, bookings: due.bookings, amount: due.payable, reference: reference.trim() }))}>Yes, {formatRupees(Math.abs(due?.payable || 0))} is done</Button>}>
        {due ? <VStack align="stretch" spacing={4} p={2}>
          <Text fontSize="sm">First send the money from your bank or UPI. This page only keeps the record.</Text>
          {due.shop?.bankDetails && due.payable >= 0 ? <Box fontSize="sm" p={3} borderRadius="xl" bg="var(--color-bg)">{Object.entries(due.shop.bankDetails).filter(([, value]) => typeof value === "string" && value).map(([key, value]) => <Text key={key}>{key}: <b>{String(value)}</b></Text>)}</Box> : null}
          <FormControl isRequired><FormLabel fontSize="sm">Payment reference (UTR)</FormLabel><Input value={reference} maxLength={120} onChange={(event) => setReference(event.target.value)} /></FormControl>
        </VStack> : null}
      </CustomDrawer>
      <CustomDrawer
        open={Boolean(reviewTech)}
        close={() => setReviewTech(null)}
        title="Verify Technician"
        subtitle={reviewTech?.company?.name || "Shop Technician"}
        width={{ base: "100%", md: "480px" }}
        footer={
          <HStack spacing={3} w="full">
            <Button
              flex={1}
              variant="outline"
              colorScheme="red"
              borderRadius="12px"
              isLoading={busy === "verify_reject"}
              onClick={() =>
                run("verify_reject", () =>
                  axios.post(`/services/admin/technicians/${reviewTech?._id}/verify`, {
                    status: "rejected",
                    note: rejectNote.trim() || "Please upload a clearer photo and ID proof.",
                  })
                )
              }
            >
              Reject
            </Button>
            <Button
              flex={1}
              {...merchantPrimaryButtonProps}
              borderRadius="12px"
              isLoading={busy === "verify_approve"}
              onClick={() =>
                run("verify_approve", () =>
                  axios.post(`/services/admin/technicians/${reviewTech?._id}/verify`, {
                    status: "verified",
                  })
                )
              }
            >
              Approve & Verify
            </Button>
          </HStack>
        }
      >
        {reviewTech ? (
          <VStack align="stretch" spacing={4} p={2}>
            <HStack spacing={3} p={3} borderRadius="14px" bg="var(--merchant-surface-alt)" border="1px solid" borderColor="var(--merchant-border)">
              <Avatar size="lg" name={reviewTech.name} src={reviewTech.photo || undefined} />
              <Box minW={0}>
                <Text fontWeight="800" fontSize="md">{reviewTech.name}</Text>
                <Text fontSize="xs" color="var(--merchant-text-muted)">{reviewTech.phone}</Text>
                <Text fontSize="xs" fontWeight="700" mt={1}>
                  {String(reviewTech.idType || "ID").toUpperCase()} {reviewTech.idLast4 ? `•••• ${reviewTech.idLast4}` : ""}
                </Text>
                {reviewTech.aiCheckSummary ? (
                  <Badge mt={1} colorScheme="teal" borderRadius="full" fontSize="10px" px={2}>
                    ✓ {reviewTech.aiCheckSummary}
                  </Badge>
                ) : null}
              </Box>
            </HStack>
            {reviewTech.idDocumentUrl ? (
              <Box>
                <Text fontSize="xs" fontWeight="700" mb={1.5} color="var(--merchant-text-muted)" textTransform="uppercase">
                  ID Document
                </Text>
                <Link href={reviewTech.idDocumentUrl} isExternal>
                  <Image src={reviewTech.idDocumentUrl} alt="Technician ID" w="full" maxH="240px" objectFit="contain" borderRadius="14px" border="1px solid" borderColor="var(--merchant-border)" />
                </Link>
              </Box>
            ) : null}
            <FormControl>
              <FormLabel fontSize="sm">Rejection reason (only if rejecting)</FormLabel>
              <Textarea
                borderRadius="12px"
                rows={2}
                maxLength={300}
                placeholder="e.g. Face photo or ID proof is blurry"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
              />
            </FormControl>
          </VStack>
        ) : null}
      </CustomDrawer>
    </MerchantPageShell>
  );
};

export default ServiceAdminPage;

"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Skeleton,
  Text,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { observer } from "mobx-react-lite";
import React, { memo, useCallback, useEffect, useState } from "react";
import {
  FiArrowDownLeft,
  FiArrowUpRight,
  FiCopy,
  FiGift,
  FiShare2,
  FiTag,
} from "react-icons/fi";
import { FaWallet } from "react-icons/fa";
import { shareContent } from "../../../../utils/shareUtils";

interface WalletTx {
  _id: string;
  type: "credit" | "debit";
  source: string;
  amount: number;
  description: string;
  createdAt?: string;
}

interface InvitedFriendItem {
  id: string;
  name: string;
  status: "rewarded" | "pending";
  bonusEarned: number;
  joinedAt?: string;
}

interface WalletSummary {
  balance: number;
  referralCode: string;
  hasReferrer: boolean;
  referredCount: number;
  invitedFriends?: InvitedFriendItem[];
  referralEnabled?: boolean;
  cashbackEnabled?: boolean;
  walletRedemptionEnabled?: boolean;
  rewardAmount: number;
  cashbackRatePercent: number;
  maxCashbackPerOrder?: number;
  minOrderForCashback?: number;
  cashbackScope?: "all" | "selected";
  transactions: WalletTx[];
}

const formatINR = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const WalletSection = memo(
  observer(() => {
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState("");
    const [summary, setSummary] = useState<WalletSummary>({
      balance: 0,
      referralCode: "",
      hasReferrer: false,
      referredCount: 0,
      referralEnabled: true,
      cashbackEnabled: true,
      walletRedemptionEnabled: true,
      rewardAmount: 50,
      cashbackRatePercent: 2,
      maxCashbackPerOrder: 100,
      minOrderForCashback: 50,
      transactions: [],
    });
    const [referralInput, setReferralInput] = useState("");
    const [applying, setApplying] = useState(false);

    const cardBg = useColorModeValue("white", "var(--color-surface)");
    const subBg = useColorModeValue("gray.50", "whiteAlpha.50");
    const borderCol = useColorModeValue("gray.200", "var(--color-border)");
    const titleCol = useColorModeValue("gray.900", "white");
    const mutedCol = useColorModeValue("gray.500", "gray.400");

    const fetchSummary = useCallback(async () => {
      setLoading(true);
      setFetchError("");
      try {
        const res = await axios.get("/wallet/summary");
        if (res.data?.data) {
          setSummary(res.data.data);
        }
      } catch (err: any) {
        setFetchError(
          err?.response?.data?.message ||
            "Unable to load wallet details right now. Please make sure the backend server is running."
        );
      } finally {
        setLoading(false);
      }
    }, []);

    useEffect(() => {
      void fetchSummary();
    }, [fetchSummary]);

    const handleCopyCode = async () => {
      if (!summary.referralCode) return;
      try {
        await navigator.clipboard.writeText(summary.referralCode);
        toast({ title: `Copied ${summary.referralCode}`, status: "success", duration: 2000 });
      } catch {
        toast({ title: "Unable to copy code", status: "warning", duration: 2000 });
      }
    };

    const handleInviteFriends = () => {
      if (!summary.referralCode) return;
      void shareContent({
        title: "Join Business Sahayata & Get ₹50!",
        text: `Shop from verified local stores on Business Sahayata! Use my referral code ${summary.referralCode} on signup and earn ₹${summary.rewardAmount} wallet bonus on your first order.`,
        path: `/signUp?ref=${encodeURIComponent(summary.referralCode)}`,
        onCopied: () => toast({ title: "Invite link copied!", status: "success", duration: 2000 }),
      });
    };

    const handleApplyReferral = async (e: React.FormEvent) => {
      e.preventDefault();
      const code = referralInput.trim().toUpperCase();
      if (!code || applying) return;
      setApplying(true);
      try {
        const res = await axios.post("/wallet/apply-referral", { referralCode: code });
        toast({
          title: "Referral Applied!",
          description: res.data?.message || "Complete your first delivered order to unlock ₹50.",
          status: "success",
          duration: 3000,
        });
        setReferralInput("");
        await fetchSummary();
      } catch (err: any) {
        toast({
          title: "Could not apply code",
          description: err?.response?.data?.message || "Invalid referral code",
          status: "warning",
          duration: 3000,
        });
      } finally {
        setApplying(false);
      }
    };

    return (
      <VStack align="stretch" spacing={3.5}>
        <Box pb={3} borderBottom="1px solid" borderColor={borderCol}>
          <Heading
            as="h2"
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="700"
            lineHeight="1.25"
            letterSpacing="-0.01em"
            color={titleCol}
          >
            Wallet &amp; Referrals
          </Heading>
          <Text fontSize="xs" color={mutedCol} mt={0.5}>
            {summary.cashbackEnabled !== false && summary.referralEnabled !== false
              ? `Earn ${summary.cashbackRatePercent}% loyalty cashback on ${
                  summary.cashbackScope === "selected" ? "eligible" : "every"
                } delivered order & ₹${summary.rewardAmount} per friend invite. 1 Point = ₹1 at checkout.`
              : summary.cashbackEnabled !== false
              ? `Earn ${summary.cashbackRatePercent}% loyalty cashback on ${
                  summary.cashbackScope === "selected" ? "eligible" : "every"
                } delivered order. 1 Point = ₹1 at checkout.`
              : summary.referralEnabled !== false
              ? `Earn ₹${summary.rewardAmount} per friend invite. 1 Point = ₹1 at checkout.`
              : "1 Wallet Point = ₹1 at checkout."}
          </Text>
        </Box>

        {fetchError && (
          <Flex
            p={3}
            borderRadius="12px"
            bg="red.50"
            _dark={{ bg: "rgba(239, 68, 68, 0.14)" }}
            border="1px solid"
            borderColor="red.200"
            align="center"
            justify="space-between"
            gap={3}
          >
            <Text fontSize="xs" color="red.600" _dark={{ color: "red.300" }} fontWeight="600">
              {fetchError}
            </Text>
            <Button size="xs" colorScheme="red" variant="outline" onClick={() => void fetchSummary()}>
              Retry
            </Button>
          </Flex>
        )}

        <SimpleGrid columns={{ base: 1, md: summary.referralEnabled !== false ? 2 : 1 }} spacing={4}>
          {/* Balance Card */}
          <Box
            p={5}
            borderRadius="20px"
            bgGradient="linear(to-br, purple.600, brand.500)"
            color="white"
            boxShadow="0 10px 28px rgba(124, 58, 237, 0.24)"
          >
            <HStack justify="space-between" mb={3}>
              <HStack spacing={2}>
                <Flex
                  w="34px"
                  h="34px"
                  borderRadius="10px"
                  bg="whiteAlpha.200"
                  align="center"
                  justify="center"
                >
                  <Icon as={FaWallet} boxSize={4} />
                </Flex>
                <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider">
                  Wallet Balance
                </Text>
              </HStack>
              <Badge bg="whiteAlpha.250" color="white" borderRadius="full" px={2.5} py={0.5} fontSize="10px">
                Redeemable
              </Badge>
            </HStack>

            {loading ? (
              <Skeleton h="38px" w="120px" borderRadius="lg" />
            ) : (
              <Heading fontSize="3xl" fontWeight="900" letterSpacing="-0.02em">
                {formatINR(summary.balance)}
              </Heading>
            )}
            <Text fontSize="xs" color="whiteAlpha.800" mt={1.5}>
              Can be combined with promo coupons at checkout
            </Text>
          </Box>

          {/* Invite & Earn Card (hidden when referral program is paused) */}
          {summary.referralEnabled !== false && (
            <Box
              p={5}
              borderRadius="20px"
              bg={cardBg}
              border="1px solid"
              borderColor={borderCol}
            >
              <HStack justify="space-between" mb={2.5}>
                <HStack spacing={2}>
                  <Flex
                    w="34px"
                    h="34px"
                    borderRadius="10px"
                    bg="rgba(16, 185, 129, 0.14)"
                    color="green.500"
                    align="center"
                    justify="center"
                  >
                    <Icon as={FiGift} boxSize={4} />
                  </Flex>
                  <Box>
                    <Text fontSize="sm" fontWeight="800" color={titleCol}>
                      Invite a Friend, Get ₹{summary.rewardAmount}
                    </Text>
                    <Text fontSize="11px" color={mutedCol}>
                      {summary.referredCount} {summary.referredCount === 1 ? "friend" : "friends"} invited
                    </Text>
                  </Box>
                </HStack>
              </HStack>

              <Flex
                align="center"
                justify="space-between"
                px={3}
                py={2}
                mt={2}
                mb={3}
                borderRadius="12px"
                bg={subBg}
                border="1px dashed"
                borderColor="purple.400"
              >
                <Text fontSize="sm" fontWeight="800" letterSpacing="0.08em" color="purple.500">
                  {loading ? "••••••" : summary.referralCode || "—"}
                </Text>
                <Button
                  size="xs"
                  variant="ghost"
                  colorScheme="purple"
                  leftIcon={<Icon as={FiCopy} boxSize={3} />}
                  onClick={() => void handleCopyCode()}
                >
                  Copy
                </Button>
              </Flex>

              <Button
                w="full"
                size="sm"
                h="38px"
                borderRadius="12px"
                colorScheme="purple"
                leftIcon={<Icon as={FiShare2} boxSize={3.5} />}
                isDisabled={!summary.referralCode}
                onClick={handleInviteFriends}
              >
                Invite Friends &amp; Earn ₹{summary.rewardAmount}
              </Button>
              <Text fontSize="11px" color={mutedCol} mt={2} textAlign="center">
                ₹{summary.rewardAmount} each is credited when your friend&apos;s 1st order is delivered.
              </Text>
            </Box>
          )}
        </SimpleGrid>

        {/* Apply Friend's Referral Code (only if referral is active and not yet referred) */}
        {!loading && !summary.hasReferrer && summary.referralEnabled !== false && (
          <Box
            as="form"
            onSubmit={handleApplyReferral}
            p={4}
            borderRadius="16px"
            bg={subBg}
            border="1px solid"
            borderColor={borderCol}
          >
            <HStack spacing={2} mb={2}>
              <Icon as={FiTag} color="purple.500" boxSize={4} />
              <Text fontSize="xs" fontWeight="800" color={titleCol}>
                Have a friend&apos;s referral code?
              </Text>
            </HStack>
            <HStack spacing={2}>
              <Input
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. BS7F3A9C)"
                size="sm"
                h="38px"
                borderRadius="12px"
                bg={cardBg}
                borderColor={borderCol}
                fontSize="xs"
                fontWeight="700"
              />
              <Button
                type="submit"
                size="sm"
                h="38px"
                px={4}
                colorScheme="purple"
                borderRadius="12px"
                isLoading={applying}
                isDisabled={!referralInput.trim()}
              >
                Apply
              </Button>
            </HStack>
          </Box>
        )}

        {/* Invited Friends Status */}
        {(loading ||
          summary.referralEnabled !== false ||
          (Array.isArray(summary.invitedFriends) && summary.invitedFriends.length > 0)) && (
          <Box
            p={4}
            borderRadius="18px"
            bg={cardBg}
            border="1px solid"
            borderColor={borderCol}
          >
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" fontWeight="800" color={titleCol}>
                Your Invited Friends ({summary.referredCount})
              </Text>
              <Badge colorScheme="purple" borderRadius="full" px={2.5} py={0.5} fontSize="10px">
                ₹{summary.rewardAmount} / 1st Delivery
              </Badge>
            </HStack>
            {loading ? (
              <VStack spacing={2.5}>
                <Skeleton h="46px" w="full" borderRadius="xl" />
              </VStack>
            ) : !Array.isArray(summary.invitedFriends) || summary.invitedFriends.length === 0 ? (
              <Text fontSize="xs" color={mutedCol} py={3} textAlign="center">
                No friends invited yet. Share your referral code to earn ₹{summary.rewardAmount} when they complete their 1st delivered order!
              </Text>
            ) : (
              <VStack spacing={2.5} align="stretch">
                {summary.invitedFriends.map((friend) => {
                  const isRewarded = friend.status === "rewarded";
                  return (
                    <Flex
                      key={friend.id}
                      align="center"
                      justify="space-between"
                      p={3}
                      borderRadius="12px"
                      bg={subBg}
                      gap={3}
                    >
                      <Box minW={0}>
                        <Text fontSize="xs" fontWeight="700" color={titleCol} noOfLines={1}>
                          {friend.name}
                        </Text>
                        {friend.joinedAt && (
                          <Text fontSize="10px" color={mutedCol}>
                            Joined{" "}
                            {new Date(friend.joinedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </Text>
                        )}
                      </Box>
                      <HStack spacing={2} flexShrink={0}>
                        <Badge
                          colorScheme={isRewarded ? "green" : "purple"}
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="10px"
                        >
                          {isRewarded ? `Rewarded +₹${friend.bonusEarned || summary.rewardAmount}` : "Pending 1st Order"}
                        </Badge>
                      </HStack>
                    </Flex>
                  );
                })}
              </VStack>
            )}
          </Box>
        )}

        {/* Transaction History */}
        <Box
          p={4}
          borderRadius="18px"
          bg={cardBg}
          border="1px solid"
          borderColor={borderCol}
        >
          <Text fontSize="sm" fontWeight="800" color={titleCol} mb={3}>
            Points &amp; Cashback History
          </Text>
          {loading ? (
            <VStack spacing={2.5}>
              <Skeleton h="46px" w="full" borderRadius="xl" />
              <Skeleton h="46px" w="full" borderRadius="xl" />
            </VStack>
          ) : summary.transactions.length === 0 ? (
            <Text fontSize="xs" color={mutedCol} py={4} textAlign="center">
              No wallet transactions yet. Place an order or invite friends to earn cashback!
            </Text>
          ) : (
            <VStack spacing={2.5} align="stretch">
              {summary.transactions.map((tx) => {
                const isCredit = tx.type === "credit";
                return (
                  <Flex
                    key={tx._id}
                    align="center"
                    justify="space-between"
                    p={3}
                    borderRadius="12px"
                    bg={subBg}
                    gap={3}
                  >
                    <HStack spacing={3} minW={0}>
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg={isCredit ? "rgba(16, 185, 129, 0.14)" : "rgba(239, 68, 68, 0.14)"}
                        color={isCredit ? "green.500" : "red.500"}
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={isCredit ? FiArrowDownLeft : FiArrowUpRight} boxSize={4} />
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="xs" fontWeight="700" color={titleCol} noOfLines={1}>
                          {tx.description}
                        </Text>
                        {tx.createdAt && (
                          <Text fontSize="10px" color={mutedCol}>
                            {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </Text>
                        )}
                      </Box>
                    </HStack>
                    <Text
                      fontSize="sm"
                      fontWeight="800"
                      color={isCredit ? "green.500" : "red.500"}
                      flexShrink={0}
                    >
                      {isCredit ? "+" : "-"}
                      {formatINR(tx.amount)}
                    </Text>
                  </Flex>
                );
              })}
            </VStack>
          )}
        </Box>
      </VStack>
    );
  })
);
WalletSection.displayName = "WalletSection";

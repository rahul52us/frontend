"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Image,
  Text,
} from "@chakra-ui/react";
import axios from "axios";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiClock, FiZap } from "react-icons/fi";

type FlashDealTheme = "purple" | "teal" | "sunset" | "midnight";

interface ActiveFlashDeal {
  id: string;
  _id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  discountLabel?: string;
  bannerImageUrl?: string;
  targetUrl: string;
  ctaText: string;
  themeGradient: FlashDealTheme;
  startsAt: string;
  endsAt: string;
}

const THEME_GRADIENTS: Record<FlashDealTheme, string> = {
  purple: "linear-gradient(135deg, #4c1d95 0%, #6d28d9 52%, #7c3aed 100%)",
  teal: "linear-gradient(135deg, #042f2e 0%, #065f68 55%, #0d9488 100%)",
  sunset: "linear-gradient(135deg, #9a3412 0%, #ea580c 55%, #f59e0b 100%)",
  midnight: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)",
};

const formatCountdown = (msRemaining: number) => {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    days,
    hours: pad(hours),
    mins: pad(mins),
    secs: pad(secs),
  };
};

export default function FlashDealsBanner() {
  const router = useRouter();
  const [deals, setDeals] = useState<ActiveFlashDeal[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let cancelled = false;
    axios
      .get("/flash-deals/active")
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data?.data)) {
          setDeals(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const liveDeals = useMemo(
    () =>
      deals.filter((d) => {
        const end = new Date(d.endsAt).getTime();
        return nowMs < end;
      }),
    [deals, nowMs]
  );

  // Live 1-second tick when at least 1 deal is active
  useEffect(() => {
    if (liveDeals.length === 0) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [liveDeals.length]);

  // Auto-advance carousel
  useEffect(() => {
    if (liveDeals.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % liveDeals.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [liveDeals.length, paused]);

  if (liveDeals.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % liveDeals.length;
  const deal = liveDeals[safeIndex];
  const remainingMs = Math.max(0, new Date(deal.endsAt).getTime() - nowMs);
  const countdown = formatCountdown(remainingMs);

  const handleDealClick = () => {
    axios.post(`/flash-deals/${deal.id}/track-click`).catch(() => {});
    const target = deal.targetUrl || "/shops";
    if (/^https?:\/\//i.test(target)) {
      window.open(target, "_blank", "noopener,noreferrer");
    } else {
      router.push(target);
    }
  };

  return (
    <Box
      py={{ base: 2, md: 4 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Box
        position="relative"
        borderRadius={{ base: "18px", md: "24px" }}
        bg={THEME_GRADIENTS[deal.themeGradient || "purple"]}
        color="white"
        px={{ base: 4, sm: 6, md: 8 }}
        py={{ base: 3.5, md: 6 }}
        minH={{ md: "220px", lg: "240px" }}
        display="flex"
        flexDirection="column"
        justifyContent="center"
        overflow="hidden"
        boxShadow="0 14px 32px rgba(15, 23, 42, 0.16)"
        cursor="pointer"
        onClick={handleDealClick}
      >
        {/* Subtle decorative background glow */}
        <Box
          position="absolute"
          top="-60px"
          left="-40px"
          w="260px"
          h="260px"
          borderRadius="full"
          bg="whiteAlpha.100"
          filter="blur(40px)"
          pointerEvents="none"
          zIndex={0}
        />
        <Box
          position="absolute"
          bottom="-80px"
          left="26%"
          w="220px"
          h="220px"
          borderRadius="full"
          bg="whiteAlpha.100"
          filter="blur(45px)"
          pointerEvents="none"
          zIndex={0}
        />

        <Flex
          direction={{ base: "column", md: "row" }}
          align={{ base: "stretch", md: "center" }}
          justify="space-between"
          gap={{ base: 4, md: 6 }}
          position="relative"
          zIndex={2}
        >
          {/* Left Content */}
          <Box flex={1} minW={0} maxW={{ base: "full", md: deal.bannerImageUrl ? "52%" : "full" }}>
            <HStack spacing={2} mb={2.5} flexWrap="wrap">
              <Badge
                bg="whiteAlpha.300"
                color="white"
                borderRadius="full"
                px={3}
                py={1}
                fontSize="10px"
                fontWeight="800"
                letterSpacing="0.06em"
                display="inline-flex"
                alignItems="center"
                gap={1}
              >
                <Icon as={FiZap} boxSize={3} />
                {deal.badgeText || "FLASH DEAL"}
              </Badge>
              {deal.discountLabel && (
                <Badge
                  bg="yellow.400"
                  color="gray.900"
                  borderRadius="full"
                  px={3}
                  py={1}
                  fontSize="10px"
                  fontWeight="900"
                  boxShadow="0 4px 12px rgba(0, 0, 0, 0.2)"
                >
                  {deal.discountLabel}
                </Badge>
              )}
            </HStack>

            <Text
              fontSize={{ base: "xl", sm: "2xl", md: "3xl" }}
              fontWeight="900"
              lineHeight="1.15"
              letterSpacing="-0.02em"
              noOfLines={2}
              textTransform="capitalize"
            >
              {deal.title}
            </Text>

            {deal.subtitle && (
              <Text
                fontSize={{ base: "xs", sm: "sm", md: "md" }}
                color="whiteAlpha.900"
                mt={1.5}
                noOfLines={2}
                fontWeight="500"
              >
                {deal.subtitle}
              </Text>
            )}

            {/* Live Countdown Tiles + CTA */}
            <Flex align="center" gap={{ base: 2.5, md: 4 }} mt={{ base: 3, md: 5 }} flexWrap="wrap">
              {/* Compact pill on mobile, glass tiles on desktop */}
              <HStack
                display={{ base: "flex", md: "none" }}
                spacing={1.5}
                bg="blackAlpha.400"
                px={2.5}
                py={1}
                borderRadius="10px"
                border="1px solid"
                borderColor="whiteAlpha.300"
              >
                <Icon as={FiClock} boxSize={3} color="yellow.300" />
                <Text fontSize="11px" fontWeight="800" letterSpacing="0.4px">
                  {countdown.days > 0 ? `${countdown.days}d : ` : ""}
                  {countdown.hours}h : {countdown.mins}m : {countdown.secs}s
                </Text>
              </HStack>

              <HStack display={{ base: "none", md: "flex" }} spacing={1.5}>
                {[
                  ...(countdown.days > 0 ? [{ val: String(countdown.days), unit: "DAYS" }] : []),
                  { val: countdown.hours, unit: "HRS" },
                  { val: countdown.mins, unit: "MIN" },
                  { val: countdown.secs, unit: "SEC" },
                ].map((slot) => (
                  <Box
                    key={slot.unit}
                    bg="blackAlpha.400"
                    border="1px solid"
                    borderColor="whiteAlpha.300"
                    backdropFilter="blur(8px)"
                    borderRadius="10px"
                    px={2.5}
                    py={1}
                    minW="48px"
                    textAlign="center"
                  >
                    <Text fontSize="sm" fontWeight="900" lineHeight="1.1">
                      {slot.val}
                    </Text>
                    <Text fontSize="9px" fontWeight="700" color="whiteAlpha.800" letterSpacing="0.06em">
                      {slot.unit}
                    </Text>
                  </Box>
                ))}
              </HStack>

              <Button
                size={{ base: "xs", md: "md" }}
                bg="white"
                color="gray.900"
                _hover={{
                  bg: "gray.100",
                  transform: "translateY(-1px)",
                  boxShadow: "0 8px 20px rgba(0,0,0,0.22)",
                }}
                borderRadius="full"
                px={{ base: 4, md: 6 }}
                h={{ base: "28px", md: "40px" }}
                fontSize={{ base: "xs", md: "sm" }}
                fontWeight="800"
                boxShadow="0 4px 14px rgba(0, 0, 0, 0.18)"
                rightIcon={<FiArrowRight />}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDealClick();
                }}
              >
                {deal.ctaText || "Shop Now"}
              </Button>
            </Flex>
          </Box>

          {/* Mobile Full-Bleed Blended Bottom Image */}
          {deal.bannerImageUrl && (
            <Box
              display={{ base: "block", md: "none" }}
              mx={-4}
              mb={-3.5}
              mt={-1}
              h="135px"
              overflow="hidden"
              sx={{
                maskImage: "linear-gradient(to top, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)",
                WebkitMaskImage:
                  "linear-gradient(to top, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)",
              }}
            >
              <Image
                src={deal.bannerImageUrl}
                alt={deal.title}
                w="full"
                h="full"
                objectFit="cover"
                objectPosition="center 22%"
              />
            </Box>
          )}
        </Flex>

        {/* Desktop Full-Bleed Blended Right Image */}
        {deal.bannerImageUrl && (
          <Box
            display={{ base: "none", md: "block" }}
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            w={{ md: "52%", lg: "56%" }}
            zIndex={1}
            pointerEvents="none"
            sx={{
              maskImage: "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage:
                "linear-gradient(to left, rgba(0,0,0,1) 56%, rgba(0,0,0,0) 100%)",
            }}
          >
            <Image
              src={deal.bannerImageUrl}
              alt={deal.title}
              w="full"
              h="full"
              objectFit="cover"
              objectPosition="center 25%"
            />
          </Box>
        )}

        {/* Desktop Full-Bleed Blended Right Image */}
        {deal.bannerImageUrl && (
          <Box
            display={{ base: "none", md: "block" }}
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            w={{ md: "42%", lg: "40%" }}
            zIndex={1}
            pointerEvents="none"
            sx={{
              maskImage: "linear-gradient(to left, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage:
                "linear-gradient(to left, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)",
            }}
          >
            <Image
              src={deal.bannerImageUrl}
              alt={deal.title}
              w="full"
              h="full"
              objectFit="cover"
              objectPosition="center 25%"
            />
          </Box>
        )}

        {/* Carousel Navigation if > 1 deal */}
        {liveDeals.length > 1 && (
          <Flex justify="space-between" align="center" mt={3} pt={2}>
            <HStack spacing={1.5}>
              {liveDeals.map((d, idx) => (
                <Box
                  key={d.id}
                  w={idx === safeIndex ? "20px" : "7px"}
                  h="7px"
                  borderRadius="full"
                  bg={idx === safeIndex ? "white" : "whiteAlpha.500"}
                  transition="all 0.2s ease"
                  cursor="pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                />
              ))}
            </HStack>

            <HStack spacing={1.5}>
              <IconButton
                aria-label="Previous deal"
                icon={<Icon as={FiChevronLeft} />}
                size="xs"
                variant="ghost"
                color="white"
                _hover={{ bg: "whiteAlpha.200" }}
                borderRadius="full"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((prev) => (prev - 1 + liveDeals.length) % liveDeals.length);
                }}
              />
              <IconButton
                aria-label="Next deal"
                icon={<Icon as={FiChevronRight} />}
                size="xs"
                variant="ghost"
                color="white"
                _hover={{ bg: "whiteAlpha.200" }}
                borderRadius="full"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((prev) => (prev + 1) % liveDeals.length);
                }}
              />
            </HStack>
          </Flex>
        )}
      </Box>
    </Box>
  );
}

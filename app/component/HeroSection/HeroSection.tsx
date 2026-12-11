"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
  SimpleGrid,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState, memo } from "react";
import {
  FiArrowRight,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiPercent,
  FiShield,
  FiShoppingBag,
  FiStar,
  FiTag,
  FiTruck,
  FiZap,
} from "react-icons/fi";

const SLIDE_DURATION = 5500; // ms

// Each slide has its own gradient, accent, and visual layout
const heroSlides = [
  {
    id: 1,
    layout: "diagonal",
    icon: FiTag,
    badge: "Maha Local Sale",
    title: "Your Trusted Local Market, Now Online",
    subtitle:
      "Get up to 60% OFF on daily essentials, groceries & fashion delivered directly from stores in your city.",
    ctaText: "Shop Local Deals",
    ctaLink: "/products",
    secondaryCtaText: "Browse Categories",
    secondaryCtaLink: "/categories",
    bgGradient: "linear(to-br, #3B0764, #6D28D9, #EC4899)",
    orbA: "#A855F7",
    orbB: "#FF3269",
    image:
      "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=960&q=75",
    badgeStats: "1,200+ Stores Active",
    rating: "4.9 ★ Local Rating",
  },
  {
    id: 2,
    layout: "card",
    icon: FiShoppingBag,
    badge: "For Local Shop Owners",
    title: "Bring Your Local Shop Online in 2 Minutes",
    subtitle:
      "Reach thousands of customers in your city with 0% setup fee, direct payments & zero middleman commission.",
    ctaText: "Start Selling Free",
    ctaLink: "/register?role=seller",
    secondaryCtaText: "Learn How It Works",
    secondaryCtaLink: "/about-us",
    bgGradient: "linear(to-br, #064E3B, #059669, #34D399)",
    orbA: "#6EE7B7",
    orbB: "#FDE047",
    image:
      "https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=960&q=75",
    badgeStats: "0% Platform Commission",
    rating: "Instant UPI Payouts",
  },
  {
    id: 3,
    layout: "circle",
    icon: FiZap,
    badge: "Express Local Delivery",
    title: "Fresh Arrivals & Trending Neighborhood Styles",
    subtitle:
      "Superfast doorstep delivery in under 2 hours from verified local boutiques, electronics & kirana stores.",
    ctaText: "Explore New Arrivals",
    ctaLink: "/products",
    secondaryCtaText: "View Today's Offers",
    secondaryCtaLink: "/deals",
    bgGradient: "linear(to-br, #4C1D95, #7C3AED, #EC4899)",
    orbA: "#F0ABFC",
    orbB: "#FB7185",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
    badgeStats: "Under 2-Hour Delivery",
    rating: "100% Verified Stores",
  },
];

const trustFeatures = [
  { icon: FiCheckCircle, title: "Verified Local Shops", desc: "100% genuine neighborhood stores" },
  { icon: FiTruck, title: "Fast Local Delivery", desc: "Doorstep dispatch in under 2 hours" },
  { icon: FiPercent, title: "Original Shop Rates", desc: "0% middleman price markups" },
  { icon: FiShield, title: "Safe Payments & COD", desc: "Pay via UPI, Cards or Cash" },
];

const heroFadeUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`;
const heroSlideFade = keyframes`
  from { opacity: 0; transform: scale(1.025); }
  to { opacity: 1; transform: scale(1); }
`;
const heroKenBurns = keyframes`
  from { transform: scale(1.14); }
  to { transform: scale(1); }
`;
const heroCardTiltIn = keyframes`
  from { opacity: 0; transform: translateX(40px) rotate(9deg); }
  to { opacity: 1; transform: translateX(0) rotate(4deg); }
`;
const heroCirclePopIn = keyframes`
  from { opacity: 0; transform: scale(0.75); }
  to { opacity: 1; transform: scale(1); }
`;
const fillProgress = keyframes`
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
`;

// Indicator pill with GPU-composited CSS progress fill (0 React re-renders per frame)
const ProgressPill = memo(({
  index,
  active,
  paused,
  onSelectIndex,
  onComplete,
}: {
  index: number;
  active: boolean;
  paused: boolean;
  onSelectIndex: (_idx: number) => void;
  onComplete: () => void;
}) => {
  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active || paused) return;
    const timer = setTimeout(() => {
      completeRef.current();
    }, SLIDE_DURATION);
    return () => clearTimeout(timer);
  }, [active, paused]);

  return (
    <Box
      as="button"
      type="button"
      aria-label={`Go to slide ${index + 1}`}
      onClick={() => onSelectIndex(index)}
      position="relative"
      overflow="hidden"
      h="6px"
      w={active ? "34px" : "8px"}
      rounded="full"
      bg="whiteAlpha.500"
      transition="width 0.4s cubic-bezier(0.22, 1, 0.36, 1)"
    >
      {active && (
        <Box
          position="absolute"
          inset={0}
          bg="white"
          rounded="full"
          transformOrigin="left center"
          animation={`${fillProgress} ${SLIDE_DURATION}ms linear forwards`}
          style={{ animationPlayState: paused ? "paused" : "running" }}
        />
      )}
    </Box>
  );
});
ProgressPill.displayName = "ProgressPill";

// Glass chip
const GlassChip = memo(({ children, ...props }: any) => (
  <Box
    position="absolute"
    zIndex={3}
    bg="blackAlpha.500"
    backdropFilter="blur(10px)"
    border="1px solid"
    borderColor="whiteAlpha.300"
    px={3.5}
    py={1.5}
    rounded="full"
    {...props}
  >
    {children}
  </Box>
));
GlassChip.displayName = "GlassChip";

// One slide: gradient + orbs + text + layout-specific visual
const Slide = memo(({ slide, onNavigate }: { slide: (typeof heroSlides)[0]; onNavigate: (_link: string) => void }) => {
  const kenBurnsAnim = `${heroKenBurns} ${SLIDE_DURATION + 1500}ms ease-out forwards`;

  const renderVisual = () => {
    if (slide.layout === "diagonal") {
      return (
        <Box
          position="absolute"
          right="0"
          top="0"
          bottom="0"
          w={{ base: "45%", sm: "46%", md: "52%" }}
          zIndex={1}
          overflow="hidden"
          clipPath={{
            base: "polygon(18% 0, 100% 0, 100% 100%, 0% 100%)",
            md: "polygon(15% 0, 100% 0, 100% 100%, 0% 100%)",
          }}
        >
          <Box w="full" h="full" animation={kenBurnsAnim} willChange="transform">
            <Image
              src={slide.image}
              alt={slide.title}
              w="full"
              h="full"
              objectFit="cover"
              loading="eager"
              decoding="async"
            />
          </Box>
          <Box
            position="absolute"
            inset="0"
            bgGradient="linear(to-r, blackAlpha.500, transparent)"
            display={{ base: "block", md: "none" }}
          />
        </Box>
      );
    }

    if (slide.layout === "card") {
      return (
        <Flex
          position="absolute"
          right="0"
          top="0"
          bottom="0"
          w={{ base: "42%", sm: "42%", md: "46%" }}
          align="center"
          justify="center"
          zIndex={1}
          pr={{ base: 2, md: 8 }}
        >
          <Box
            animation={`${heroCardTiltIn} 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both`}
            w={{ base: "92%", md: "78%" }}
            h={{ base: "72%", md: "80%" }}
            rounded="2xl"
            overflow="hidden"
            border="4px solid"
            borderColor="whiteAlpha.700"
            boxShadow="0 20px 45px rgba(0,0,0,0.35)"
          >
            <Box w="full" h="full" animation={kenBurnsAnim} willChange="transform">
              <Image
                src={slide.image}
                alt={slide.title}
                w="full"
                h="full"
                objectFit="cover"
                loading="eager"
                decoding="async"
              />
            </Box>
          </Box>
          {/* Back card for depth */}
          <Box
            position="absolute"
            w={{ base: "80%", md: "70%" }}
            h={{ base: "66%", md: "74%" }}
            rounded="2xl"
            bg="whiteAlpha.300"
            transform="rotate(-6deg)"
            zIndex={-1}
            mr={{ base: 2, md: 8 }}
          />
        </Flex>
      );
    }

    // circle
    return (
      <Flex
        position="absolute"
        right="0"
        top="0"
        bottom="0"
        w={{ base: "42%", sm: "42%", md: "46%" }}
        align="center"
        justify="center"
        zIndex={1}
        pr={{ base: 2, md: 8 }}
      >
        <Box position="relative" h={{ base: "74%", md: "86%" }} sx={{ aspectRatio: "1 / 1" }}>
          <Box
            position="absolute"
            inset={{ base: "-6px", md: "-12px" }}
            rounded="full"
            border="2px dashed"
            borderColor="whiteAlpha.500"
          />
          <Box
            animation={`${heroCirclePopIn} 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both`}
            w="full"
            h="full"
            rounded="full"
            overflow="hidden"
            border="5px solid"
            borderColor="whiteAlpha.600"
            boxShadow="0 20px 45px rgba(0,0,0,0.35)"
          >
            <Box w="full" h="full" animation={kenBurnsAnim} willChange="transform">
              <Image
                src={slide.image}
                alt={slide.title}
                w="full"
                h="full"
                objectFit="cover"
                loading="eager"
                decoding="async"
              />
            </Box>
          </Box>
        </Box>
      </Flex>
    );
  };

  return (
    <Box
      position="absolute"
      inset="0"
      bgGradient={slide.bgGradient}
      overflow="hidden"
      animation={`${heroSlideFade} 0.55s cubic-bezier(0.22, 1, 0.36, 1)`}
    >
      {/* Dot pattern */}
      <Box
        position="absolute"
        inset="0"
        opacity={0.14}
        backgroundImage="radial-gradient(white 1px, transparent 1px)"
        backgroundSize="18px 18px"
      />

      {/* Ambient glow orbs via radial gradient (zero GPU Gaussian blur pass) */}
      <Box
        position="absolute"
        top="-70px"
        left="-50px"
        w={{ base: "220px", md: "340px" }}
        h={{ base: "220px", md: "340px" }}
        rounded="full"
        backgroundImage={`radial-gradient(circle, ${slide.orbA}59 0%, transparent 70%)`}
        pointerEvents="none"
      />
      <Box
        position="absolute"
        bottom="-80px"
        right="25%"
        w={{ base: "200px", md: "310px" }}
        h={{ base: "200px", md: "310px" }}
        rounded="full"
        backgroundImage={`radial-gradient(circle, ${slide.orbB}4D 0%, transparent 70%)`}
        pointerEvents="none"
      />

      <Flex
        h="full"
        align="center"
        px={{ base: 4, sm: 8, md: 12 }}
        py={{ base: 4, md: 6 }}
        position="relative"
      >
        {/* Text */}
        <VStack
          align="flex-start"
          spacing={{ base: 2, sm: 3, md: 4 }}
          maxW={{ base: "62%", sm: "58%", md: "52%", lg: "50%" }}
          zIndex={2}
          color="white"
        >
          <Box animation={`${heroFadeUp} 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both`}>
            <Badge
              display="inline-flex"
              alignItems="center"
              gap={1.5}
              bg="whiteAlpha.250"
              color="white"
              backdropFilter="blur(8px)"
              px={3}
              py={1}
              rounded="full"
              fontSize={{ base: "10px", sm: "11px", md: "xs" }}
              fontWeight="700"
              textTransform="none"
              border="1px solid"
              borderColor="whiteAlpha.300"
            >
              <Icon as={slide.icon} boxSize={3} />
              {slide.badge}
            </Badge>
          </Box>

          <Box animation={`${heroFadeUp} 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.13s both`}>
            <Heading
              as="h1"
              fontSize={{ base: "19px", sm: "24px", md: "32px", lg: "40px" }}
              fontWeight="800"
              lineHeight="1.15"
              letterSpacing="-0.02em"
              noOfLines={{ base: 3, md: 3 }}
            >
              {slide.title}
            </Heading>
          </Box>

          <Box animation={`${heroFadeUp} 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both`}>
            <Text
              fontSize={{ base: "11px", sm: "xs", md: "sm" }}
              color="whiteAlpha.900"
              noOfLines={{ base: 2, sm: 3 }}
              lineHeight="1.5"
            >
              {slide.subtitle}
            </Text>
          </Box>

          <Box animation={`${heroFadeUp} 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.27s both`}>
            <HStack spacing={{ base: 2, md: 3 }} pt={{ base: 0.5, md: 1 }}>
              <Button
                size={{ base: "xs", sm: "sm", md: "md" }}
                bg="white"
                color="gray.900"
                fontWeight="700"
                rounded="full"
                px={{ base: 3.5, sm: 5, md: 6 }}
                rightIcon={<FiArrowRight />}
                boxShadow="0 8px 20px rgba(0,0,0,0.2)"
                _hover={{ bg: "gray.100", transform: "translateY(-2px)", boxShadow: "0 12px 26px rgba(0,0,0,0.25)" }}
                _active={{ transform: "scale(0.97)" }}
                transition="all 0.2s ease"
                onClick={() => onNavigate(slide.ctaLink)}
              >
                {slide.ctaText}
              </Button>

              <Button
                display={{ base: "none", sm: "inline-flex" }}
                size={{ base: "xs", sm: "sm", md: "md" }}
                bg="whiteAlpha.200"
                color="white"
                fontWeight="600"
                rounded="full"
                px={{ base: 3, sm: 4, md: 5 }}
                backdropFilter="blur(6px)"
                border="1px solid"
                borderColor="whiteAlpha.400"
                _hover={{ bg: "whiteAlpha.300", transform: "translateY(-2px)" }}
                _active={{ transform: "scale(0.97)" }}
                transition="all 0.2s ease"
                onClick={() => onNavigate(slide.secondaryCtaLink)}
              >
                {slide.secondaryCtaText}
              </Button>
            </HStack>
          </Box>

          <Box animation={`${heroFadeUp} 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.34s both`} display={{ base: "none", md: "block" }}>
            <HStack spacing={4} pt={1} fontSize="xs" color="whiteAlpha.900">
              <HStack spacing={1}>
                <Icon as={FiTruck} boxSize={3.5} />
                <Text fontWeight="600">Local Express Dispatch</Text>
              </HStack>
              <Text opacity={0.6}>•</Text>
              <HStack spacing={1}>
                <Icon as={FiPercent} boxSize={3.5} />
                <Text fontWeight="600">Direct Shop Rates</Text>
              </HStack>
              <Text opacity={0.6}>•</Text>
              <HStack spacing={1}>
                <Icon as={FiShield} boxSize={3.5} />
                <Text fontWeight="600">Verified Sellers</Text>
              </HStack>
            </HStack>
          </Box>
        </VStack>

        {/* Visual */}
        {renderVisual()}

        {/* Floating chips */}
        <GlassChip display={{ base: "none", md: "block" }} top={6} right={8}>
          <HStack spacing={2}>
            <Box w="8px" h="8px" rounded="full" bg="green.400" boxShadow="0 0 0 3px rgba(74,222,128,0.35)" />
            <Text fontSize="xs" fontWeight="700" color="white">
              {slide.badgeStats}
            </Text>
          </HStack>
        </GlassChip>

        <GlassChip display={{ base: "none", lg: "block" }} bottom={10} right={10}>
          <HStack spacing={1.5}>
            <Icon as={FiStar} color="yellow.300" boxSize={3.5} />
            <Text fontSize="xs" fontWeight="700" color="white">
              {slide.rating}
            </Text>
          </HStack>
        </GlassChip>
      </Flex>
    </Box>
  );
});
Slide.displayName = "Slide";

const HeroSection = () => {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const ribbonBg = useColorModeValue("orange.50", "rgba(249, 115, 22, 0.12)");
  const ribbonBorder = useColorModeValue("orange.200", "rgba(249, 115, 22, 0.3)");
  const ribbonText = useColorModeValue("gray.800", "gray.200");

  const nextSlide = useCallback(
    () => setCurrentSlide((prev) => (prev + 1) % heroSlides.length),
    []
  );
  const prevSlide = useCallback(
    () => setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length),
    []
  );

  const handleNavigate = useCallback(
    (link: string) => {
      router.push(link);
    },
    [router]
  );

  const activeSlide = heroSlides[currentSlide];
  const touchStartXRef = useRef<number | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      setIsPaused(false);
      const startX = touchStartXRef.current;
      touchStartXRef.current = null;
      if (startX === null) return;
      const endX = e.changedTouches[0]?.clientX;
      if (typeof endX !== "number") return;
      const deltaX = endX - startX;
      if (deltaX < -45) nextSlide();
      else if (deltaX > 45) prevSlide();
    },
    [nextSlide, prevSlide]
  );

  const handlePause = useCallback(() => setIsPaused(true), []);
  const handleResume = useCallback(() => setIsPaused(false), []);

  return (
    <Box bg="transparent" py={{ base: 4, md: 6 }}>
      {/* HERO BANNER */}
      <Box
        position="relative"
        rounded="2xl"
        overflow="hidden"
        h={{ base: "185px", sm: "245px", md: "300px", lg: "320px" }}
        boxShadow="0 10px 30px rgba(0,0,0,0.12)"
        bg="gray.900"
        style={{ touchAction: "pan-y" }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={handlePause}
        onMouseLeave={handleResume}
      >
        <Slide
          key={activeSlide.id}
          slide={activeSlide}
          onNavigate={handleNavigate}
        />

        {/* Prev / Next */}
        <IconButton
          display={{ base: "none", md: "flex" }}
          aria-label="Previous slide"
          icon={<FiChevronLeft size={20} />}
          position="absolute"
          left={4}
          top="50%"
          transform="translateY(-50%)"
          size="sm"
          rounded="full"
          bg="blackAlpha.400"
          color="white"
          backdropFilter="blur(6px)"
          _hover={{ bg: "blackAlpha.700", transform: "translateY(-50%) scale(1.1)" }}
          _active={{ transform: "translateY(-50%) scale(0.95)" }}
          transition="all 0.2s ease"
          onClick={prevSlide}
          zIndex={5}
        />
        <IconButton
          display={{ base: "none", md: "flex" }}
          aria-label="Next slide"
          icon={<FiChevronRight size={20} />}
          position="absolute"
          right={4}
          top="50%"
          transform="translateY(-50%)"
          size="sm"
          rounded="full"
          bg="blackAlpha.400"
          color="white"
          backdropFilter="blur(6px)"
          _hover={{ bg: "blackAlpha.700", transform: "translateY(-50%) scale(1.1)" }}
          _active={{ transform: "translateY(-50%) scale(0.95)" }}
          transition="all 0.2s ease"
          onClick={nextSlide}
          zIndex={5}
        />

        {/* Progress pills */}
        <HStack
          position="absolute"
          bottom={3}
          left="50%"
          transform="translateX(-50%)"
          spacing={2}
          zIndex={5}
        >
          {heroSlides.map((s, idx) => (
            <ProgressPill
              key={s.id}
              index={idx}
              active={currentSlide === idx}
              paused={isPaused || isTabHidden}
              onSelectIndex={setCurrentSlide}
              onComplete={nextSlide}
            />
          ))}
        </HStack>
      </Box>

      {/* SELLER RIBBON (Desktop only to keep mobile shopping uncluttered) */}
      <Flex
        display={{ base: "none", md: "flex" }}
        mt={{ base: 2.5, md: 3.5 }}
        bg={ribbonBg}
        border="1px solid"
        borderColor={ribbonBorder}
        rounded="xl"
        px={{ base: 3, md: 4 }}
        py={2}
        align="center"
        justify="space-between"
        gap={2}
      >
        <HStack spacing={2} minW={0}>
          <Badge colorScheme="orange" fontSize="9px" rounded="md" px={1.5} flexShrink={0}>
            SELLER HUB
          </Badge>
          <Text
            fontSize={{ base: "11px", sm: "xs" }}
            fontWeight="600"
            color={ribbonText}
            noOfLines={1}
          >
            Own a local shop or business? Reach thousands of customers in your city with 0% setup fee.
          </Text>
        </HStack>
        <Button
          size="xs"
          colorScheme="orange"
          rounded="lg"
          px={3}
          flexShrink={0}
          rightIcon={<FiArrowRight size={11} />}
          _hover={{ transform: "translateY(-1px)" }}
          _active={{ transform: "scale(0.97)" }}
          transition="all 0.2s ease"
          onClick={() => handleNavigate("/register?role=seller")}
        >
          Start Selling Free
        </Button>
      </Flex>

      {/* TRUST STRIP */}
      <Box
        mt={{ base: 2.5, md: 3.5 }}
        bg="var(--color-surface)"
        rounded="2xl"
        border="1px solid"
        borderColor="var(--color-border)"
        p={{ base: 3, md: 3.5 }}
        boxShadow="xs"
      >
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 2.5, md: 4 }}>
          {trustFeatures.map((item) => (
            <Box
              key={item.title}
              transition="transform 0.2s ease"
              _hover={{ transform: "translateY(-2px)" }}
            >
              <HStack
                spacing={3}
                align="center"
                justify={{ base: "flex-start", md: "center" }}
              >
                <Flex
                  w={{ base: "32px", md: "36px" }}
                  h={{ base: "32px", md: "36px" }}
                  rounded="xl"
                  bg="var(--color-surface-hover)"
                  color="var(--color-primary)"
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={item.icon} boxSize={4} />
                </Flex>
                <Box minW={0}>
                  <Text
                    fontSize={{ base: "11px", md: "xs" }}
                    fontWeight="700"
                    color="var(--color-text)"
                    noOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <Text
                    fontSize="10px"
                    color="var(--color-text-muted)"
                    noOfLines={1}
                    display={{ base: "none", sm: "block" }}
                  >
                    {item.desc}
                  </Text>
                </Box>
              </HStack>
            </Box>
          ))}
        </SimpleGrid>
      </Box>
    </Box>
  );
};

export default memo(HeroSection);

import {
  Box,
  Flex,
  HStack,
  Stack,
  Heading,
  Text,
  Icon,
  Input,
  Button,
//   keyframes,
  usePrefersReducedMotion,
} from "@chakra-ui/react";
import { FiMail, FiZap, FiMapPin, FiTag } from "react-icons/fi";

const perks = [
  { icon: FiZap, label: "Flash sales" },
  { icon: FiMapPin, label: "Local stores" },
  { icon: FiTag, label: "New arrivals" },
];

const NewsletterBanner = ({ email, setEmail, handleSubscribe, isSubscribing }: any) => {
  return (
    <Box
      position="relative"
      overflow="hidden"
      bg="var(--color-surface)"
      border="1px solid"
      borderColor="var(--color-border)"
      borderRadius="2xl"
      px={{ base: 4, sm: 6, md: 8 }}
      py={{ base: 5, md: 6 }}
      mb={{ base: 6, md: 8 }}
      boxShadow="sm"
    >
      {/* decorative ambient orbs */}
      <Box
        position="absolute"
        top="-40px"
        right="-30px"
        w="140px"
        h="140px"
        borderRadius="full"
        bg="blue.400"
        opacity={0.18}
        filter="blur(35px)"
        pointerEvents="none"
      />
      <Box
        position="absolute"
        bottom="-50px"
        left="-20px"
        w="120px"
        h="120px"
        borderRadius="full"
        bg="purple.400"
        opacity={0.14}
        filter="blur(32px)"
        pointerEvents="none"
      />

      <Flex
        position="relative"
        zIndex={1}
        direction={{ base: "column", lg: "row" }}
        align={{ base: "stretch", lg: "center" }}
        justify="space-between"
        gap={{ base: 4, lg: 10 }}
      >
        {/* left: copy */}
        <Box flex="1">
          <HStack spacing={2} mb={2}>
            <Flex
              w="26px"
              h="26px"
              align="center"
              justify="center"
              borderRadius="full"
              bg="rgba(37, 99, 235, 0.14)"
            >
              <Icon as={FiMail} color="#2563EB" boxSize={3.5} />
            </Flex>
            <Text
              fontSize="10px"
              fontWeight="800"
              textTransform="uppercase"
              letterSpacing="widest"
              color="#2563EB"
            >
              Stay Updated
            </Text>
          </HStack>

          <Heading
            as="h3"
            fontSize={{ base: "lg", md: "xl", lg: "2xl" }}
            fontWeight="800"
            lineHeight="1.25"
            color="var(--color-text)"
          >
            Get Exclusive Local Deals &{" "}
            <Box
              as="span"
              bgGradient="linear(to-r, #2563EB, #60A5FA)"
              bgClip="text"
            >
              Fresh Store Offers
            </Box>
          </Heading>

          <Text fontSize="sm" color="var(--color-text-muted)" mt={1.5}>
            Subscribe for flash sale alerts and neighborhood store offers.
          </Text>

          {/* perk chips */}
          <HStack spacing={2} mt={3} flexWrap="wrap" rowGap={2}>
            {perks.map((perk) => (
              <HStack
                key={perk.label}
                spacing={1.5}
                px={2.5}
                py={1}
                bg="var(--color-surface-hover)"
                border="1px solid"
                borderColor="var(--color-border)"
                borderRadius="full"
                fontSize="11px"
                fontWeight="600"
                color="var(--color-text)"
              >
                <Icon as={perk.icon} color="#2563EB" boxSize={3} />
                <Text>{perk.label}</Text>
              </HStack>
            ))}
          </HStack>
        </Box>

        {/* right: form */}
        <Box
          as="form"
          onSubmit={handleSubscribe}
          w={{ base: "full", lg: "420px" }}
          flexShrink={0}
        >
          <Stack direction={{ base: "column", sm: "row" }} spacing={{ base: 2.5, sm: 2 }}>
            <Input
              type="email"
              required
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              bg="var(--color-surface-hover)"
              border="1px solid"
              borderColor="var(--color-border)"
              color="var(--color-text)"
              fontSize="sm"
              borderRadius="full"
              h="46px"
              px={5}
              _placeholder={{ color: "var(--color-text-muted)" }}
              _hover={{ borderColor: "#2563EB" }}
              _focus={{
                borderColor: "#2563EB",
                boxShadow: "0 0 0 2px rgba(37, 99, 235, 0.25)",
              }}
              transition="all 0.2s"
            />
            <Button
              type="submit"
              h="46px"
              px={7}
              w={{ base: "full", sm: "auto" }}
              flexShrink={0}
              color="white"
              fontWeight="700"
              fontSize="sm"
              borderRadius="full"
              bgGradient="linear(to-r, #2563EB, #4F46E5)"
              isLoading={isSubscribing}
              loadingText="Subscribing"
              transition="all 0.2s ease"
              _hover={{
                bgGradient: "linear(to-r, #1D4ED8, #4338CA)",
                transform: "translateY(-1px)",
              }}
              _active={{ transform: "translateY(0) scale(0.97)" }}
            >
              Subscribe
            </Button>
          </Stack>

          <Text fontSize="11px" color="var(--color-text-muted)" mt={2} textAlign={{ base: "center", lg: "left" }}>
            No spam. Unsubscribe anytime.
          </Text>
        </Box>
      </Flex>
    </Box>
  );
};

export default NewsletterBanner;
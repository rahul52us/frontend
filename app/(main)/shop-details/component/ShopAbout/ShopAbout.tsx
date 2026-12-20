"use client";

import {
  Box,
  Circle,
  Flex,
  Heading,
  HStack,
  Icon,
  SimpleGrid,
  Tag,
  TagLabel,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import React, { memo } from "react";
import { FiCheckCircle, FiMapPin, FiRefreshCw, FiShoppingBag } from "react-icons/fi";

type ShopAboutProps = {
  shopData: {
    about?: string;
    description?: string;
    tags?: string[];
    name?: string;
    categories?: any[];
    location?: {
      city?: string;
      state?: string;
      address?: string;
    };
    returnPolicy?: string;
    paymentMethods?: string[];
  };
};

const ShopAbout: React.FC<ShopAboutProps> = memo(({ shopData }) => {
  const cardBg = useColorModeValue("white", "gray.850");
  const borderColor = useColorModeValue("gray.200", "gray.750");
  const textPrimary = useColorModeValue("gray.900", "white");
  const textMuted = useColorModeValue("gray.600", "gray.400");
  const tagBg = useColorModeValue("blue.50", "whiteAlpha.200");
  const tagColor = useColorModeValue("blue.600", "blue.300");
  const iconBg = useColorModeValue("purple.50", "whiteAlpha.200");
  const iconColor = useColorModeValue("purple.600", "purple.300");
  const infoCardBg = useColorModeValue("gray.50", "whiteAlpha.50");

  const categoryNames = Array.isArray(shopData?.categories)
    ? shopData.categories
        .map((c: any) => (typeof c === "string" ? c : c?.name))
        .filter(Boolean)
    : [];
  const cityState = [shopData?.location?.city, shopData?.location?.state]
    .filter(Boolean)
    .join(", ");

  const rawAbout =
    (typeof shopData?.about === "string" && shopData.about.trim()) ||
    (typeof shopData?.description === "string" && shopData.description.trim()) ||
    "";

  const aboutText =
    rawAbout ||
    `${shopData?.name || "This verified local store"}${
      cityState ? ` serves customers in ${cityState}` : ""
    }${
      categoryNames.length > 0
        ? ` across ${categoryNames.slice(0, 3).join(", ")}`
        : ""
    }. Explore verified products and follow the shop for new arrivals.`;

  return (
    <Box
      bg={cardBg}
      borderRadius="2xl"
      p={{ base: 5, md: 6 }}
      boxShadow="0 4px 20px -2px rgba(0, 0, 0, 0.04)"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack align="stretch" spacing={4}>
        <Flex align="center" gap={3}>
          <Circle size="40px" bg={iconBg} color={iconColor} flexShrink={0}>
            <Icon as={FiShoppingBag} boxSize="18px" />
          </Circle>
          <Box>
            <Heading
              as="h2"
              fontSize={{ base: "lg", md: "xl" }}
              fontWeight="800"
              color={textPrimary}
              letterSpacing="-0.02em"
            >
              Our story
            </Heading>
            <Text fontSize="xs" color={textMuted}>
              Verified local seller details
            </Text>
          </Box>
        </Flex>

        <Text
          color={textMuted}
          fontSize={{ base: "sm", md: "md" }}
          lineHeight="tall"
          whiteSpace="pre-line"
        >
          {aboutText}
        </Text>

        {(cityState || categoryNames.length > 0 || shopData?.returnPolicy) && (
          <SimpleGrid
            columns={{ base: 1, sm: 2, md: shopData?.returnPolicy ? 3 : 2 }}
            spacing={3}
            pt={1}
          >
            {cityState && (
              <HStack p={3} borderRadius="xl" bg={infoCardBg} spacing={2.5}>
                <Icon as={FiMapPin} color={iconColor} boxSize={4} flexShrink={0} />
                <Box minW={0}>
                  <Text fontSize="10px" fontWeight="700" color={textMuted} textTransform="uppercase">
                    Location
                  </Text>
                  <Text fontSize="xs" fontWeight="700" color={textPrimary} noOfLines={1}>
                    {cityState}
                  </Text>
                </Box>
              </HStack>
            )}
            {categoryNames.length > 0 && (
              <HStack p={3} borderRadius="xl" bg={infoCardBg} spacing={2.5}>
                <Icon as={FiCheckCircle} color="green.500" boxSize={4} flexShrink={0} />
                <Box minW={0}>
                  <Text fontSize="10px" fontWeight="700" color={textMuted} textTransform="uppercase">
                    Specialties
                  </Text>
                  <Text fontSize="xs" fontWeight="700" color={textPrimary} noOfLines={1}>
                    {categoryNames.slice(0, 2).join(", ")}
                  </Text>
                </Box>
              </HStack>
            )}
            {shopData?.returnPolicy && (
              <HStack p={3} borderRadius="xl" bg={infoCardBg} spacing={2.5}>
                <Icon as={FiRefreshCw} color={iconColor} boxSize={4} flexShrink={0} />
                <Box minW={0}>
                  <Text fontSize="10px" fontWeight="700" color={textMuted} textTransform="uppercase">
                    Return Policy
                  </Text>
                  <Text fontSize="xs" fontWeight="700" color={textPrimary} noOfLines={1}>
                    {shopData.returnPolicy}
                  </Text>
                </Box>
              </HStack>
            )}
          </SimpleGrid>
        )}

        {shopData?.tags && shopData.tags.length > 0 && (
          <HStack spacing={2} flexWrap="wrap" pt={1}>
            {shopData.tags.map((tag: string, idx: number) => (
              <Tag
                key={`${tag}-${idx}`}
                size="md"
                borderRadius="full"
                variant="subtle"
                bg={tagBg}
                color={tagColor}
                fontWeight="semibold"
                px={3}
                py={1}
                fontSize="xs"
              >
                <TagLabel>{tag}</TagLabel>
              </Tag>
            ))}
          </HStack>
        )}
      </VStack>
    </Box>
  );
});

ShopAbout.displayName = "ShopAbout";

export default ShopAbout;

"use client";

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Image,
  Link,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import React from "react";
import { FiArrowRight } from "react-icons/fi";
import { footerData } from "./footerData";

interface BrandColumnProps {
  socialLinks: Array<{ icon: any; name: string; url: string }>;
}

export const BrandColumn: React.FC<BrandColumnProps> = ({ socialLinks }) => {
  const router = useRouter();
  const subtleBg = useColorModeValue("#F8FAFC", "gray.900");
  const textColor = useColorModeValue("gray.600", "gray.400");
  const headingColor = useColorModeValue("gray.900", "white");
  const accentColor = "var(--color-primary)";
  const borderColor = useColorModeValue("gray.200", "gray.800");
  const mutedText = useColorModeValue("gray.500", "gray.400");

  return (
    <VStack align="flex-start" spacing={3.5}>
      <HStack justify="space-between" w="full" align="center">
        <HStack spacing={2.5} align="center">
          <Image
            src="/images/business-sahayata-logo.svg"
            alt="Business Sahayata"
            w="38px"
            h="38px"
            objectFit="contain"
          />
          <Box>
            <Heading
              as="h3"
              fontSize={{ base: "md", md: "lg" }}
              fontWeight="800"
              color={headingColor}
              letterSpacing="tight"
              lineHeight="1.15"
            >
              {footerData.companyInfo.name}
            </Heading>
            <Text fontSize="11px" color={mutedText} fontWeight="500">
              {footerData.companyInfo.tagline}
            </Text>
          </Box>
        </HStack>

        {/* Mobile Social Icons */}
        <HStack spacing={1.5} display={{ base: "flex", lg: "none" }}>
          {socialLinks.map((social) => (
            <Link
              key={social.name}
              href={social.url}
              isExternal
              aria-label={social.name}
            >
              <Flex
                w="30px"
                h="30px"
                align="center"
                justify="center"
                borderRadius="lg"
                bg={subtleBg}
                border="1px solid"
                borderColor={borderColor}
                color={mutedText}
                _hover={{ color: accentColor, borderColor: accentColor }}
              >
                <social.icon size={13} />
              </Flex>
            </Link>
          ))}
        </HStack>
      </HStack>

      <Text fontSize="xs" lineHeight="1.6" color={textColor} maxW="320px">
        India&apos;s hyperlocal marketplace connecting customers directly with
        verified neighborhood stores at original shop rates.
      </Text>

      {/* Seller Onboarding CTA */}
      <Button
        size="sm"
        h="36px"
        px={4}
        borderRadius="full"
        bg={accentColor}
        color="white"
        fontSize="xs"
        fontWeight="700"
        rightIcon={<FiArrowRight />}
        onClick={() => router.push("/register?role=seller")}
        _hover={{ opacity: 0.9, transform: "translateY(-1px)" }}
        transition="all 0.2s ease"
      >
        Start Selling Free
      </Button>

      {/* Desktop Social Icons */}
      <HStack spacing={2} pt={1} display={{ base: "none", lg: "flex" }}>
        {socialLinks.map((social) => (
          <Link
            key={social.name}
            href={social.url}
            isExternal
            aria-label={social.name}
          >
            <Flex
              w="30px"
              h="30px"
              align="center"
              justify="center"
              borderRadius="lg"
              bg={subtleBg}
              border="1px solid"
              borderColor={borderColor}
              color={mutedText}
              transition="all 0.2s"
              _hover={{
                bg: "blue.600",
                color: "white",
                transform: "translateY(-2px)",
                borderColor: "blue.600",
              }}
            >
              <social.icon size={13} />
            </Flex>
          </Link>
        ))}
      </HStack>
    </VStack>
  );
};

export default React.memo(BrandColumn);


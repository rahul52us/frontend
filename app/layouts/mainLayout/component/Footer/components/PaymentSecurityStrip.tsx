"use client";

import {
  Badge,
  Flex,
  HStack,
  Icon,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import React from "react";
import { FaAmazonPay, FaCcMastercard, FaCcVisa } from "react-icons/fa";
import { FiCheckCircle, FiShield } from "react-icons/fi";
import { SiGooglepay, SiPhonepe } from "react-icons/si";

const paymentMethods = [
  { name: "UPI", icon: FaAmazonPay, color: "#10B981" },
  { name: "GPay", icon: SiGooglepay, color: "#4285F4" },
  { name: "PhonePe", icon: SiPhonepe, color: "#7C3AED" },
  { name: "Visa", icon: FaCcVisa, color: "#2563EB" },
  { name: "Mastercard", icon: FaCcMastercard, color: "#EA580C" },
  { name: "Cash on Delivery", icon: FiCheckCircle, color: "#F59E0B" },
];

export const PaymentSecurityStrip: React.FC = () => {
  const subtleBg = useColorModeValue("#F8FAFC", "rgba(15, 23, 42, 0.7)");
  const cardBg = useColorModeValue("white", "whiteAlpha.100");
  const textColor = useColorModeValue("gray.700", "gray.200");
  const headingColor = useColorModeValue("gray.900", "white");
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.150");
  const secureBg = useColorModeValue("rgba(16, 185, 129, 0.1)", "rgba(16, 185, 129, 0.14)");
  const secureColor = useColorModeValue("green.700", "#34D399");

  return (
    <Flex
      bg={subtleBg}
      borderRadius="2xl"
      px={{ base: 3.5, md: 5 }}
      pr={{ base: 3.5, md: 20 }}
      py={3}
      mb={4}
      direction={{ base: "column", md: "row" }}
      align="center"
      justify="space-between"
      gap={3}
      border="1px solid"
      borderColor={borderColor}
    >
      <HStack
        spacing={2}
        overflowX="auto"
        w={{ base: "full", md: "auto" }}
        sx={{
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        <Text
          fontSize="11px"
          fontWeight="700"
          color={headingColor}
          whiteSpace="nowrap"
          mr={1}
        >
          Accepted Payments
        </Text>
        {paymentMethods.map((method) => (
          <Badge
            key={method.name}
            bg={cardBg}
            color={textColor}
            border="1px solid"
            borderColor={borderColor}
            px={2.5}
            py={1}
            borderRadius="lg"
            fontSize="10.5px"
            fontWeight="600"
            display="flex"
            alignItems="center"
            gap={1.5}
            flexShrink={0}
            textTransform="none"
          >
            <method.icon size={13} color={method.color} />
            {method.name}
          </Badge>
        ))}
      </HStack>

      <HStack
        spacing={1.5}
        flexShrink={0}
        bg={secureBg}
        px={3}
        py={1}
        rounded="full"
      >
        <Icon as={FiShield} boxSize={3.5} color={secureColor} />
        <Text fontSize="11px" fontWeight="700" color={secureColor}>
          100% Secure · SSL Encrypted Checkout
        </Text>
      </HStack>
    </Flex>
  );
};

export default React.memo(PaymentSecurityStrip);


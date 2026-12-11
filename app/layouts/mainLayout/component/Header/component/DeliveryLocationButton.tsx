"use client";

import {
  Box,
  HStack,
  Icon,
  Text,
  Tooltip,
  useColorMode,
} from "@chakra-ui/react";
import React, { memo } from "react";
import { FiChevronDown, FiMapPin } from "react-icons/fi";

interface DeliveryLocationButtonProps {
  locality: string;
  fullAddress: string;
  onClick: () => void;
}

export const DeliveryLocationButton: React.FC<DeliveryLocationButtonProps> = memo(({
  locality,
  fullAddress,
  onClick,
}) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const pillBg = isDark ? "whiteAlpha.50" : "gray.50";
  const pillHoverBg = "var(--color-primary-soft)";
  const pillBorder = isDark ? "whiteAlpha.150" : "gray.200";
  const pillHoverBorder = "var(--color-primary-border)";
  const titleColor = isDark ? "white" : "gray.800";
  const mutedColor = isDark ? "gray.400" : "gray.500";
  const pinColor = "var(--color-primary)";

  return (
    <Tooltip
      label={`Deliver to: ${fullAddress}`}
      hasArrow
      placement="bottom-start"
      openDelay={250}
    >
      <HStack
        as="button"
        spacing={{ base: 1.5, md: 2 }}
        py={{ base: 1, md: 1.5 }}
        px={{ base: 2.5, md: 3.5 }}
        bg={pillBg}
        border="1px solid"
        borderColor={pillBorder}
        borderRadius="full"
        _hover={{
          bg: pillHoverBg,
          borderColor: pillHoverBorder,
        }}
        transition="all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
        textAlign="left"
        cursor="pointer"
        _focus={{ outline: "none" }}
        role="group"
        onClick={onClick}
        minW={0}
        maxW="full"
      >
        <Icon
          as={FiMapPin}
          boxSize={{ base: 3.5, md: 4 }}
          color={pinColor}
          flexShrink={0}
          transition="transform 0.2s ease"
          _groupHover={{ transform: "scale(1.1)" }}
        />

        <Box minW={0} lineHeight="1.2" overflow="hidden">
          <Text
            fontSize="9.5px"
            fontWeight="600"
            color={mutedColor}
            textTransform="uppercase"
            letterSpacing="0.04em"
            lineHeight="1"
            mb="1px"
            display={{ base: "none", md: "block" }}
          >
            Deliver to
          </Text>
          <Text
            fontSize={{ base: "11.5px", md: "12.5px" }}
            fontWeight="700"
            color={titleColor}
            noOfLines={1}
            maxW={{ base: "190px", sm: "220px", md: "200px", lg: "240px" }}
          >
            {locality}
          </Text>
        </Box>

        <Icon
          as={FiChevronDown}
          boxSize={3.5}
          color={mutedColor}
          flexShrink={0}
          transition="transform 0.2s"
          _groupHover={{ transform: "translateY(1px)", color: pinColor }}
        />
      </HStack>
    </Tooltip>
  );
});
DeliveryLocationButton.displayName = "DeliveryLocationButton";

export default DeliveryLocationButton;

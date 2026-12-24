"use client";

import {
  Box,
  HStack,
  Icon,
  Text,
  Tooltip,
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
  const pillHoverBg = "var(--color-primary-soft)";
  const pillHoverBorder = "var(--color-primary-border)";
  const titleColor = "var(--color-text)";
  const mutedColor = "var(--color-text-muted)";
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
        py={{ base: 0.5, md: 1.5 }}
        px={{ base: 1, md: 3.5 }}
        bg={{ base: "transparent", md: "gray.50" }}
        border="1px solid"
        borderColor={{ base: "transparent", md: "gray.200" }}
        _dark={{
          bg: { base: "transparent", md: "whiteAlpha.50" },
          borderColor: { base: "transparent", md: "whiteAlpha.150" },
        }}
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
            fontSize="9px"
            fontWeight="700"
            color={mutedColor}
            textTransform="uppercase"
            letterSpacing="0.05em"
            lineHeight="1"
            mb="2px"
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

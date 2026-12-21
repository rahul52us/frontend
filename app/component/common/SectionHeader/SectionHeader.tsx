"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@chakra-ui/icons";
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import React, { memo } from "react";
import type { IconType } from "react-icons";
import { FiArrowRight } from "react-icons/fi";

interface ScrollControlsProps {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  onScrollLeft: () => void;
  onScrollRight: () => void;
  leftAriaLabel?: string;
  rightAriaLabel?: string;
}

interface SectionHeaderProps {
  eyebrow: string;
  eyebrowIcon?: IconType;
  title: string;
  subtitle?: string;
  onViewAll?: () => void;
  viewAllLabel?: string;
  scrollControls?: ScrollControlsProps;
}

const SectionHeader: React.FC<SectionHeaderProps> = memo(
  ({
    eyebrow,
    eyebrowIcon,
    title,
    subtitle,
    onViewAll,
    viewAllLabel = "View All",
    scrollControls,
  }) => {
    const titleColor = useColorModeValue("gray.900", "white");
    const mutedColor = useColorModeValue("gray.500", "gray.400");
    const borderColor = useColorModeValue("gray.200", "rgba(148, 163, 184, 0.16)");
    const arrowHoverBg = useColorModeValue("gray.100", "whiteAlpha.200");
    const arrowHoverBorder = useColorModeValue("gray.300", "whiteAlpha.300");

    return (
      <Flex
        justify="space-between"
        align={{ base: "center", md: "flex-end" }}
        mb={{ base: 1.5, md: 3.5 }}
        gap={4}
      >
        <Box minW={0}>
          <HStack spacing={1.5} mb={0.5} display={{ base: "none", md: "flex" }}>
            {eyebrowIcon && <Icon as={eyebrowIcon} color="var(--color-primary-text)" boxSize={3.5} />}
            <Text
              fontSize="11px"
              fontWeight="700"
              textTransform="uppercase"
              letterSpacing="0.12em"
              color="var(--color-primary-text)"
            >
              {eyebrow}
            </Text>
          </HStack>
          <Heading
            as="h2"
            fontSize={{ base: "lg", md: "xl" }}
            fontWeight="800"
            color={titleColor}
            letterSpacing="-0.02em"
            lineHeight="1.2"
          >
            {title}
          </Heading>
          {subtitle && (
            <Text
              display={{ base: "none", sm: "block" }}
              fontSize="xs"
              color={mutedColor}
              mt={0.5}
            >
              {subtitle}
            </Text>
          )}
        </Box>

        {(onViewAll || scrollControls) && (
          <HStack spacing={2} flexShrink={0}>
            {onViewAll && (
              <Button
                size="xs"
                h={{ base: "28px", md: "34px" }}
                px={{ base: 1.5, md: 3.5 }}
                rounded="full"
                variant="ghost"
                color="var(--color-primary-text)"
                fontWeight="700"
                rightIcon={<FiArrowRight />}
                onClick={onViewAll}
                _hover={{ bg: "var(--color-primary-soft)" }}
              >
                {viewAllLabel}
              </Button>
            )}

            {scrollControls && (
              <HStack spacing={1.5} display={{ base: "none", md: "flex" }}>
                <IconButton
                  aria-label={scrollControls.leftAriaLabel || "Scroll left"}
                  icon={<ChevronLeftIcon boxSize={5} />}
                  onClick={scrollControls.onScrollLeft}
                  isDisabled={!scrollControls.canScrollLeft}
                  size="sm"
                  h="34px"
                  w="34px"
                  rounded="full"
                  variant="outline"
                  borderColor={borderColor}
                  color={titleColor}
                  _hover={{ bg: arrowHoverBg, borderColor: arrowHoverBorder }}
                  _disabled={{ opacity: 0.35, cursor: "not-allowed" }}
                />
                <IconButton
                  aria-label={scrollControls.rightAriaLabel || "Scroll right"}
                  icon={<ChevronRightIcon boxSize={5} />}
                  onClick={scrollControls.onScrollRight}
                  isDisabled={!scrollControls.canScrollRight}
                  size="sm"
                  h="34px"
                  w="34px"
                  rounded="full"
                  variant="outline"
                  borderColor={borderColor}
                  color={titleColor}
                  _hover={{ bg: arrowHoverBg, borderColor: arrowHoverBorder }}
                  _disabled={{ opacity: 0.35, cursor: "not-allowed" }}
                />
              </HStack>
            )}
          </HStack>
        )}
      </Flex>
    );
  }
);

SectionHeader.displayName = "SectionHeader";

export default SectionHeader;

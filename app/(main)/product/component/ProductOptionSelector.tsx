"use client";

import { Box, Flex, Text, useColorModeValue, VStack } from "@chakra-ui/react";
import React from "react";
import { getOptionGroups, isOptionAvailable } from "../../../utils/productSkus";

interface ProductOptionSelectorProps {
  product: any;
  selected: Record<string, string>;
  onSelect: (name: string, value: string) => void;
  /** Names of the options the buyer still has to pick, marked in red */
  missing?: string[];
}

const ProductOptionSelector = ({ product, selected, onSelect, missing = [] }: ProductOptionSelectorProps) => {
  const groups = getOptionGroups(product);
  const border = useColorModeValue("gray.200", "gray.600");
  const text = useColorModeValue("gray.900", "white");
  const muted = useColorModeValue("gray.500", "gray.400");
  const activeBg = useColorModeValue("purple.50", "whiteAlpha.200");
  const activeBorder = useColorModeValue("#5B21B6", "purple.300");

  if (groups.length === 0) return null;

  return (
    <VStack id="product-options" align="stretch" spacing={3} pt={1} sx={{ scrollMarginTop: "110px" }}>
      {groups.map(({ name, values }) => {
        const isMissing = missing.includes(name);
        return (
          <Box key={name} role="radiogroup" aria-label={name}>
            <Text fontSize="sm" color={isMissing ? "red.500" : muted}>
              {isMissing ? `Choose a ${name.toLowerCase()}` : `${name}: `}
              {!isMissing && (
                <Text as="span" fontWeight={700} color={text}>
                  {selected[name] || "Select"}
                </Text>
              )}
            </Text>
            <Flex mt={2} gap={2} wrap="wrap">
              {values.map((value) => {
                const isSelected = selected[name] === value;
                const isAvailable = isOptionAvailable(product, selected, name, value);
                return (
                  <Box
                    as="button"
                    type="button"
                    key={value}
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={isAvailable ? value : `${value}, out of stock`}
                    onClick={() => onSelect(name, value)}
                    minW="48px"
                    maxW="100%"
                    minH="42px"
                    px={3}
                    rounded="lg"
                    border="1.5px solid"
                    borderStyle={isAvailable ? "solid" : "dashed"}
                    borderColor={isSelected ? activeBorder : isMissing ? "red.300" : border}
                    bg={isSelected ? activeBg : "transparent"}
                    color={isAvailable ? text : muted}
                    fontWeight={700}
                    fontSize="sm"
                    textDecoration={isAvailable ? undefined : "line-through"}
                    _focusVisible={{ boxShadow: "outline" }}
                  >
                    {value}
                  </Box>
                );
              })}
            </Flex>
          </Box>
        );
      })}
    </VStack>
  );
};

export default ProductOptionSelector;

"use client";

import {
  Box,
  Flex,
  Heading,
  HStack,
  Icon,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { memo } from "react";
import { FiTrendingUp } from "react-icons/fi";
import ShopSection from "../../../component/shopSection/ShopSection";

const ProductsListSection = () => {
  const pageBg = "transparent";
  const titleColor = useColorModeValue("#282C3F", "white");
  const mutedText = useColorModeValue("#535766", "gray.400");

  return (
    <Box bg={pageBg} py={{ base: 5, md: 8 }} overflow="hidden">
      <Box mb={{ base: 4, md: 6 }}>
        <HStack spacing={1.5} mb={1}>
          <Icon as={FiTrendingUp} color="#FF3F6C" boxSize={3.5} />
          <Text
            fontSize="11px"
            fontWeight="800"
            textTransform="uppercase"
            letterSpacing="0.16em"
            color="#FF3F6C"
          >
            Curated For You
          </Text>
        </HStack>
        <Heading
          as="h2"
          fontSize={{ base: "md", sm: "lg", md: "xl" }}
          fontWeight="800"
          textTransform="uppercase"
          color={titleColor}
          letterSpacing="0.12em"
          lineHeight="1.2"
        >
          Top Picks For You
        </Heading>
        <Text
          display={{ base: "none", sm: "block" }}
          fontSize="xs"
          color={mutedText}
          mt={0.5}
        >
          Handpicked everyday favorites from trusted local sellers
        </Text>
      </Box>

      <Box>
        <ShopSection enableInfiniteLoad={false} />
      </Box>
    </Box>
  );
};

export default memo(ProductsListSection);

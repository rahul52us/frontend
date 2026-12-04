"use client";

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { memo } from "react";
import { FiArrowRight, FiTrendingUp } from "react-icons/fi";
import ShopSection from "../../../component/shopSection/ShopSection";

const ProductsListSection = () => {
  const router = useRouter();
  const pageBg = "transparent";
  const titleColor = useColorModeValue("#282C3F", "white");
  const mutedText = useColorModeValue("#535766", "gray.400");
  const ctaBorder = useColorModeValue("gray.300", "whiteAlpha.200");

  return (
    <Box bg={pageBg} py={{ base: 4, md: 6 }} overflow="hidden">
      <Flex
        justify="space-between"
        align={{ base: "flex-end", sm: "center" }}
        mb={{ base: 4, md: 5 }}
        gap={3}
      >
        <Box>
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

        <Button
          size="xs"
          variant="ghost"
          color="var(--color-primary)"
          rightIcon={<Icon as={FiArrowRight} />}
          onClick={() => router.push("/products")}
          fontWeight="600"
          flexShrink={0}
          _hover={{ bg: "var(--color-surface-hover)" }}
        >
          View All
        </Button>
      </Flex>

      <Box>
        <ShopSection enableInfiniteLoad={false} />
      </Box>

      <Flex justify="center" mt={{ base: 5, md: 7 }}>
        <Button
          size={{ base: "sm", md: "md" }}
          variant="outline"
          borderColor={ctaBorder}
          color={titleColor}
          rightIcon={<Icon as={FiArrowRight} />}
          onClick={() => router.push("/products")}
          rounded="full"
          px={7}
          fontWeight="700"
          fontSize="xs"
          letterSpacing="0.06em"
          textTransform="uppercase"
          _hover={{
            borderColor: "#FF3F6C",
            color: "#FF3F6C",
            bg: "transparent",
          }}
        >
          Explore All Products
        </Button>
      </Flex>
    </Box>
  );
};

export default memo(ProductsListSection);

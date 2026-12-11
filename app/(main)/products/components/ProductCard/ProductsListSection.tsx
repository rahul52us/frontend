"use client";

import {
  Box,
  Button,
  Flex,
  Icon,
  useColorModeValue,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { memo } from "react";
import { FiArrowRight, FiShoppingBag } from "react-icons/fi";
import SectionHeader from "../../../../component/common/SectionHeader/SectionHeader";
import ShopSection from "../../../component/shopSection/ShopSection";

const ProductsListSection = () => {
  const router = useRouter();
  const pageBg = "transparent";
  const titleColor = useColorModeValue("#282C3F", "white");
  const ctaBorder = useColorModeValue("gray.300", "whiteAlpha.200");

  return (
    <Box bg={pageBg} py={{ base: 4, md: 6 }} overflow="hidden">
      <SectionHeader
        eyebrow="Neighborhood Stores"
        eyebrowIcon={FiShoppingBag}
        title="Verified Local Shops"
        subtitle="Discover trusted neighborhood stores near you"
        onViewAll={() => router.push("/shops")}
      />

      <Box>
        <ShopSection enableInfiniteLoad={false} />
      </Box>

      <Flex justify="center" mt={{ base: 5, md: 6 }}>
        <Button
          size={{ base: "sm", md: "md" }}
          variant="outline"
          borderColor={ctaBorder}
          color={titleColor}
          rightIcon={<Icon as={FiArrowRight} />}
          onClick={() => router.push("/shops")}
          rounded="full"
          px={7}
          fontWeight="700"
          fontSize="xs"
          letterSpacing="0.06em"
          textTransform="uppercase"
          _hover={{
            borderColor: "var(--color-primary)",
            color: "var(--color-primary)",
            bg: "var(--color-primary-soft)",
          }}
        >
          Explore All Shops
        </Button>
      </Flex>
    </Box>
  );
};

export default memo(ProductsListSection);

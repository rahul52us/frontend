"use client";

import { Flex, Image } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import React from "react";

export const HeaderBrand: React.FC = () => {
  const router = useRouter();

  return (
    <Flex
      as="button"
      onClick={() => router.push("/")}
      align="center"
      flexShrink={0}
      _focus={{ outline: "none" }}
      role="group"
      aria-label="Business Sahayata Home"
    >
      <Image
        src="/images/business-sahayata-logo.svg"
        alt="Business Sahayata"
        w={{ base: "42px", md: "52px" }}
        h={{ base: "42px", md: "52px" }}
        flexShrink={0}
        objectFit="contain"
        transition="transform 0.2s ease"
        _groupHover={{ transform: "scale(1.06)" }}
      />
    </Flex>
  );
};

export default HeaderBrand;

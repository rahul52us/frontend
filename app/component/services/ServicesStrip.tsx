"use client";

import { Box, Flex, Icon, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { FiTool } from "react-icons/fi";
import SectionHeader from "../common/SectionHeader/SectionHeader";
import { SERVICE_CATEGORIES } from "../../utils/serviceBooking";
import { SERVICE_LOOK } from "./ServicePage";

/** Home page row for home services, in the same tiles as Shop by Category. */
const ServicesStrip = () => {
  const router = useRouter();
  return (
    <Box as="section" pt={{ base: 1, md: 2 }} pb={{ base: 2, md: 2.5 }}>
      <SectionHeader eyebrow="At your home" eyebrowIcon={FiTool} title="Home Services" subtitle="Book a technician from a shop near you" onViewAll={() => router.push("/services")} />
      <Flex gap={{ base: 3, md: 3.5 }} overflowX="auto" className="no-scrollbar" py={2} mx={{ base: -3, sm: 0 }} px={{ base: 3, sm: 0.5 }}>
        {SERVICE_CATEGORIES.map((item) => (
          <Flex key={item.key} as="button" type="button" direction="column" align="center" w={{ base: "68px", sm: "82px", md: "94px" }} flexShrink={0} className="group" transition="transform 0.18s ease" _active={{ transform: "scale(0.96)" }} onClick={() => router.push(`/services?category=${item.key}`)}>
            <Flex boxSize={{ base: "60px", sm: "68px", md: "74px" }} mb={1.5} rounded="2xl" align="center" justify="center" border="1px solid" borderColor="var(--color-border)" sx={{ background: SERVICE_LOOK[item.key].tint }} _groupHover={{ borderColor: "var(--color-primary)" }}>
              <Icon as={SERVICE_LOOK[item.key].icon} boxSize={{ base: 6, md: 7 }} color={SERVICE_LOOK[item.key].color} />
            </Flex>
            <Text w="full" fontSize={{ base: "11px", md: "12px" }} fontWeight="600" noOfLines={1} textAlign="center">{item.name.split(" ")[0]}</Text>
          </Flex>
        ))}
      </Flex>
    </Box>
  );
};

export default ServicesStrip;

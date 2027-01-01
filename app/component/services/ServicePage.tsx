"use client";

import { ChevronRightIcon } from "@chakra-ui/icons";
import { Box, Breadcrumb, BreadcrumbItem, BreadcrumbLink, Button, Flex, Heading, HStack, Icon, Skeleton, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { ReactNode } from "react";
import { IconType } from "react-icons";
import { FiDroplet, FiGrid, FiScissors, FiTool, FiWind, FiZap } from "react-icons/fi";

/** Icon and colours of each kind of service, in the same tints as the Categories page. */
export const SERVICE_LOOK: Record<string, { icon: IconType; color: string; tint: string }> = {
  "": { icon: FiGrid, color: "var(--color-primary)", tint: "var(--color-primary-soft)" },
  electrician: { icon: FiZap, color: "#F59E0B", tint: "linear-gradient(135deg, rgba(245,158,11,0.18), rgba(217,119,6,0.08))" },
  plumber: { icon: FiDroplet, color: "#3B82F6", tint: "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(37,99,235,0.08))" },
  ac_repair: { icon: FiWind, color: "#06B6D4", tint: "linear-gradient(135deg, rgba(6,182,212,0.18), rgba(8,145,178,0.08))" },
  appliance: { icon: FiTool, color: "#10B981", tint: "linear-gradient(135deg, rgba(16,185,129,0.18), rgba(5,150,105,0.08))" },
  parlour: { icon: FiScissors, color: "#FF3F6C", tint: "linear-gradient(135deg, rgba(255,63,108,0.18), rgba(255,107,107,0.08))" },
};

/** Page frame shared with Categories and Shops: full width, breadcrumb, heading, then actions on the right. */
const ServicePage = ({ crumbs, title, subtitle, actions, children }: {
  crumbs?: Array<{ label: string; href?: string }>; title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode;
}) => (
  <Box py={{ base: 3.5, md: 6 }} px={{ base: 3, sm: 4, md: 6 }} minH={{ md: "80vh" }} w="full">
    {crumbs && crumbs.length > 0 ? (
      <Breadcrumb spacing="6px" separator={<ChevronRightIcon color="var(--color-text-muted)" />} mb={{ base: 2.5, md: 4 }} fontSize="xs" color="var(--color-text-muted)">
        {[{ label: "Home", href: "/" }, ...crumbs].map((crumb, index) => (
          <BreadcrumbItem key={crumb.label} isCurrentPage={index === crumbs.length}>
            {crumb.href && index < crumbs.length ? <BreadcrumbLink as={NextLink} href={crumb.href}>{crumb.label}</BreadcrumbLink>
              : <BreadcrumbLink color="var(--color-primary)" fontWeight="600">{crumb.label}</BreadcrumbLink>}
          </BreadcrumbItem>
        ))}
      </Breadcrumb>
    ) : null}
    {title ? (
      <Flex justify="space-between" align={{ base: "center", md: "flex-end" }} gap={3} mb={{ base: 4, md: 5 }} wrap="wrap">
        <Box>
          <Heading as="h1" fontSize={{ base: "xl", md: "2xl" }} fontWeight="800">{title}</Heading>
          {subtitle ? <Text fontSize="sm" color="var(--color-text-muted)" mt={0.5}>{subtitle}</Text> : null}
        </Box>
        {actions ? <HStack spacing={2} flexWrap="wrap">{actions}</HStack> : null}
      </Flex>
    ) : null}
    {children}
  </Box>
);

export const ServicePageLoading = () => <Box py={{ base: 4, md: 6 }} px={{ base: 3, sm: 4, md: 6 }}><Skeleton h="18px" w="160px" mb={5} /><Skeleton h="320px" borderRadius="2xl" /></Box>;

/** Same round filter buttons as the Shops page. */
export const ChipRow = ({ items, value, onChange, ...props }: {
  items: Array<{ key: string; label: string; icon?: IconType }>; value: string; onChange: (key: any) => void; [key: string]: any;
}) => (
  <HStack spacing={2} overflowX="auto" className="no-scrollbar" pb={1} {...props}>
    {items.map((item) => {
      const isActive = item.key === value;
      return (
        <Button
          key={item.key} aria-pressed={isActive} onClick={() => onChange(item.key)} flexShrink={0} h={{ base: "31px", md: "34px" }} px={{ base: 3, md: 3.5 }} borderRadius="full"
          fontSize={{ base: "12px", md: "13px" }} fontWeight="700" leftIcon={item.icon ? <Icon as={item.icon} boxSize={3.5} /> : undefined}
          bg={isActive ? undefined : "var(--color-surface)"} bgGradient={isActive ? "linear(to-r, brand.400, brand.500)" : undefined}
          color={isActive ? "white" : "var(--color-text-primary)"} border="1px solid" borderColor={isActive ? "transparent" : "var(--color-border)"}
          boxShadow={isActive ? "0 4px 10px rgba(124, 58, 237, 0.25)" : "none"} _hover={{ borderColor: isActive ? "transparent" : "brand.300" }} _active={{ transform: "scale(0.97)" }}
        >
          {item.label}
        </Button>
      );
    })}
  </HStack>
);

export default ServicePage;

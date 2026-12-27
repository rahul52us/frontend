"use client";

import {
  Badge,
  Box,
  Circle,
  Flex,
  HStack,
  Icon,
  Skeleton,
  Stat,
  StatLabel,
  StatNumber,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import React, { useId } from "react";
import { dashboardPalette } from "../../../../layouts/dashboardLayout/dashboardPalette";

const CHAKRA_COLOR_HEX: Record<string, string> = {
  blue: "#3B82F6",
  brand: "#3B82F6",
  green: "#10B981",
  emerald: "#10B981",
  teal: "#14B8A6",
  orange: "#F59E0B",
  amber: "#F59E0B",
  yellow: "#EAB308",
  red: "#EF4444",
  rose: "#F43F5E",
  purple: "#8B5CF6",
  indigo: "#6366F1",
  cyan: "#06B6D4",
  gray: "#64748B",
};

const resolveWaveColor = (raw?: string, fallback: string = "#3B82F6"): string => {
  if (!raw) return fallback;
  const trimmed = String(raw).trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("rgb") || trimmed.startsWith("var(")) {
    return trimmed;
  }
  const base = trimmed.split(".")[0]?.toLowerCase() || "";
  return CHAKRA_COLOR_HEX[base] || fallback;
};

export interface DashboardMetricCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  valueColor?: string;
  icon?: any;
  iconColor?: string;
  iconBg?: string;
  color?: string;
  delta?: React.ReactNode;
  helper?: React.ReactNode;
  variant?: "hero" | "panel" | "compact";
  isLoading?: boolean;
  onClick?: () => void;
  [key: string]: any;
}

export const DashboardMetricCard: React.FC<DashboardMetricCardProps> = ({
  label,
  value,
  valueColor,
  icon,
  iconColor,
  iconBg,
  color,
  delta,
  helper,
  variant = "panel",
  isLoading = false,
  onClick,
  ...rest
}) => {
  const waveGradId = useId();
  const defaultText = useColorModeValue("#0F172A", "#F8FAFC");
  const defaultTextSoft = useColorModeValue("#64748B", "#94A3B8");
  const labelTextColor = useColorModeValue("#334155", "#CBD5E1");
  const defaultIconColor = useColorModeValue("#3B82F6", "#60A5FA");
  const defaultIconBg = useColorModeValue("rgba(59, 130, 246, 0.12)", "rgba(96, 165, 250, 0.18)");
  const defaultBorder = useColorModeValue("#E2E8F0", "rgba(148, 163, 184, 0.18)");
  const hoverBorder = useColorModeValue("#CBD5E1", "rgba(148, 163, 184, 0.28)");
  const panelBg = useColorModeValue("white", dashboardPalette.surface);
  const heroBg = useColorModeValue("whiteAlpha.50", "rgba(59, 130, 246, 0.04)");
  const waveMidOpacity = useColorModeValue("0.12", "0.18");
  const waveEndOpacity = useColorModeValue("0.28", "0.38");
  const panelShadow = useColorModeValue(
    "0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 18px rgba(15, 23, 42, 0.03)",
    "inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 10px 26px rgba(0, 0, 0, 0.30)"
  );

  const interactiveProps = onClick
    ? {
        as: "button" as const,
        onClick,
        cursor: "pointer",
        textAlign: "left" as const,
        w: "full",
        _focusVisible: { outline: "2px solid", outlineColor: hoverBorder, outlineOffset: "2px" },
      }
    : {};

  /* ---- Hero variant (used inside hero sections) ---- */
  if (variant === "hero") {
    return (
      <Box bg={heroBg} border="1px solid" borderColor={defaultBorder} borderRadius="22px" px={4} py={4} {...rest}>
        <Stat>
          <HStack spacing={3} mb={3} align="center">
            {icon ? (
              <Circle size="10" bg={iconBg || defaultIconBg}>
                <Icon as={icon} color={iconColor || color || defaultIconColor} />
              </Circle>
            ) : null}
            <StatLabel color={defaultTextSoft} fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" mb={0}>
              {label}
            </StatLabel>
          </HStack>
          <StatNumber color={valueColor || defaultText}>{value}</StatNumber>
        </Stat>
      </Box>
    );
  }

  /* ---- Compact variant (secondary metrics, same common wave UI) ---- */
  const waveColor = resolveWaveColor(iconColor || color, defaultIconColor);
  const circleBg = iconBg || `${waveColor}1F`;

  if (variant === "compact") {
    return (
      <Flex
        direction="column"
        justify="space-between"
        position="relative"
        overflow="hidden"
        gap={1.5}
        bg={panelBg}
        border="1px solid"
        borderColor={defaultBorder}
        borderRadius="16px"
        px={{ base: 3, md: 6 }}
        py={{ base: 3, md: 4 }}
        boxShadow={panelShadow}
        {...(interactiveProps as any)}
        {...rest}
      >
        <Box
          as="svg"
          viewBox="0 0 200 76"
          preserveAspectRatio="none"
          position="absolute"
          right={0}
          bottom={0}
          w="62%"
          h="58%"
          pointerEvents="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={waveGradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={waveColor} stopOpacity="0.01" />
              <stop offset="50%" stopColor={waveColor} stopOpacity={waveMidOpacity} />
              <stop offset="100%" stopColor={waveColor} stopOpacity={waveEndOpacity} />
            </linearGradient>
          </defs>
          <path
            d="M0 76 C38 72, 68 50, 102 52 C136 54, 164 26, 200 8 L200 76 Z"
            fill={`url(#${waveGradId})`}
          />
          <path
            d="M35 76 C70 70, 96 58, 128 58 C158 58, 178 36, 200 22 L200 76 Z"
            fill={`url(#${waveGradId})`}
            opacity="0.65"
          />
        </Box>

        <HStack spacing={{ base: 1.5, md: 2 }} align="center" position="relative" zIndex={1}>
          {icon ? (
            <Circle size={{ base: "24px", md: "28px" }} bg={circleBg} flexShrink={0}>
              <Icon as={icon} boxSize={{ base: 3, md: 3.5 }} color={waveColor} />
            </Circle>
          ) : null}
          <Text fontSize={{ base: "11px", md: "xs" }} color={labelTextColor} fontWeight="600" lineHeight="1.2" noOfLines={{ base: 2, md: 1 }}>
            {label}
          </Text>
        </HStack>

        <Box minW={0} position="relative" zIndex={1}>
          {isLoading ? (
            <Skeleton h="20px" w="48px" borderRadius="md" />
          ) : (
            <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="800" letterSpacing="-0.02em" lineHeight="1.15" color={defaultText} noOfLines={1}>
              {value}
            </Text>
          )}
        </Box>
      </Flex>
    );
  }

  /* ---- Panel variant (Reference wave card: left icon + label, bold value, helper + bottom-right wave) ---- */

  const hasSubtext = Boolean(delta || helper);

  return (
    <Flex
      direction="column"
      justify="space-between"
      h="full"
      w="full"
      minH={hasSubtext ? { base: "98px", md: "126px" } : { base: "86px", md: "106px" }}
      gap={{ base: 1.5, md: 2.5 }}
      position="relative"
      overflow="hidden"
      bg={panelBg}
      border="1px solid"
      borderColor={defaultBorder}
      borderRadius="16px"
      px={{ base: 3, md: 6 }}
      py={{ base: 3, md: 4 }}
      boxShadow={panelShadow}
      {...(interactiveProps as any)}
      {...rest}
    >
      {/* Bottom-right soft layered wave */}
      <Box
        as="svg"
        viewBox="0 0 200 76"
        preserveAspectRatio="none"
        position="absolute"
        right={0}
        bottom={0}
        w="65%"
        h="60%"
        pointerEvents="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={waveGradId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={waveColor} stopOpacity="0.01" />
            <stop offset="50%" stopColor={waveColor} stopOpacity={waveMidOpacity} />
            <stop offset="100%" stopColor={waveColor} stopOpacity={waveEndOpacity} />
          </linearGradient>
        </defs>
        <path
          d="M0 76 C38 72, 68 50, 102 52 C136 54, 164 26, 200 8 L200 76 Z"
          fill={`url(#${waveGradId})`}
        />
        <path
          d="M35 76 C70 70, 96 58, 128 58 C158 58, 178 36, 200 22 L200 76 Z"
          fill={`url(#${waveGradId})`}
          opacity="0.65"
        />
      </Box>

      <HStack spacing={{ base: 1.5, md: 2.5 }} align="center" position="relative" zIndex={1}>
        {icon ? (
          <Circle size={{ base: "24px", md: "32px" }} bg={circleBg} flexShrink={0}>
            <Icon as={icon} boxSize={{ base: 3, md: 4 }} color={waveColor} />
          </Circle>
        ) : null}
        <Text fontSize={{ base: "11px", md: "13.5px" }} fontWeight="600" lineHeight="1.2" color={labelTextColor} noOfLines={{ base: 2, md: 1 }}>
          {label}
        </Text>
      </HStack>

      <Box position="relative" zIndex={1}>
        {isLoading ? (
          <Skeleton h={{ base: "24px", md: "30px" }} w="90px" borderRadius="md" />
        ) : (
          <Text
            fontSize={{ base: "20px", md: "26px" }}
            fontWeight="800"
            letterSpacing="-0.025em"
            lineHeight="1.15"
            color={defaultText}
            noOfLines={1}
          >
            {value}
          </Text>
        )}
        {(delta || helper) ? (
          <Text fontSize={{ base: "11px", md: "12px" }} color={defaultTextSoft} mt={1} fontWeight="500" noOfLines={1}>
            {delta || helper}
          </Text>
        ) : null}
      </Box>
    </Flex>
  );
};

export default React.memo(DashboardMetricCard);

import { useColorModeValue } from "@chakra-ui/react";
import { IconType } from "react-icons";
import DashboardMetricCard from "../../components/common/DashboardCard/DashboardMetricCard";

const toneConfig = {
  sage: {
    iconBgLight: "rgba(45,212,191,0.12)",
    iconBgDark: "rgba(45,212,191,0.18)",
    iconColorLight: "#0d9488",
    iconColorDark: "#2dd4bf",
  },
  green: {
    iconBgLight: "rgba(74,222,128,0.12)",
    iconBgDark: "rgba(74,222,128,0.18)",
    iconColorLight: "#16a34a",
    iconColorDark: "#4ade80",
  },
  rose: {
    iconBgLight: "rgba(244,63,94,0.10)",
    iconBgDark: "rgba(244,63,94,0.18)",
    iconColorLight: "#e11d48",
    iconColorDark: "#fb7185",
  },
  warning: {
    iconBgLight: "rgba(251,146,60,0.12)",
    iconBgDark: "rgba(251,146,60,0.18)",
    iconColorLight: "#ea580c",
    iconColorDark: "#fb923c",
  },
} as const;

type Tint = keyof typeof toneConfig;

interface ProductStatCardProps {
  icon: IconType;
  label: string;
  value: number | string;
  tint: Tint;
}

export function ProductStatCard({
  icon,
  label,
  value,
  tint,
}: ProductStatCardProps) {
  const tone = toneConfig[tint];
  const iconBg = useColorModeValue(tone.iconBgLight, tone.iconBgDark);
  const iconColor = useColorModeValue(tone.iconColorLight, tone.iconColorDark);
  const formattedValue = value.toLocaleString();

  return (
    <DashboardMetricCard
      icon={icon}
      label={label}
      value={formattedValue}
      iconColor={iconColor}
      iconBg={iconBg}
      variant="panel"
    />
  );
}
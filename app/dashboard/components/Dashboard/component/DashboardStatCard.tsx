import { useColorModeValue } from '@chakra-ui/react';
import { motion } from 'framer-motion';
import DashboardMetricCard from '../../common/DashboardCard/DashboardMetricCard';

export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

const MotionDiv = motion.div;

const extractAccentHex = (gradient: string) => {
  const match = String(gradient || "").match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : "#3B82F6";
};

const DashboardStatCard = ({
  icon,
  label,
  value,
  helper,
  gradient,
}: {
  icon: any;
  label: string;
  value: string | number;
  helper: string;
  gradient: string;
  trend?: "up" | "down";
}) => {
  const accentColor = extractAccentHex(gradient);
  const iconBg = useColorModeValue(`${accentColor}1A`, `${accentColor}29`);

  return (
    <MotionDiv variants={fadeUp}>
      <DashboardMetricCard
        icon={icon}
        label={label}
        value={value}
        helper={helper}
        iconColor={accentColor}
        iconBg={iconBg}
        variant="panel"
      />
    </MotionDiv>
  );
};

export default DashboardStatCard;
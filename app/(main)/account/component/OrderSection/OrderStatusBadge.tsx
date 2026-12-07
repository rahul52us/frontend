import React, { memo } from "react";
import { Badge, HStack, Icon, Text } from "@chakra-ui/react";
import { FaBox, FaCheckCircle, FaTimesCircle, FaTruck } from "react-icons/fa";
import { getOrderStatusMeta, normalizeOrderStatusKey } from "../../../../utils/orderStatus";

const statusIcons: Record<string, any> = {
  delivered: FaCheckCircle,
  cancelled: FaTimesCircle,
  rto_initiated: FaTimesCircle,
  rto_delivered: FaTimesCircle,
  return_rejected: FaTimesCircle,
  processing: FaTruck,
  ready_to_ship: FaBox,
  shipped: FaTruck,
  out_for_delivery: FaTruck,
  created: FaBox,
  initialized: FaBox,
};

interface OrderStatusBadgeProps {
  status?: string;
}

const OrderStatusBadge = ({ status }: OrderStatusBadgeProps) => {
  const normalizedStatus = normalizeOrderStatusKey(status);
  const meta = getOrderStatusMeta(status);
  const icon = statusIcons[normalizedStatus] || FaBox;

  return (
    <Badge colorScheme={meta.colorScheme} px={3} py={1} borderRadius="md">
      <HStack spacing={2}>
        <Icon as={icon} />
        <Text textTransform="capitalize">{meta.label}</Text>
      </HStack>
    </Badge>
  );
};

export default memo(OrderStatusBadge);

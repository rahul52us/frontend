"use client";

import { Badge, Box, Flex, HStack, Icon, Progress, Text } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import { IconType } from "react-icons";
import { FiBriefcase, FiChevronRight, FiPackage, FiShoppingBag, FiTool } from "react-icons/fi";
import { formatWhen, STATUS_VIEW } from "../../utils/serviceBooking";
import { useAppHome } from "./useAppHome";

const ORDER_VIEW: Record<string, [string, number]> = {
  created: ["Order placed", 20], confirmed: ["Order confirmed", 30], processing: ["Shop is packing it", 45], "in-progress": ["Shop is packing it", 45],
  ready_to_ship: ["Packed", 60], shipped: ["On the way", 75], out_for_delivery: ["Arriving today", 90],
};

/** Phone home page: what needs attention now, one tap away. Hidden when nothing is going on. */
const HomeActivity = observer(() => {
  const router = useRouter();
  const home = useAppHome();
  if (!home) return null;
  const { order, booking, shop, technician } = home;
  const orderView = order ? ORDER_VIEW[order.status] || ["In progress", 40] : null;
  const cards: Array<{ key: string; icon: IconType; title: string; text: string; badge?: string; percent?: number; path: string }> = [
    ...(shop && shop.newOrders > 0 ? [{ key: "shop", icon: FiShoppingBag, title: `${shop.newOrders} new order${shop.newOrders > 1 ? "s" : ""}`, text: shop.name, badge: "My shop", path: "/dashboard/orders" }] : []),
    ...(technician && technician.openJobs > 0 ? [{ key: "jobs", icon: FiBriefcase, title: `${technician.openJobs} job${technician.openJobs > 1 ? "s" : ""} to do`, text: "See the time and address", badge: "My jobs", path: "/services/jobs" }] : []),
    ...(booking ? [{ key: "booking", icon: FiTool, title: booking.needsAnswer ? "Your yes is needed" : STATUS_VIEW[booking.status as keyof typeof STATUS_VIEW]?.label || "Service booked", text: `${booking.name} · ${formatWhen(booking.startAt)}`, badge: "Service", path: `/services/booking?id=${booking._id}` }] : []),
    ...(order && orderView ? [{ key: "order", icon: FiPackage, title: order.isPickup && order.status === "ready_to_ship" ? "Ready to pick up" : orderView[0], text: `${order.title}${order.more ? ` + ${order.more} more` : ""}`, badge: order.count > 1 ? `${order.count} orders` : undefined, percent: orderView[1], path: "/account?tab=orders" }] : []),
  ];
  if (!cards.length) return null;

  return (
    <Flex display={{ base: "flex", md: "none" }} data-testid="home-activity" gap={3} pt={3} pb={1} mx={-3} px={3} overflowX="auto" className="no-scrollbar" sx={{ scrollSnapType: "x mandatory" }}>
      {cards.map((card) => (
        <Box
          key={card.key} as="button" type="button" textAlign="left" flexShrink={0} w={cards.length > 1 ? "84%" : "full"} p={3} borderRadius="2xl" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)"
          boxShadow="0 2px 8px rgba(15, 23, 42, 0.05)" sx={{ scrollSnapAlign: "center" }} _active={{ transform: "scale(0.98)" }} transition="transform 0.15s ease" onClick={() => router.push(card.path)}
        >
          <Flex align="center" gap={3}>
            <Flex boxSize="38px" borderRadius="xl" align="center" justify="center" flexShrink={0} bg="var(--color-primary-soft)" color="var(--color-primary)"><Icon as={card.icon} boxSize="18px" /></Flex>
            <Box minW={0} flex={1}>
              <HStack spacing={2}><Text fontSize="sm" fontWeight="800" noOfLines={1}>{card.title}</Text>{card.badge ? <Badge colorScheme="purple" borderRadius="full" textTransform="none" px={2} flexShrink={0}>{card.badge}</Badge> : null}</HStack>
              <Text fontSize="xs" color="var(--color-text-muted)" noOfLines={1}>{card.text}</Text>
            </Box>
            <Icon as={FiChevronRight} color="var(--color-text-muted)" flexShrink={0} />
          </Flex>
          {card.percent ? <Progress value={card.percent} size="xs" colorScheme="purple" borderRadius="full" mt={2.5} aria-label="Order progress" /> : null}
        </Box>
      ))}
    </Flex>
  );
});

export default HomeActivity;

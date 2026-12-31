"use client";

import { Badge, Box, Flex, Icon, SimpleGrid, Text } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { usePathname, useRouter } from "next/navigation";
import { FiBriefcase, FiGrid, FiShoppingBag, FiShoppingCart } from "react-icons/fi";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";
import { useAppHome } from "./useAppHome";

export const LAST_ROLE_KEY = "app_last_role";
export const ROLE_HOME: Record<string, string> = { shop: "/dashboard", jobs: "/services/jobs", admin: "/dashboard/super-admin/index" };

const getRole = (pathname: string, isAdmin: boolean) => {
  if (pathname.startsWith("/services/jobs")) return "jobs";
  if (pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/my-")) return isAdmin ? "admin" : "shop";
  return "buy";
};

/** One login can buy, run a shop and do jobs. Shown only when there is something to switch to. */
const RoleSwitch = observer(({ onSwitch, ...props }: { onSwitch?: () => void; [key: string]: any }) => {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const home = useAppHome();
  const { isSuperAdmin, canUseSellerMode } = getDashboardCapabilities(stores.auth.user);
  const roles = [
    { key: "buy", label: "Shopping", icon: FiShoppingCart, path: "/", count: 0 },
    ...(isSuperAdmin ? [{ key: "admin", label: "Admin", icon: FiGrid, path: ROLE_HOME.admin, count: 0 }] : []),
    ...(canUseSellerMode ? [{ key: "shop", label: "My shop", icon: FiShoppingBag, path: ROLE_HOME.shop, count: home?.shop?.newOrders || 0 }] : []),
    ...(home?.technician ? [{ key: "jobs", label: "My jobs", icon: FiBriefcase, path: ROLE_HOME.jobs, count: home.technician.openJobs }] : []),
  ];
  if (!stores.auth.user || roles.length < 2) return null;
  const active = getRole(pathname, isSuperAdmin);

  return (
    <Box role="group" aria-label="Use the app for" {...props}>
      <SimpleGrid columns={roles.length} spacing={1} p={1} borderRadius="2xl" bg="var(--color-surface-soft)" border="1px solid" borderColor="var(--color-border)">
        {roles.map((role) => {
          const isActive = role.key === active;
          return (
            <Flex
              key={role.key} as="button" type="button" aria-pressed={isActive} align="center" justify="center" gap={1.5} h="40px" borderRadius="xl" position="relative"
              color={isActive ? "white" : "var(--color-text-primary)"} bgGradient={isActive ? "linear(to-r, brand.500, brand.400)" : undefined} _active={{ transform: "scale(0.97)" }} transition="transform 0.15s ease"
              onClick={() => {
                try { localStorage.setItem(LAST_ROLE_KEY, role.key); } catch { /* the switch still works */ }
                onSwitch?.();
                router.push(role.path);
              }}
            >
              <Icon as={role.icon} boxSize={4} /><Text fontSize="13px" fontWeight="700" whiteSpace="nowrap">{role.label}</Text>
              {role.count > 0 ? <Badge position="absolute" top="-5px" right="2px" bg="red.500" color="white" borderRadius="full" fontSize="10px" px={1.5}>{role.count > 99 ? "99+" : role.count}</Badge> : null}
            </Flex>
          );
        })}
      </SimpleGrid>
    </Box>
  );
});

export default RoleSwitch;

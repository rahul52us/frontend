export const SELLER_ONLY_ROUTES = [
  "/dashboard/shop",
  "/dashboard/products",
  "/dashboard/stock",
  "/dashboard/services",
  "/dashboard/orders",
  "/dashboard/customers",
  "/dashboard/coupons",
];

export const BUYER_ONLY_ROUTES = [
  "/dashboard/my-dashboard",
  "/dashboard/my-orders",
  "/dashboard/my-sellers",
];

export const getDashboardCapabilities = (user: any, _pathname?: string | null) => {
  const rawRoles = Array.isArray(user?.role)
    ? user.role.filter(Boolean)
    : [user?.role, user?.type].filter(Boolean);

  const isSuperAdmin =
    rawRoles.includes("superAdmin") || user?.type === "superAdmin";

  const hasCompany = Boolean(
    user?.company?._id ||
      (typeof user?.company === "string" && user.company.trim())
  );
  const isSellerPendingShop = user?.onboarding?.state === "seller_pending_shop";
  const canUseSellerMode =
    !isSuperAdmin &&
    (hasCompany ||
      user?.type === "seller" ||
      rawRoles.includes("seller") ||
      isSellerPendingShop);

  const isBuyerOnly = !isSuperAdmin && !canUseSellerMode;

  return {
    rawRoles,
    isSuperAdmin,
    hasCompany,
    isSellerPendingShop,
    canUseSellerMode,
    isBuyerOnly,
  };
};

export const isRouteInList = (pathname: string | null | undefined, routes: string[]) => {
  if (!pathname) return false;
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
};

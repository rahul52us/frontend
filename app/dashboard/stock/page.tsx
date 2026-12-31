"use client";

import { Button, HStack } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FiClipboard } from "react-icons/fi";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import { MerchantPageHeader, MerchantPageShell, merchantGhostButtonProps, merchantPrimaryButtonProps } from "../components/common/merchantDashboardUI";
import StockPlanTab from "./components/StockPlanTab";
import SupplierOrderDrawer from "./components/SupplierOrderDrawer";
import SupplierOrdersTab from "./components/SupplierOrdersTab";
import { SupplierOrder } from "./utils/supplierOrders";

const StockPlannerPage = observer(() => {
  const router = useRouter();
  const { user, company } = stores.auth as any;
  const { hasCompany, isBuyerOnly } = getDashboardCapabilities(user);
  const companyId = String((typeof user?.company === "object" ? user?.company?._id : user?.company) || "");
  const shopName = company?.name || user?.company?.name;

  const [tab, setTab] = useState<"plan" | "orders">("plan");
  const [draft, setDraft] = useState<Partial<SupplierOrder> | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    if (user && isBuyerOnly) router.replace("/dashboard/my-orders");
  }, [user, isBuyerOnly, router]);

  if (user && isBuyerOnly) return null;
  if (!hasCompany || !companyId) return <CompanyRequiredState />;

  return (
    <MerchantPageShell>
      <MerchantPageHeader
        icon={FiClipboard}
        title="Stock Planner"
        description="See what will finish soon and prepare the order for your supplier"
      />
      <HStack spacing={2} mb={4}>
        {(
          [
            ["plan", "What to order"],
            ["orders", "Supplier orders"],
          ] as const
        ).map(([key, label]) => (
          <Button key={key} size="sm" aria-pressed={tab === key} {...(tab === key ? merchantPrimaryButtonProps : merchantGhostButtonProps)} onClick={() => setTab(key)}>
            {label}
          </Button>
        ))}
      </HStack>

      {tab === "plan" ? (
        <StockPlanTab companyId={companyId} refreshKey={refreshKey} onCreateOrder={setDraft} />
      ) : (
        <SupplierOrdersTab companyId={companyId} shopName={shopName} refreshKey={refreshKey} onEdit={setDraft} onStockChanged={refresh} />
      )}

      <SupplierOrderDrawer
        isOpen={Boolean(draft)}
        initial={draft}
        companyId={companyId}
        onClose={() => setDraft(null)}
        onSaved={() => {
          setDraft(null);
          setTab("orders");
          refresh();
        }}
      />
    </MerchantPageShell>
  );
});

export default StockPlannerPage;

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import stores from "../../store/stores";
import CompanyRequiredState from "../components/common/CompanyRequiredState";
import CustomersTab from "../components/Dashboard/tabs/CustomersTab";
import { getDashboardCapabilities } from "../../utils/dashboardRole";

const CustomersPage = observer(() => {
  const router = useRouter();
  const { user } = stores.auth;
  const { isSuperAdmin, hasCompany, isBuyerOnly } = getDashboardCapabilities(user);

  useEffect(() => {
    if (user && isBuyerOnly) {
      router.replace("/dashboard/my-sellers");
    }
  }, [user, isBuyerOnly, router]);

  if (user && isBuyerOnly) {
    return null;
  }

  if (!isSuperAdmin && !hasCompany) {
    return <CompanyRequiredState />;
  }

  return <CustomersTab />;
});

export default CustomersPage;

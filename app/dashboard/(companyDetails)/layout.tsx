"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";

const CompanyDetailsLayout = observer(({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const { user } = stores.auth;
  const { isBuyerOnly } = getDashboardCapabilities(user);

  useEffect(() => {
    if (user && isBuyerOnly) {
      router.replace("/dashboard");
    }
  }, [user, isBuyerOnly, router]);

  if (user && isBuyerOnly) {
    return null;
  }

  return <>{children}</>;
});

export default CompanyDetailsLayout;

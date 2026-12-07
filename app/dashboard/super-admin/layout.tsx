"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { observer } from "mobx-react-lite";
import stores from "../../store/stores";
import { getDashboardCapabilities } from "../../utils/dashboardRole";

const SuperAdminLayout = observer(({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const { user } = stores.auth;
  const { isSuperAdmin } = getDashboardCapabilities(user);

  useEffect(() => {
    if (user && !isSuperAdmin) {
      router.replace("/dashboard");
    }
  }, [user, isSuperAdmin, router]);

  if (user && !isSuperAdmin) {
    return null;
  }

  return <>{children}</>;
});

export default SuperAdminLayout;

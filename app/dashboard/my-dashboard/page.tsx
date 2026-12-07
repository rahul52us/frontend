"use client";

import React from "react";
import BuyerDashboard from "../../(main)/account/component/BuyerDashboard/BuyerDashboard";
import { MerchantPageShell } from "../components/common/merchantDashboardUI";

export default function MyBuyerDashboardPage() {
  return (
    <MerchantPageShell>
      <BuyerDashboard />
    </MerchantPageShell>
  );
}

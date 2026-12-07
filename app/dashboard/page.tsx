'use client'
import { useEffect } from 'react'
import { Box } from '@chakra-ui/react'
import { useRouter } from 'next/navigation'
import Dashboard from './components/Dashboard/Dashboard'
import { observer } from 'mobx-react-lite'
import stores from '../store/stores'
import CompanyRequiredState from './components/common/CompanyRequiredState'
import BuyerDashboard from '../(main)/account/component/BuyerDashboard/BuyerDashboard'
import { MerchantPageShell } from './components/common/merchantDashboardUI'
import { getDashboardCapabilities } from '../utils/dashboardRole'

const page = observer(() => {
  const router = useRouter();
  const { user } = stores.auth;
  const { isSuperAdmin, hasCompany, isSellerPendingShop, isBuyerOnly } = getDashboardCapabilities(user);

  useEffect(() => {
    if (user && isSuperAdmin) {
      router.replace("/dashboard/super-admin/index");
    }
  }, [user, isSuperAdmin, router]);

  if (user && isSuperAdmin) {
    return null;
  }

  if (isBuyerOnly) {
    return (
      <MerchantPageShell>
        <BuyerDashboard />
      </MerchantPageShell>
    );
  }

  if (!isSuperAdmin && !hasCompany) {
    return (
      <CompanyRequiredState
        message={isSellerPendingShop ? "Finish setting up your shop" : "Please create your shop first"}
      />
    );
  }

  return (
    <Box>
      <Dashboard />
    </Box>
  )
})

export default page

"use client";

import { Box } from "@chakra-ui/react";
import React, { ReactNode } from "react";
import Header from "./component/Header/Header";
import { Footer } from "./component/Footer/Footer";
import MobileBottomNav from "./component/MobileBottomNav/MobileBottomNav";
import PullToRefresh from "../../component/mobile/PullToRefresh";
import ShareSheetHost from "../../component/common/Share/ShareSheetHost";

import { useParams, usePathname } from "next/navigation";

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const params = useParams();
  const pathname = usePathname();
  const isHomePage = pathname === "/" || pathname === "/home";
  const isShopPage =
    pathname === "/shop" ||
    pathname === "/shop-details" ||
    pathname?.startsWith("/shop/") ||
    pathname?.startsWith("/shop-details/") ||
    !!params?.shopTitle ||
    !!params?.shopId;
  const isProductDetailPage =
    pathname === "/product" ||
    pathname === "/individual-product" ||
    pathname?.startsWith("/product/") ||
    pathname?.startsWith("/individual-product/");
  const isKycPage = pathname === "/services/kyc" || pathname?.startsWith("/services/kyc/");

  const hideBottomNav = isShopPage || isProductDetailPage || isKycPage;

  return (
    <Box
      minH="100dvh"
      display="flex"
      flexDirection="column"
      position="relative"
      overflowX="hidden"
      pl="var(--safe-area-left, env(safe-area-inset-left, 0px))"
      pr="var(--safe-area-right, env(safe-area-inset-right, 0px))"
      bg="var(--color-bg)"
      color="var(--color-text-primary)"
      transition="background-color 0.2s ease, color 0.2s ease"
    >
      {!isKycPage && <Header />}
      <Box
        as="main"
        flex="1"
        w="full"
        key={pathname}
        className="page-enter-animation"
        pb={{
          base: hideBottomNav ? "0px" : "60px",
          md: 0,
        }}
      >
        <PullToRefresh>{children}</PullToRefresh>
      </Box>
      {/* On mobile devices, footer is only shown on the home page; on desktop, shown everywhere except shop subpage */}
      {!isShopPage && !isKycPage && (
        <Box display={{ base: isHomePage ? "block" : "none", md: "block" }}>
          <Footer hideBottomNav={hideBottomNav} />
        </Box>
      )}
      {!hideBottomNav && <MobileBottomNav />}
      <ShareSheetHost />
    </Box>
  );
};

export default MainLayout;

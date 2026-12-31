"use client";

import { Flex, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import { Fragment, ReactNode, useEffect, useRef, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import { overlayManager } from "../../services/overlayManager";
import stores from "../../store/stores";
import { loadAppHome } from "./useAppHome";

// Only pages that show lists. Pages with a form would lose what the person typed.
const PAGES = ["/", "/home", "/shops", "/categories", "/services/bookings", "/services/jobs", "/services/booking", "/dashboard", "/dashboard/orders"];
const PULL_NEEDED = 70;

/** Phone gesture: pull the page down from the top to load it again. */
const PullToRefresh = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname() || "/";
  const [pull, setPull] = useState(0);
  const [round, setRound] = useState(0);
  const pullNow = useRef(0);
  const isOn = PAGES.includes(pathname);

  useEffect(() => {
    if (!isOn || !window.matchMedia("(pointer: coarse)").matches) return;
    let startX = 0;
    let startY = -1;
    const move = (value: number) => { pullNow.current = value; setPull(value); };
    const onStart = (event: TouchEvent) => {
      const isFree = window.scrollY <= 0 && event.touches.length === 1 && !overlayManager.hasOpenOverlays() && !document.querySelector("[role=dialog],[role=alertdialog]");
      startY = isFree ? event.touches[0].clientY : -1;
      startX = event.touches[0].clientX;
    };
    const onMove = (event: TouchEvent) => {
      if (startY < 0) return;
      const down = event.touches[0].clientY - startY;
      const isSideways = Math.abs(event.touches[0].clientX - startX) > Math.abs(down);
      if (window.scrollY > 0 || (isSideways && !pullNow.current)) {
        startY = -1;
        move(0);
        return;
      }
      move(down > 10 ? Math.min(100, (down - 10) * 0.5) : 0);
    };
    const onEnd = () => {
      if (startY >= 0 && pullNow.current >= PULL_NEEDED) {
        navigator.vibrate?.(10);
        void loadAppHome(String((stores.auth as any).token || ""), true);
        setRound((value) => value + 1);
      }
      startY = -1;
      move(0);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [isOn]);

  return (
    <>
      {pull > 0 ? (
        <Flex position="fixed" top={`calc(env(safe-area-inset-top, 0px) + ${pull}px)`} left="50%" transform="translateX(-50%)" zIndex={1100} boxSize="40px" borderRadius="full" align="center" justify="center" bg="var(--color-surface)" border="1px solid" borderColor="var(--color-border)" boxShadow="md" pointerEvents="none">
          <Icon as={FiRefreshCw} color={pull >= PULL_NEEDED ? "var(--color-primary)" : "var(--color-text-muted)"} transform={`rotate(${pull * 3}deg)`} />
        </Flex>
      ) : null}
      <Fragment key={round}>{children}</Fragment>
    </>
  );
};

export default PullToRefresh;

import { Box, IconButton, Tooltip, usePrefersReducedMotion } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { usePathname } from "next/navigation";
import { memo, useCallback } from "react";
import { FaWhatsapp } from "react-icons/fa";

// Declare fbq globally for TypeScript
declare global {
  interface Window {
    fbq?: any;
  }
}

const SUPPORT_NUMBER = "8120758780";
export const SUPPORT_CHAT_URL = `https://wa.me/${SUPPORT_NUMBER}?text=${encodeURIComponent("Hello, I need some information.")}`;

// GPU-composited pulse ring (uses transform + opacity instead of box-shadow repaints)
const pulseRing = keyframes`
  0% { transform: scale(0.95); opacity: 0.55; }
  70% { transform: scale(1.42); opacity: 0; }
  100% { transform: scale(1.42); opacity: 0; }
`;

const WhatsAppButton = memo(() => {
  const pathname = usePathname();
  const prefersReducedMotion = usePrefersReducedMotion();

  const handleWhatsAppClick = useCallback(() => {
    // Meta Pixel Event Tracking
    if (window.fbq) {
      window.fbq("track", "Contact", { method: "WhatsApp" });
    }
  }, []);

  if (
    pathname?.startsWith("/dashboard") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/signUp" ||
    pathname?.startsWith("/checkout")
  ) {
    return null;
  }

  return (
    <Box
      // On phones it covered the Add buttons, so there the side menu and Account open the chat
      display={{ base: pathname === "/contact-us" ? "block" : "none", md: "block" }}
      position="fixed"
      bottom={{
        base: "76px",
        md: "28px",
      }}
      right={{ base: "12px", md: "24px" }}
      zIndex={990}
    >
      <Tooltip
        label="Chat with us!"
        placement="left"
        hasArrow
        bg="white"
        color="gray.800"
        borderRadius="md"
        px={3}
        py={2}
        boxShadow="lg"
        fontSize="sm"
        fontWeight="bold"
      >
        <a
          href={SUPPORT_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          id="whatsapp-button"
          style={{ display: "block" }}
        >
          {/* 🔥 2. The relative container holds the animated pseudo-element */}
          <Box
            position="relative"
            w={{ base: "44px", md: "64px" }}
            h={{ base: "44px", md: "64px" }}
            display="flex"
            justifyContent="center"
            alignItems="center"
            _before={
              prefersReducedMotion
                ? undefined
                : {
                    content: "''",
                    position: "absolute",
                    inset: 0,
                    borderRadius: "full",
                    bg: "rgba(37, 211, 102, 0.35)",
                    animation: `${pulseRing} 2.5s infinite cubic-bezier(0.455, 0.03, 0.515, 0.955)`,
                    pointerEvents: "none",
                    zIndex: -1,
                  }
            }
          >
            <IconButton
              aria-label="WhatsApp"
              icon={<FaWhatsapp size={32} />}
              w="100%"
              h="100%"
              borderRadius="full"
              color="white"
              // Uses official WhatsApp colors with a subtle gradient
              bgGradient="linear(to-br, #25D366, #128C7E)"
              boxShadow="0 4px 14px rgba(37, 211, 102, 0.4)"
              transition="all 0.3s ease"
              _hover={{
                transform: "scale(1.1) rotate(-5deg)",
                boxShadow: "0 6px 20px rgba(37, 211, 102, 0.6)",
              }}
              _active={{
                transform: "scale(0.95)",
              }}
            />
          </Box>
        </a>
      </Tooltip>
    </Box>
  );
});
WhatsAppButton.displayName = "WhatsAppButton";

export default WhatsAppButton;
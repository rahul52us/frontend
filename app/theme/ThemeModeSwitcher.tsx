"use client";

import { Box, IconButton, IconButtonProps, Tooltip, useColorModeValue } from "@chakra-ui/react";
import React, { memo, useCallback } from "react";
import { FiMoon, FiSun } from "react-icons/fi";
import { useAppTheme } from "./ThemeContext";

export interface ThemeModeSwitcherProps {
  size?: IconButtonProps["size"];
}

/**
 * Single-click Theme Toggle — Light ↔ Dark.
 * Pure CSS GPU transform transition (zero framer-motion runtime).
 */
export const ThemeModeSwitcher: React.FC<ThemeModeSwitcherProps> = memo(({ size }) => {
  const { resolvedTheme, setMode } = useAppTheme();
  const isDark = resolvedTheme === "dark";

  const toggle = useCallback(() => setMode(isDark ? "light" : "dark"), [isDark, setMode]);

  const textBtn = useColorModeValue("gray.700", "gray.200");
  const hoverBg = useColorModeValue("gray.100", "rgba(255, 255, 255, 0.1)");

  return (
    <Tooltip label={isDark ? "Switch to Light" : "Switch to Dark"} openDelay={300}>
      <IconButton
        aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        onClick={toggle}
        size={size || "sm"}
        variant="ghost"
        color={textBtn}
        borderRadius="full"
        _hover={{
          color: "var(--color-primary)",
          bg: hoverBg,
        }}
        _active={{ transform: "scale(0.92)" }}
        icon={
          <Box position="relative" width="18px" height="18px">
            <Box
              position="absolute"
              inset={0}
              display="flex"
              alignItems="center"
              justifyContent="center"
              transform={isDark ? "rotate(0deg) scale(1)" : "rotate(90deg) scale(0.4)"}
              opacity={isDark ? 1 : 0}
              transition="transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease"
              pointerEvents="none"
            >
              <FiMoon size={18} />
            </Box>
            <Box
              position="absolute"
              inset={0}
              display="flex"
              alignItems="center"
              justifyContent="center"
              transform={isDark ? "rotate(-90deg) scale(0.4)" : "rotate(0deg) scale(1)"}
              opacity={isDark ? 0 : 1}
              transition="transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease"
              pointerEvents="none"
            >
              <FiSun size={18} />
            </Box>
          </Box>
        }
      />
    </Tooltip>
  );
});
ThemeModeSwitcher.displayName = "ThemeModeSwitcher";

export default ThemeModeSwitcher;
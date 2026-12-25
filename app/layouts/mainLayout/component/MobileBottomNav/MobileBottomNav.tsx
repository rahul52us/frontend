'use client';

import { Badge, Box, Flex, Icon, Text } from '@chakra-ui/react';
import { keyframes } from '@emotion/react';
import { observer } from 'mobx-react-lite';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  FiGrid,
  FiHome,
  FiShoppingBag,
  FiShoppingCart,
  FiUser,
} from 'react-icons/fi';
import stores from '../../../../store/stores';

const cartBounceKeyframes = keyframes`
  0% { transform: scale(1) rotate(0deg); }
  30% { transform: scale(1.28) rotate(-8deg); }
  65% { transform: scale(0.92) rotate(6deg); }
  100% { transform: scale(1) rotate(0deg); }
`;

const navItems = [
  { label: 'Categories', icon: FiGrid, path: '/categories' },
  { label: 'Shops', icon: FiShoppingBag, path: '/shops' },
  { label: 'Home', icon: FiHome, path: '/', isCenter: true },
  { label: 'Cart', icon: FiShoppingCart, path: '/cart', isCart: true },
  { label: 'Account', icon: FiUser, path: '/account', isAccount: true },
];

const MobileBottomNav = observer(() => {
  const router = useRouter();
  const pathname = usePathname();
  const { cartStore, auth } = stores;

  const [cartBounce, setCartBounce] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const prevCartCount = useRef(cartStore?.totalItems || 0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Trigger a spring bounce on the Cart icon whenever items are added
  useEffect(() => {
    const currentCount = cartStore?.totalItems || 0;
    if (currentCount > prevCartCount.current) {
      setCartBounce(true);
      const timer = setTimeout(() => setCartBounce(false), 450);
      prevCartCount.current = currentCount;
      return () => clearTimeout(timer);
    }
    prevCartCount.current = currentCount;
  }, [cartStore?.totalItems]);

  // CSS-first tokens so SSR/first-paint matches data-theme="dark" immediately
  const activeColor = 'var(--color-primary)';
  const inactiveColor = 'var(--color-text-muted)';
  const centerRingBg = 'var(--color-surface)';

  const isTabActive = (item: (typeof navItems)[0]) => {
    if (item.isCart) {
      return Boolean(cartStore?.isCartOpen) || pathname === '/cart';
    }
    if (item.path === '/') {
      return pathname === '/' && !cartStore?.isCartOpen;
    }
    return pathname?.startsWith(item.path) && !cartStore?.isCartOpen;
  };

  const handleNavClick = (item: (typeof navItems)[0]) => {
    if (item.isCart) {
      cartStore?.openCart?.();
      return;
    }
    if (cartStore?.isCartOpen) {
      cartStore?.closeCart?.();
    }
    if (item.isAccount && !auth?.user) {
      router.push('/login');
      return;
    }
    router.push(item.path);
  };

  const totalCartItems = cartStore?.totalItems || 0;

  if (pathname?.startsWith('/checkout')) {
    return null;
  }

  return (
    <Box
      as="nav"
      aria-label="Mobile Bottom Navigation"
      position="fixed"
      bottom={0}
      left={0}
      right={0}
      zIndex={1200}
      display={{ base: 'block', md: 'none' }}
      bg="rgba(255, 255, 255, 0.94)"
      _dark={{ bg: 'rgba(11, 17, 32, 0.94)', borderColor: 'rgba(255, 255, 255, 0.1)' }}
      backdropFilter="blur(16px)"
      borderTop="1px solid"
      borderColor="rgba(226, 232, 240, 0.9)"
      boxShadow="0 -4px 20px rgba(0, 0, 0, 0.05)"
      pb="max(env(safe-area-inset-bottom, 0px), 8px)"
      pt={0}
      transition="background-color 0.2s ease, border-color 0.2s ease"
    >
      <Flex
        w="full"
        maxW="540px"
        mx="auto"
        h="56px"
        justify="space-around"
        align="center"
        px={1.5}
        position="relative"
      >
        {navItems.map((item) => {
          const isActive = isTabActive(item);

          // ─── CENTER ELEVATED HOME BUTTON ────────────────────────────────
          if (item.isCenter) {
            return (
              <Flex
                key={item.label}
                flex="1"
                direction="column"
                align="center"
                justify="center"
                position="relative"
                h="full"
                as="button"
                type="button"
                cursor="pointer"
                sx={{ touchAction: 'manipulation' }}
                onClick={() => handleNavClick(item)}
                aria-label="Home"
                _focus={{ outline: 'none' }}
              >
                {/* Elevated Floating Circle */}
                <Flex
                  mt="-20px"
                  w="48px"
                  h="48px"
                  borderRadius="full"
                  bg={centerRingBg}
                  p="3px"
                  boxShadow="0 -3px 12px rgba(6, 95, 104, 0.16)"
                  align="center"
                  justify="center"
                  transform={isActive ? 'translateY(-2px)' : 'translateY(0)'}
                  _active={{ transform: 'scale(0.9)' }}
                  transition="transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)"
                >
                  <Flex
                    w="full"
                    h="full"
                    borderRadius="full"
                    bgGradient={
                      isActive
                        ? 'linear(to-tr, var(--color-primary), var(--color-secondary))'
                        : 'linear(to-tr, gray.800, gray.700)'
                    }
                    color="white"
                    align="center"
                    justify="center"
                    boxShadow={
                      isActive
                        ? '0 8px 20px -4px var(--color-primary-soft)'
                        : '0 6px 14px -4px rgba(0, 0, 0, 0.25)'
                    }
                    transition="all 0.25s ease"
                  >
                    <Icon as={item.icon} boxSize="20px" strokeWidth={2.3} />
                  </Flex>
                </Flex>

                <Text
                  fontSize="10px"
                  fontWeight={isActive ? '800' : '600'}
                  color={isActive ? activeColor : inactiveColor}
                  mt={0.5}
                  lineHeight="1"
                  letterSpacing="-0.01em"
                >
                  {item.label}
                </Text>
              </Flex>
            );
          }

          // ─── SIDE TABS (Categories, Shops, Cart, Account) ───────────────
          return (
            <Flex
              key={item.label}
              as="button"
              type="button"
              flex="1"
              h="50px"
              direction="column"
              align="center"
              justify="center"
              position="relative"
              cursor="pointer"
              sx={{ touchAction: 'manipulation' }}
              borderRadius="xl"
              onClick={() => handleNavClick(item)}
              _active={{ transform: 'scale(0.92)' }}
              transition="transform 0.15s ease"
              aria-label={item.label}
            >
              {/* Icon Wrapper with Cart Badge & CSS Spring Animation */}
              <Box
                position="relative"
                zIndex={1}
                animation={item.isCart && cartBounce ? `${cartBounceKeyframes} 0.4s ease` : undefined}
                transform={isActive ? 'translateY(-1.5px) scale(1.08)' : 'none'}
                transition="transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)"
              >
                <Icon
                  as={item.icon}
                  boxSize="19px"
                  color={isActive ? activeColor : inactiveColor}
                  strokeWidth={isActive ? 2.4 : 2}
                  transition="color 0.2s ease"
                />

                {/* Live Cart Counter Badge */}
                {item.isCart && isMounted && totalCartItems > 0 && (
                  <Badge
                    position="absolute"
                    top="-6px"
                    right="-10px"
                    bgGradient="linear(to-r, orange.500, red.500)"
                    color="white"
                    borderRadius="full"
                    fontSize="9px"
                    fontWeight="800"
                    px={1.5}
                    minW="17px"
                    h="17px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    border="2px solid"
                    borderColor={centerRingBg}
                    boxShadow="xs"
                  >
                    {totalCartItems > 9 ? '9+' : totalCartItems}
                  </Badge>
                )}

                {/* Logged-In Online Dot on Account Icon */}
                {item.isAccount && isMounted && Boolean(auth?.user) && (
                  <Box
                    position="absolute"
                    top="-2px"
                    right="-3px"
                    w="7px"
                    h="7px"
                    borderRadius="full"
                    bg="green.500"
                    border="1.5px solid"
                    borderColor={centerRingBg}
                  />
                )}
              </Box>

              {/* Tab Label */}
              <Text
                position="relative"
                zIndex={1}
                fontSize="10px"
                fontWeight={isActive ? '700' : '500'}
                color={isActive ? activeColor : inactiveColor}
                mt={0}
                lineHeight="1"
                letterSpacing="-0.01em"
                transition="color 0.2s ease"
              >
                {item.label}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
});

export default MobileBottomNav;
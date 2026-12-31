'use client';

import type { BoxProps } from '@chakra-ui/react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
  Skeleton,
  Text,
  useBreakpointValue,
  useColorModeValue,
  usePrefersReducedMotion,
  useToast,
  VisuallyHidden,
  VStack,
} from '@chakra-ui/react';
import { keyframes } from '@emotion/react';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';
import type { IconType } from 'react-icons';
import {
  FaBabyCarriage,
  FaBook,
  FaCamera,
  FaGamepad,
  FaGift,
  FaHeart,
  FaHome,
  FaMobileAlt,
  FaRegHeart,
  FaShoePrints,
  FaShoppingBag,
  FaStar,
  FaTshirt,
} from 'react-icons/fa';
import {
  FiArrowRight,
  FiCheck,
  FiMaximize2,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTruck,
  FiZap,
} from 'react-icons/fi';
import categoryStore from '../../../../store/categoryStore/categoryStore';
import { shopStore } from '../../../../store/shopStore/shopStore';
import stores from '../../../../store/stores';
import { getProductPath, needsVariantChoice } from "../../../../utils/productSkus";

/* ============================================================
   Types + dummy data
   ============================================================ */
type ShopCategory = 'Electronics' | 'Fashion' | 'Lifestyle' | 'Accessories' | 'Gadgets';
type Filter = 'All' | ShopCategory;
type Variant = 'tall' | 'std' | 'mini' | 'wide';
interface Tint { l: string; d: string }

interface Product {
  id: string;
  productId?: string;
  skus?: any[];
  name: string;
  category: ShopCategory;
  price: number;
  compareAt: number;
  rating: number;
  reviews: number;
  image: string;
  blurb: string;
  tag?: string;
  isNew?: boolean;
}

const CURRENCY = { locale: 'en-IN', code: 'INR' }; // change to localise prices
const money = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0,
});
const fmt = (n: number) => money.format(n);
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const pct = (p: Product) => Math.round((1 - p.price / p.compareAt) * 100);

const img = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

const HERO: Product = {
  id: 'hero-aria',
  name: 'Aria Max',
  category: 'Electronics',
  price: 14999,
  compareAt: 21999,
  rating: 4.8,
  reviews: 2143,
  image: img('1505740420928-5e560c06d30e', 1000),
  blurb: 'Wireless noise-cancelling headphones with 40-hour battery and studio-tuned sound.',
  tag: "Editor's pick",
};

const PRODUCTS: Product[] = [
  { id: 'p-watch', name: 'Chrono Steel Watch', category: 'Accessories', price: 8499, compareAt: 12999, rating: 4.6, reviews: 980, image: img('1523275335684-37898b6baf30'), blurb: 'Brushed steel case, sapphire glass and a 5-year warranty.', tag: 'Bestseller' },
  { id: 'p-sneaker', name: 'Pulse Runner Sneakers', category: 'Fashion', price: 6299, compareAt: 8999, rating: 4.7, reviews: 1320, image: img('1542291026-7eec264c27ff'), blurb: 'Light foam midsole with a breathable knit upper for all-day wear.', isNew: true },
  { id: 'p-camera', name: 'Frame 35 Mirrorless', category: 'Electronics', price: 52999, compareAt: 59999, rating: 4.9, reviews: 412, image: img('1516035069371-29a1b244cc32'), blurb: '24MP sensor, 4K video and fast autofocus in a compact body.' },
  { id: 'p-shades', name: 'Solar Shade Sunglasses', category: 'Accessories', price: 2499, compareAt: 3999, rating: 4.5, reviews: 640, image: img('1572635196237-14b3f281503f'), blurb: 'Polarised lenses with UV400 protection and a featherweight frame.', isNew: true },
  { id: 'p-pack', name: 'Trail Day Backpack', category: 'Fashion', price: 3799, compareAt: 5499, rating: 4.6, reviews: 770, image: img('1553062407-98eeb64c6a62'), blurb: 'Water-resistant 24L pack with a padded laptop sleeve.' },
  { id: 'p-smartwatch', name: 'Orbit Smart Watch', category: 'Gadgets', price: 11999, compareAt: 15999, rating: 4.4, reviews: 1510, image: img('1546868871-7041f2a55e12'), blurb: 'AMOLED display, GPS, heart-rate tracking and 7-day battery.', tag: 'Hot', isNew: true },
  { id: 'p-speaker', name: 'Echo Cube Speaker', category: 'Gadgets', price: 4999, compareAt: 6999, rating: 4.5, reviews: 860, image: img('1608043152269-423dbba4e7e8'), blurb: 'Pocket-sized 360° sound with 12 hours of playtime.' },
  { id: 'p-planter', name: 'Fern & Clay Planter', category: 'Lifestyle', price: 1299, compareAt: 1799, rating: 4.7, reviews: 305, image: img('1485955900006-10f4d324d411'), blurb: 'Hand-finished ceramic planter with a drainage tray.' },
  { id: 'p-mug', name: 'Slow Morning Mug Set', category: 'Lifestyle', price: 899, compareAt: 1299, rating: 4.8, reviews: 1180, image: img('1514228742587-6b1558fcca3d'), blurb: 'Set of two stoneware mugs, dishwasher and microwave safe.' },
  { id: 'p-jacket', name: 'Moto Leather Jacket', category: 'Fashion', price: 12999, compareAt: 17999, rating: 4.6, reviews: 276, image: img('1551028719-00167b16eac5'), blurb: 'Full-grain leather with a quilted lining and YKK zips.' },
  { id: 'p-keys', name: 'K75 Mechanical Keyboard', category: 'Gadgets', price: 7499, compareAt: 9499, rating: 4.7, reviews: 534, image: img('1587829741301-dc798b83add3'), blurb: 'Hot-swappable switches, gasket mount and wireless mode.', isNew: true },
  { id: 'p-parfum', name: 'Maison Eau de Parfum', category: 'Lifestyle', price: 3299, compareAt: 4499, rating: 4.6, reviews: 421, image: img('1541643600914-78b084683601'), blurb: 'Warm amber and cedar, 50ml, long-lasting.' },
  { id: 'p-tote', name: 'Everyday Leather Tote', category: 'Accessories', price: 5499, compareAt: 7999, rating: 4.5, reviews: 389, image: img('1548036328-c9fa89d128fa'), blurb: 'Structured tote with an inner zip pocket and suede lining.' },
  { id: 'p-laptop', name: 'Slate Pro 14 Laptop', category: 'Electronics', price: 74999, compareAt: 84999, rating: 4.8, reviews: 698, image: img('1496181133206-80ce9b88a853'), blurb: '14" 2.8K display, 16GB RAM, all-day battery.' },
  { id: 'p-phone', name: 'Nova X Smartphone', category: 'Electronics', price: 29999, compareAt: 34999, rating: 4.5, reviews: 1904, image: img('1511707171634-5f897ff02aa9'), blurb: '120Hz OLED, 50MP dual camera and 65W fast charging.' },
];

const FILTERS: Filter[] = ['All', 'Electronics', 'Fashion', 'Lifestyle', 'Accessories', 'Gadgets'];

/* ============================================================
   Design tokens + motion
   ============================================================ */
const C = { ultra: '#3A36E8', citron: '#D8F34A', coral: '#FF5A5F', ink: '#13152B', mist: '#ffffffff', night: '#0B0D1A' };
const TINTS: Tint[] = [
  { l: '#E3E0FF', d: '#25225C' },
  { l: '#DDF5E8', d: '#173A2E' },
  { l: '#FFE1DE', d: '#46211F' },
  { l: '#FFF0C2', d: '#3F3513' },
  { l: '#DCEBFF', d: '#17304F' },
];
const surface = { bg: 'white', color: C.ink, _dark: { bg: '#171A33', color: '#F2F3FF' } };
const mutedText = { color: '#5B6078', _dark: { color: '#9AA0BF' } };

const fadeUp = keyframes`from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}`;
const pop = keyframes`0%{transform:scale(1)}40%{transform:scale(1.32)}100%{transform:scale(1)}`;
const floatY = keyframes`0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-5px) rotate(-4deg)}`;
const sweep = keyframes`from{transform:translateX(-100%)}to{transform:translateX(100%)}`;

const LIFT = {
  '@media (hover: hover) and (prefers-reduced-motion: no-preference)': {
    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 18px 40px rgba(19,21,43,.18)' },
  },
};

const useMotion = () => {
  const reduced = usePrefersReducedMotion();
  return { reduced, anim: (v: string) => (reduced ? undefined : v) };
};

const useParallax = (ref: React.RefObject<HTMLElement>, strength: number, disabled: boolean) => {
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || disabled) return;

    let raf = 0;
    let listening = false;
    const update = () => {
      raf = 0;
      const r = host.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.transform = `translate3d(0, ${(-p * strength).toFixed(1)}px, 0) scale(1.1)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const startListening = () => {
      if (listening) return;
      listening = true;
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
    };
    const stopListening = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      startListening();
      return stopListening;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) startListening();
        else stopListening();
      },
      { rootMargin: '150px' }
    );
    observer.observe(host);

    return () => {
      observer.disconnect();
      stopListening();
    };
  }, [ref, strength, disabled]);
};

// Isolated countdown digits that tick only while visible and tab-active
const CountdownDigits = memo(({ seconds }: { seconds: number }) => {
  const [left, setLeft] = useState(seconds);
  const timerRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(true);

  useEffect(() => {
    const el = timerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (visibleRef.current && (typeof document === 'undefined' || !document.hidden)) {
        setLeft((s) => (s > 0 ? s - 1 : seconds));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const [h, m, s] = [
    Math.floor(left / 3600),
    Math.floor((left % 3600) / 60),
    left % 60,
  ].map((n) => String(n).padStart(2, '0'));

  return (
    <HStack
      ref={timerRef}
      spacing="6px"
      align="flex-start"
      aria-label={`Sale ends in ${h} hours ${m} minutes ${s} seconds`}
      role="timer"
    >
      {[[h, 'hr'], [m, 'min'], [s, 'sec']].map(([v, l]) => (
        <Flex key={l} direction="column" align="center" justify="center" bg={C.ink} color={C.citron} borderRadius="12px" w={{ base: '38px', md: '56px' }} h={{ base: '48px', md: '72px' }}>
          <Text fontSize={{ base: '18px', md: '28px' }} fontWeight={700} lineHeight={1} sx={{ fontVariantNumeric: 'tabular-nums' }}>{v}</Text>
          <Text fontSize="9px" opacity={0.7}>{l}</Text>
        </Flex>
      ))}
    </HStack>
  );
});
CountdownDigits.displayName = 'CountdownDigits';

/* ============================================================
   Helpers (existing category logic)
   ============================================================ */
const getCategoryIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('fruit') || lower.includes('vegetable')) return FaGift;
  if (lower.includes('sweet') || lower.includes('dessert')) return FaStar;
  if (lower.includes('beauty')) return FaHeart;
  if (lower.includes('snack')) return FaShoppingBag;
  if (lower.includes('mobile') || lower.includes('electronics')) return FaMobileAlt;
  if (lower.includes('clothing') || lower.includes('fashion')) return FaTshirt;
  if (lower.includes('shoe') || lower.includes('footwear')) return FaShoePrints;
  if (lower.includes('home') || lower.includes('decor')) return FaHome;
  if (lower.includes('baby') || lower.includes('toy')) return FaBabyCarriage;
  if (lower.includes('game') || lower.includes('gaming')) return FaGamepad;
  if (lower.includes('book') || lower.includes('stationery')) return FaBook;
  if (lower.includes('camera') || lower.includes('audio')) return FaCamera;
  return FaGift;
};

const getCategoryColor = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('fruit')) return 'green';
  if (lower.includes('dairy')) return 'cyan';
  if (lower.includes('sweet')) return 'pink';
  if (lower.includes('beauty')) return 'purple';
  if (lower.includes('snack')) return 'orange';
  if (lower.includes('mobile')) return 'blue';
  if (lower.includes('clothing')) return 'teal';
  if (lower.includes('electronics')) return 'cyan';
  if (lower.includes('home')) return 'yellow';
  if (lower.includes('baby')) return 'pink';
  return 'blue';
};

const stableDiscount = (id: any) => 20 + ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 30);

const assignVariants = (n: number): Variant[] => {
  const out: Variant[] = [];
  let i = 0;
  let g = 0;
  while (i < n) {
    const r = n - i;
    const phase = g % 3;
    if (phase === 0 && r >= 3) { out.push('tall', 'std', 'mini'); i += 3; }
    else if (phase === 1 || r === 1) { out.push('wide'); i += 1; }
    else { out.push('std', 'std'); i += 2; }
    g += 1;
  }
  return out.slice(0, n);
};

const ROWS: Record<Variant, number> = { tall: 18, std: 12, mini: 6, wide: 9 };

/* ============================================================
   Small building blocks
   ============================================================ */
const SafeImage = memo(({
  src, alt, tint, icon = FiShoppingBag, ...rest
}: { src: string; alt: string; tint: Tint; icon?: IconType } & BoxProps) => {
  const hasSrc = Boolean(src);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(hasSrc ? 'loading' : 'error');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const { anim } = useMotion();

  useEffect(() => {
    if (!src) {
      setState('error');
      return;
    }
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setState('ok');
    } else {
      setState('loading');
    }
  }, [src]);

  return (
    <Box position="absolute" inset={0} overflow="hidden" bg={tint.l} _dark={{ bg: tint.d }} {...rest}>
      {hasSrc && state !== 'error' && (
        <Image
          ref={imgRef}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          ignoreFallback
          w="100%"
          h="100%"
          objectFit="contain"
          bg="white"
          p={2}
          opacity={state === 'ok' ? 1 : 0}
          transition="opacity .45s ease, transform .7s cubic-bezier(.2,.7,.2,1)"
          _groupHover={{ transform: 'scale(1.06)' }}
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
        />
      )}
      {state === 'loading' && (
        <Box position="absolute" inset={0} overflow="hidden" pointerEvents="none">
          <Box
            position="absolute"
            inset={0}
            bg="whiteAlpha.500"
            _dark={{ bg: 'whiteAlpha.100' }}
            animation={anim(`${sweep} 1.4s ease-in-out infinite`)}
            style={{ maskImage: 'linear-gradient(90deg, transparent, #000, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000, transparent)' }}
          />
        </Box>
      )}
      {state === 'error' && (
        <Flex position="absolute" inset={0} align="center" justify="center" color={C.ultra} _dark={{ color: 'whiteAlpha.700' }}>
          <Icon as={icon} boxSize="34%" maxW="64px" opacity={0.7} />
        </Flex>
      )}
    </Box>
  );
});
SafeImage.displayName = 'SafeImage';

const Hit = memo(({ label, onClick }: { label: string; onClick: () => void }) => (
  <chakra.button
    type="button"
    aria-label={label}
    onClick={onClick}
    position="absolute"
    inset={0}
    zIndex={1}
    borderRadius="inherit"
    _focusVisible={{ outline: '3px solid', outlineColor: C.ultra, outlineOffset: '-3px' }}
  />
));
Hit.displayName = 'Hit';

const Tile = memo(({ i = 0, children, ...rest }: BoxProps & { i?: number }) => {
  const { anim } = useMotion();
  return (
    <Box
      role="group"
      position="relative"
      overflow="hidden"
      animation={anim(`${fadeUp} .55s cubic-bezier(.2,.8,.2,1) backwards`)}
      style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}
      transition="transform .25s ease, box-shadow .25s ease"
      sx={LIFT}
      _active={{ transform: 'scale(.975)' }}
      {...rest}
    >
      {children}
    </Box>
  );
});
Tile.displayName = 'Tile';

const WishButton = memo(({ liked, onToggle, label, size = 38 }: { liked: boolean; onToggle: (_e: React.MouseEvent) => void; label: string; size?: number }) => {
  const { anim } = useMotion();
  return (
    <IconButton
      aria-label={label}
      aria-pressed={liked}
      onClick={onToggle}
      variant="unstyled"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      isRound
      boxSize={`${size}px`}
      minW={`${size}px`}
      bg="whiteAlpha.900"
      color={liked ? C.coral : C.ink}
      boxShadow="0 2px 10px rgba(19,21,43,.15)"
      animation={liked ? anim(`${pop} .35s ease`) : undefined}
      _active={{ transform: 'scale(.9)' }}
      icon={<Icon as={liked ? FaHeart : FaRegHeart} boxSize={size > 34 ? '16px' : '14px'} />}
    />
  );
});
WishButton.displayName = 'WishButton';

const AddButton = memo(({ added, onAdd, size = 36, label }: { added: boolean; onAdd: () => void; size?: number; label: string }) => {
  const { anim } = useMotion();
  return (
    <IconButton
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onAdd(); }}
      variant="unstyled"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      isRound
      boxSize={`${size}px`}
      minW={`${size}px`}
      bg={added ? '#1F9D63' : C.ink}
      color="white"
      _dark={{ bg: added ? '#1F9D63' : C.citron, color: added ? 'white' : C.ink }}
      animation={added ? anim(`${pop} .45s ease`) : undefined}
      transition="background .2s"
      _active={{ transform: 'scale(.9)' }}
      icon={<Icon as={added ? FiCheck : FiPlus} boxSize={size > 34 ? 5 : 4} />}
    />
  );
});
AddButton.displayName = 'AddButton';

const Rating = ({ p }: { p: Product }) =>
  p.reviews > 0 && p.rating > 0 ? (
    <HStack spacing="3px">
      <Icon as={FaStar} color="#F5B301" boxSize="11px" />
      <Text fontSize="11px" fontWeight={700}>{p.rating.toFixed(1)}</Text>
      <Text fontSize="11px" {...mutedText}>({compact.format(p.reviews)})</Text>
    </HStack>
  ) : null;

const Qty = ({ value, onChange }: { value: number; onChange: (_n: number) => void }) => (
  <HStack spacing={1} borderWidth="1px" borderColor="blackAlpha.200" _dark={{ borderColor: 'whiteAlpha.300' }} borderRadius="full" p="3px">
    <IconButton aria-label="Decrease quantity" onClick={() => onChange(value - 1)} variant="ghost" isRound size="sm" icon={<FiMinus />} />
    <Text minW="22px" textAlign="center" fontWeight={700} fontSize="15px" aria-live="polite">{value}</Text>
    <IconButton aria-label="Increase quantity" onClick={() => onChange(value + 1)} variant="ghost" isRound size="sm" icon={<FiPlus />} />
  </HStack>
);

/* ============================================================
   Bento tiles (memoized individually with primitive state props)
   ============================================================ */
interface TileHandlers {
  onLike: (_id: string, _e: React.MouseEvent) => void;
  onAdd: (_id: string, _qty?: number) => void;
  onOpen: (_p: Product) => void;
}

const HeroCard = memo(({ p, liked, added, onLike, onAdd, onOpen }: { p: Product; liked: boolean; added: boolean } & TileHandlers) => {
  const { anim, reduced } = useMotion();
  const parRef = useRef<HTMLDivElement>(null);
  useParallax(parRef, 22, reduced);
  const tint = TINTS[0];
  const handleLike = useCallback((e: React.MouseEvent) => onLike(p.id, e), [onLike, p.id]);
  const handleAdd = useCallback(() => onAdd(p.id), [onAdd, p.id]);
  const handleOpen = useCallback(() => onOpen(p), [onOpen, p]);
  return (
    <Tile
      order={0}
      gridColumn="span 2"
      gridRow={{ base: 'span 21', md: 'span 22' }}
      borderRadius="32px"
      bg={C.ultra}
      color="white"
    >
      <Text
        aria-hidden
        position="absolute"
        left="-6px"
        bottom={{ base: '62px', md: '70px' }}
        fontSize={{ base: '120px', md: '180px' }}
        fontWeight={900}
        lineHeight={0.8}
        letterSpacing="-0.06em"
        color="whiteAlpha.200"
        userSelect="none"
        pointerEvents="none"
      >
        featured
      </Text>

      <Box
        position="absolute"
        right={{ base: '-14px', md: '18px' }}
        top={{ base: '116px', md: '112px' }}
        w={{ base: '56%', md: '44%' }}
        sx={{ aspectRatio: '1' }}
        borderRadius="46% 54% 42% 58% / 52% 44% 56% 48%"
        overflow="hidden"
        boxShadow="0 24px 60px rgba(8,6,80,.45)"
        zIndex={0}
      >
        <Box ref={parRef} position="absolute" inset={0} willChange="transform" style={{ transform: 'scale(1.1)' }}>
          <SafeImage src={p.image} alt={p.name} tint={tint} icon={FiZap} />
        </Box>
      </Box>

      <Hit label={`Quick view ${p.name}`} onClick={handleOpen} />

      <Box position="absolute" top={{ base: '16px', md: '22px' }} left={{ base: '16px', md: '24px' }} zIndex={2} pointerEvents="none" maxW={{ base: '58%', md: '50%' }}>
        <Badge bg={C.citron} color={C.ink} borderRadius="full" px={3} py="3px" textTransform="none" fontSize="11px" fontWeight={700}>
          {p.tag}
        </Badge>
        <Heading as="h2" mt={2} fontSize={{ base: '15px', md: '20px' }} lineHeight={1.25} fontWeight={700} letterSpacing="-0.01em">
          {p.name}
        </Heading>
        <Text mt={2} fontSize={{ base: '12px', md: '14px' }} opacity={0.82} lineHeight={1.35} noOfLines={2}>
          {p.blurb}
        </Text>
      </Box>

      {p.reviews > 0 && p.rating > 0 && (
        <HStack
          position="absolute"
          right="14px"
          top={{ base: '76px', md: '24px' }}
          zIndex={2}
          bg="white"
          color={C.ink}
          borderRadius="full"
          px="10px"
          py="4px"
          spacing="4px"
          boxShadow="0 6px 18px rgba(8,6,80,.3)"
          pointerEvents="none"
        >
          <Icon as={FaStar} color="#F5B301" boxSize="12px" />
          <Text fontSize="12px" fontWeight={700}>{p.rating.toFixed(1)}</Text>
          <Text fontSize="11px" color="#5B6078">{compact.format(p.reviews)} reviews</Text>
        </HStack>
      )}

      <Box
        position="absolute"
        left="14px"
        bottom={{ base: '84px', md: '96px' }}
        zIndex={2}
        bg={C.citron}
        color={C.ink}
        borderRadius="18px"
        px="14px"
        py="8px"
        animation={anim(`${floatY} 4.5s ease-in-out infinite`)}
        style={reduced ? { transform: 'rotate(-4deg)' } : undefined}
        boxShadow="0 10px 24px rgba(8,6,80,.35)"
        pointerEvents="none"
      >
        <Text fontSize={{ base: '22px', md: '28px' }} fontWeight={900} lineHeight={1} letterSpacing="-0.03em">{fmt(p.price)}</Text>
        {pct(p) > 0 && (
          <>
            <Text fontSize="11px" textDecoration="line-through" opacity={0.65}>{fmt(p.compareAt)}</Text>
            <Box position="absolute" top="-10px" right="-12px" bg={C.coral} color="white" borderRadius="full" px="8px" py="2px" fontSize="11px" fontWeight={700}>
              -{pct(p)}%
            </Box>
          </>
        )}
      </Box>

      <HStack position="absolute" left="14px" right="14px" bottom="14px" spacing={2} zIndex={2}>
        <Button
          flex={1}
          minW={0}
          h="48px"
          borderRadius="full"
          bg={added ? '#1F9D63' : 'white'}
          color={added ? 'white' : C.ink}
          _hover={{ bg: added ? '#1F9D63' : C.citron }}
          _active={{ transform: 'scale(.97)' }}
          fontWeight={700}
          leftIcon={<Icon as={added ? FiCheck : FiShoppingBag} />}
          onClick={handleAdd}
        >
          {added ? 'Added' : 'Add to cart'}
        </Button>
        <IconButton
          aria-label={`Quick view ${p.name}`}
          onClick={handleOpen}
          flexShrink={0}
          h="48px"
          w="48px"
          isRound
          variant="outline"
          color="white"
          borderColor="whiteAlpha.600"
          _hover={{ bg: 'whiteAlpha.200' }}
          icon={<FiMaximize2 />}
        />
        <WishButton liked={liked} onToggle={handleLike} label={`Wishlist ${p.name}`} size={48} />
      </HStack>
    </Tile>
  );
});
HeroCard.displayName = 'HeroCard';

const PromoCard = memo(({ onShop }: { onShop: () => void }) => {
  return (
    <Tile
      order={1}
      gridColumn="span 2"
      gridRow={{ base: 'span 7', md: 'span 10' }}
      borderRadius="28px"
      bg={C.citron}
      color={C.ink}
      p={{ base: '14px', md: '24px' }}
    >
      <Text aria-hidden position="absolute" right="-6px" bottom={{ base: '-52px', md: '-70px' }} fontSize={{ base: '150px', md: '220px' }} fontWeight={900} lineHeight={1} opacity={0.14} transform="rotate(12deg)" pointerEvents="none">
        %
      </Text>
      <Flex h="100%" justify="space-between" align="stretch" position="relative" zIndex={1} gap={2}>
        <Flex direction="column" justify="space-between" minW={0}>
          <Box>
            <Heading as="h3" fontSize={{ base: '20px', md: '34px' }} fontWeight={700} letterSpacing="-0.03em" lineHeight={1}>
              Flash sale
            </Heading>
            <Text mt="4px" fontSize={{ base: '12px', md: '15px' }} fontWeight={600}>Up to 40% off gadgets</Text>
          </Box>
          <Button
            alignSelf="flex-start"
            size="sm"
            h="34px"
            px={4}
            borderRadius="full"
            bg={C.ink}
            color="white"
            _hover={{ bg: C.ultra }}
            _active={{ transform: 'scale(.96)' }}
            rightIcon={<FiArrowRight />}
            onClick={onShop}
          >
            Shop deals
          </Button>
        </Flex>
        <CountdownDigits seconds={2 * 3600 + 14 * 60 + 9} />
      </Flex>
    </Tile>
  );
});
PromoCard.displayName = 'PromoCard';

const JustInCard = memo(({ items, orderBase, onOpen, onAll }: { items: Product[]; orderBase: number; onOpen: (_p: Product) => void; onAll: () => void }) => (
  <Tile
    order={{ base: orderBase, md: 2 }}
    gridColumn="span 2"
    gridRow={{ base: 'span 10', md: 'span 12' }}
    borderRadius="28px"
    p={{ base: '14px', md: '20px' }}
    {...surface}
  >
    <Flex justify="space-between" align="center" mb="10px">
      <Text fontWeight={700} fontSize={{ base: '16px', md: '20px' }} letterSpacing="-0.02em">New this week</Text>
      <Button variant="link" size="xs" color={C.ultra} _dark={{ color: C.citron }} rightIcon={<FiArrowRight />} onClick={onAll}>All picks</Button>
    </Flex>
    <Box display="grid" gridTemplateColumns="repeat(3, minmax(0, 1fr))" gap="8px">
      {items.map((p, i) => (
        <chakra.button
          key={p.id}
          type="button"
          textAlign="left"
          onClick={() => onOpen(p)}
          aria-label={`Quick view ${p.name}`}
          role="group"
          minW={0}
          borderRadius="16px"
          _focusVisible={{ outline: '3px solid', outlineColor: C.ultra, outlineOffset: '2px' }}
          _active={{ transform: 'scale(.96)' }}
          transition="transform .2s"
        >
          <Box position="relative" h={{ base: '84px', md: '130px' }} borderRadius="16px" overflow="hidden">
            <SafeImage src={p.image} alt={p.name} tint={TINTS[(i + 2) % TINTS.length]} />
          </Box>
          <Text mt="5px" fontSize="12px" fontWeight={700} noOfLines={1}>{p.name}</Text>
          <Text fontSize="11px" fontWeight={700} color={C.ultra} _dark={{ color: C.citron }}>{fmt(p.price)}</Text>
        </chakra.button>
      ))}
    </Box>
  </Tile>
));
JustInCard.displayName = 'JustInCard';

const ProductTile = memo(({ p, variant, i, order, liked, added, onLike, onAdd, onOpen }: { p: Product; variant: Variant; i: number; order: number; liked: boolean; added: boolean } & TileHandlers) => {
  const tint = TINTS[i % TINTS.length];
  const disc = pct(p);
  const chip = p.tag || (disc > 0 ? `${disc}% off` : '');
  const isWide = variant === 'wide';
  const isMini = variant === 'mini';

  const handleLike = useCallback((e: React.MouseEvent) => onLike(p.id, e), [onLike, p.id]);
  const handleAdd = useCallback(() => onAdd(p.id), [onAdd, p.id]);
  const handleOpen = useCallback(() => onOpen(p), [onOpen, p]);

  const chipEl = chip ? (
    <Badge bg={p.tag ? C.citron : C.coral} color={p.tag ? C.ink : 'white'} borderRadius="full" px="8px" py="2px" fontSize="10px" fontWeight={700} textTransform="none" boxShadow="0 2px 8px rgba(19,21,43,.2)">
      {chip}
    </Badge>
  ) : null;

  if (isWide) {
    return (
      <Tile i={i} order={order} gridColumn="span 2" gridRow={`span ${ROWS.wide}`} borderRadius="26px" {...surface}>
        <Flex h="100%">
          <Box position="relative" w="46%" flexShrink={0}>
            <SafeImage src={p.image} alt={p.name} tint={tint} />
            <Box position="absolute" left="8px" bottom="8px" zIndex={2} pointerEvents="none">{chipEl}</Box>
          </Box>
          <Flex flex={1} minW={0} direction="column" justify="space-between" p="12px">
            <Box>
              <Text fontSize="11px" {...mutedText}>{p.category}</Text>
              <Text fontWeight={700} fontSize={{ base: '15px', md: '17px' }} lineHeight={1.15} noOfLines={2} letterSpacing="-0.01em">{p.name}</Text>
              <Box mt="4px"><Rating p={p} /></Box>
            </Box>
            <Flex justify="space-between" align="flex-end" gap={2}>
              <Box>
                <Text fontWeight={700} fontSize="16px" lineHeight={1.1}>{fmt(p.price)}</Text>
                {p.compareAt > p.price && (
                  <Text fontSize="11px" textDecoration="line-through" {...mutedText}>{fmt(p.compareAt)}</Text>
                )}
              </Box>
              <Box position="relative" zIndex={3}><AddButton added={added} onAdd={handleAdd} label={`Add ${p.name} to cart`} /></Box>
            </Flex>
          </Flex>
        </Flex>
        <Hit label={`Quick view ${p.name}`} onClick={handleOpen} />
        <Box position="absolute" top="8px" left="8px" zIndex={3}>
          <WishButton liked={liked} onToggle={handleLike} label={`Wishlist ${p.name}`} size={34} />
        </Box>
      </Tile>
    );
  }

  return (
    <Tile i={i} order={order} gridColumn="span 1" gridRow={`span ${ROWS[variant]}`} borderRadius={isMini ? '22px' : '26px'} bg={tint.l} _dark={{ bg: tint.d }}>
      <SafeImage src={p.image} alt={p.name} tint={tint} />
      <Hit label={`Quick view ${p.name}`} onClick={handleOpen} />

      <Box position="absolute" top="8px" left="8px" zIndex={2} pointerEvents="none">{chipEl}</Box>
      <Box position="absolute" top="6px" right="6px" zIndex={3}>
        <WishButton liked={liked} onToggle={handleLike} label={`Wishlist ${p.name}`} size={isMini ? 32 : 36} />
      </Box>

      {isMini ? (
        <Flex position="absolute" left="6px" right="6px" bottom="6px" justify="space-between" align="center" zIndex={2} pointerEvents="none">
          <Box borderRadius="full" px="10px" py="4px" fontSize="12px" fontWeight={700} {...surface}>{fmt(p.price)}</Box>
          <Box pointerEvents="auto" position="relative" zIndex={3}>
            <AddButton added={added} onAdd={handleAdd} size={32} label={`Add ${p.name} to cart`} />
          </Box>
        </Flex>
      ) : (
        <Box position="absolute" left="6px" right="6px" bottom="6px" zIndex={2} borderRadius="20px" p="10px" pointerEvents="none" {...surface}>
          {variant === 'tall' && <Rating p={p} />}
          <Text fontWeight={700} fontSize="13px" noOfLines={1} letterSpacing="-0.01em" mt={variant === 'tall' ? '2px' : 0}>{p.name}</Text>
          <Flex justify="space-between" align="center" mt="4px">
            <Box>
              <Text fontWeight={700} fontSize="15px" lineHeight={1.1}>{fmt(p.price)}</Text>
              <Text fontSize="11px" textDecoration="line-through" {...mutedText}>{fmt(p.compareAt)}</Text>
            </Box>
            <Box pointerEvents="auto" position="relative" zIndex={3}>
              <AddButton added={added} onAdd={handleAdd} label={`Add ${p.name} to cart`} />
            </Box>
          </Flex>
        </Box>
      )}
    </Tile>
  );
});
ProductTile.displayName = 'ProductTile';

/* ---------- API-driven category tile (existing data flow) ---------- */
const CategoryTile = memo(({
  cat, images, index, span, liked, onToggleLike, reduced,
}: { cat: any; images: string[]; index: number; span: number; liked: boolean; onToggleLike: (_id: string, _e: React.MouseEvent) => void; reduced: boolean }) => {
  const name: string = cat.name || 'Category';
  const colorScheme = getCategoryColor(name);
  const CatIcon = getCategoryIcon(name);
  const productCount = cat.productCount || cat.products?.length || 0;
  const discount = productCount > 10 ? `${stableDiscount(String(cat._id))}% off` : '';
  const tint = TINTS[(index + 1) % TINTS.length];
  const handleLike = useCallback((e: React.MouseEvent) => onToggleLike(cat._id, e), [onToggleLike, cat._id]);
  return (
    <Tile
      i={index}
      gridColumn={`span ${span}`}
      borderRadius="26px"
      h={{ base: '190px', md: '240px' }}
      bg={tint.l}
      _dark={{ bg: tint.d }}
    >
      {images.map((src, i) => (
        <SafeImage key={`${src}-${i}`} src={src} alt={i === 0 ? name : ''} tint={tint} icon={CatIcon} opacity={i === 0 ? 1 : 0} transition={reduced ? undefined : 'opacity .8s ease'} />
      ))}
      <Box position="absolute" inset={0} bgGradient="linear(to-b, rgba(0,0,0,0) 35%, rgba(10,12,30,.78) 100%)" pointerEvents="none" />
      <Badge position="absolute" top="10px" left="10px" colorScheme={colorScheme} variant="solid" borderRadius="full" px="8px" py="3px" fontSize="10px" textTransform="none" zIndex={2}>
        <HStack spacing="4px"><Icon as={CatIcon} boxSize="10px" /><Text>{cat.isFeatured ? 'Featured' : 'Trending'}</Text></HStack>
      </Badge>
      <Box position="absolute" top="6px" right="6px" zIndex={3}>
        <WishButton liked={liked} onToggle={handleLike} label={`Wishlist ${name}`} size={34} />
      </Box>
      <VStack position="absolute" left={0} right={0} bottom={0} p="12px" align="flex-start" spacing="4px" color="white" zIndex={2}>
        <Heading as="h3" fontSize={{ base: '18px', md: '22px' }} fontWeight={700} letterSpacing="-0.02em" noOfLines={1} w="100%">{name}</Heading>
        <Text fontSize="12px" opacity={0.9}>{productCount > 0 ? `${productCount}+ products` : 'Explore collection'}{discount ? ` · ${discount}` : ''}</Text>
        <Button size="sm" h="32px" variant="outline" color="white" borderColor="whiteAlpha.700" borderRadius="full" rightIcon={<FiArrowRight />} _hover={{ bg: 'white', color: C.ink }} _active={{ transform: 'scale(.96)' }}>
          Shop now
        </Button>
      </VStack>
    </Tile>
  );
});
CategoryTile.displayName = 'CategoryTile';

/* ============================================================
   Drawers
   ============================================================ */
const QuickView = ({
  product, isOpen, onClose, liked, onLike, added, onAdd,
}: { product: Product | null; isOpen: boolean; onClose: () => void; liked: boolean; onLike: (_e: React.MouseEvent) => void; added: boolean; onAdd: (_qty: number) => void }) => {
  const placement = (useBreakpointValue({ base: 'bottom', md: 'right' }) ?? 'bottom') as 'bottom' | 'right';
  const [qty, setQty] = useState(1);
  useEffect(() => { setQty(1); }, [product?.id]);
  if (!product) return null;
  const tint = TINTS[Math.abs(product.id.length) % TINTS.length];
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement={placement} size={placement === 'right' ? 'md' : 'full'}>
      <DrawerOverlay bg="blackAlpha.600" />
      <DrawerContent borderTopRadius={{ base: '28px', md: 0 }} borderLeftRadius={{ md: '28px' }} maxH={{ base: '92dvh', md: '100dvh' }} h={{ base: 'auto', md: '100dvh' }} mt="auto" {...surface}>
        <DrawerCloseButton zIndex={5} top="12px" right="12px" bg="whiteAlpha.900" color={C.ink} borderRadius="full" />
        <DrawerBody p={0} pb="env(safe-area-inset-bottom)">
          <Box position="relative" role="group" h={{ base: '270px', md: '380px' }}>
            <SafeImage src={product.image} alt={product.name} tint={tint} />
            <HStack position="absolute" left="14px" bottom="12px" spacing={2} zIndex={2}>
              <Badge bg={C.citron} color={C.ink} borderRadius="full" px="10px" py="3px" textTransform="none">{product.category}</Badge>
              <Badge bg={C.coral} color="white" borderRadius="full" px="10px" py="3px" textTransform="none">-{pct(product)}%</Badge>
            </HStack>
          </Box>
          <Box p="18px">
            <Flex justify="space-between" align="flex-start" gap={3}>
              <Box minW={0}>
                <Heading as="h3" fontSize="24px" fontWeight={700} letterSpacing="-0.03em" lineHeight={1.1}>{product.name}</Heading>
                <Box mt="6px"><Rating p={product} /></Box>
              </Box>
              <Box textAlign="right" flexShrink={0}>
                <Text fontSize="24px" fontWeight={900} letterSpacing="-0.03em" lineHeight={1}>{fmt(product.price)}</Text>
                <Text fontSize="12px" textDecoration="line-through" {...mutedText}>{fmt(product.compareAt)}</Text>
              </Box>
            </Flex>
            <Text mt="12px" fontSize="14px" lineHeight={1.5} {...mutedText}>{product.blurb}</Text>
            <HStack mt="12px" spacing={2} fontSize="12px" {...mutedText}>
              <Icon as={FiTruck} /><Text>Free delivery on orders over {fmt(999)}</Text>
            </HStack>
            <HStack mt="18px" spacing={3}>
              <Qty value={qty} onChange={(n) => setQty(Math.min(10, Math.max(1, n)))} />
              <Button
                flex={1}
                h="52px"
                borderRadius="full"
                fontWeight={700}
                bg={added ? '#1F9D63' : C.ink}
                color={added ? 'white' : 'white'}
                _dark={{ bg: added ? '#1F9D63' : C.citron, color: added ? 'white' : C.ink }}
                _hover={{}}
                _active={{ transform: 'scale(.97)' }}
                leftIcon={<Icon as={added ? FiCheck : FiShoppingBag} />}
                onClick={() => onAdd(qty)}
              >
                {added ? 'Added to cart' : `Add · ${fmt(product.price * qty)}`}
              </Button>
              <IconButton
                aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={liked}
                onClick={onLike}
                h="52px"
                w="52px"
                isRound
                variant="outline"
                color={liked ? C.coral : undefined}
                icon={<Icon as={liked ? FaHeart : FaRegHeart} />}
              />
            </HStack>
          </Box>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

const CartDrawer = ({
  isOpen, onClose, lines, onQty, onCheckout,
}: { isOpen: boolean; onClose: () => void; lines: { p: Product; qty: number }[]; onQty: (_id: string, _qty: number) => void; onCheckout: () => void }) => {
  const placement = (useBreakpointValue({ base: 'bottom', md: 'right' }) ?? 'bottom') as 'bottom' | 'right';
  const total = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement={placement} size={placement === 'right' ? 'md' : 'full'}>
      <DrawerOverlay bg="blackAlpha.600" />
      <DrawerContent borderTopRadius={{ base: '28px', md: 0 }} borderLeftRadius={{ md: '28px' }} maxH={{ base: '88dvh', md: '100dvh' }} h={{ base: 'auto', md: '100dvh' }} mt="auto" {...surface}>
        <DrawerCloseButton top="14px" right="14px" borderRadius="full" />
        <Box px="18px" pt="18px" pb="8px">
          <Heading as="h3" fontSize="22px" fontWeight={700} letterSpacing="-0.03em">Your cart</Heading>
        </Box>
        <DrawerBody px="18px" pb="calc(16px + env(safe-area-inset-bottom))">
          {lines.length === 0 ? (
            <Flex direction="column" align="center" py="40px" gap={3} textAlign="center">
              <Icon as={FiShoppingBag} boxSize={9} color={C.ultra} />
              <Text fontWeight={700}>Nothing here yet</Text>
              <Text fontSize="13px" {...mutedText}>Add something you like and it will show up here.</Text>
              <Button onClick={onClose} borderRadius="full" bg={C.ink} color="white" _hover={{ bg: C.ultra }}>Browse picks</Button>
            </Flex>
          ) : (
            <>
              {lines.map(({ p, qty }, i) => (
                <Flex key={p.id} gap={3} py="10px" align="center" borderBottomWidth="1px" borderColor="blackAlpha.100" _dark={{ borderColor: 'whiteAlpha.200' }}>
                  <Box position="relative" w="64px" h="64px" borderRadius="16px" overflow="hidden" flexShrink={0}>
                    <SafeImage src={p.image} alt={p.name} tint={TINTS[i % TINTS.length]} />
                  </Box>
                  <Box flex={1} minW={0}>
                    <Text fontWeight={700} fontSize="14px" noOfLines={1}>{p.name}</Text>
                    <Text fontSize="13px" fontWeight={700} color={C.ultra} _dark={{ color: C.citron }}>{fmt(p.price * qty)}</Text>
                  </Box>
                  <Qty value={qty} onChange={(n) => onQty(p.id, n)} />
                </Flex>
              ))}
              <Flex justify="space-between" align="baseline" mt="16px">
                <Text fontSize="14px" {...mutedText}>Subtotal</Text>
                <Text fontSize="22px" fontWeight={900} letterSpacing="-0.03em">{fmt(total)}</Text>
              </Flex>
              <Button mt="12px" w="100%" h="52px" borderRadius="full" fontWeight={700} bg={C.ink} color="white" _dark={{ bg: C.citron, color: C.ink }} _hover={{}} _active={{ transform: 'scale(.98)' }} rightIcon={<FiArrowRight />} onClick={onCheckout}>
                Checkout
              </Button>
            </>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

/* ============================================================
   Main component
   ============================================================ */
const BentoGridSection = observer(() => {
  const router = useRouter();
  const toast = useToast();
  const { anim, reduced } = useMotion();

  // existing data state
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set());
  const [categoryImages, setCategoryImages] = useState<Map<string, string[]>>(new Map());

  // new storefront state
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [qv, setQv] = useState<Product | null>(null);
  const [qvOpen, setQvOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
 const addTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const bg = useColorModeValue(C.mist, C.night);
  const skStart = useColorModeValue('#E3E0FF', '#25225C');
  const skEnd = useColorModeValue('#F3F2FF', '#34308A');

  const ALL_PRODUCTS = useMemo(() => [HERO, ...PRODUCTS], []);
  const cartCount = useMemo(() => Object.values(cart).reduce((a, b) => a + b, 0), [cart]);
  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({
          p: liveProducts.find((x) => x.id === id) || ALL_PRODUCTS.find((x) => x.id === id)!,
          qty,
        }))
        .filter((l) => l.p),
    [cart, liveProducts, ALL_PRODUCTS]
  );

  // 1. Fetch categories
  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        if (categoryStore.categories && categoryStore.categories.length > 0) {
          setCategories(categoryStore.categories);
          setLoading(false);
          return;
        }
        const res = await categoryStore.getTopCategories(7);
        if (!isMounted) return;
        if (res?.status === 'success' && Array.isArray(res.data)) {
          setCategories(res.data);
        } else if (Array.isArray(categoryStore.categories)) {
          setCategories(categoryStore.categories.filter((c: any) => !c.parent));
        } else {
          throw new Error('Invalid categories response');
        }
      } catch {
        if (!isMounted) return;
        toast({ title: 'Error', description: 'Failed to load categories', status: 'error', duration: 3000 });
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, [toast]);

  // 2. Map category images (normalizes object/string images without falling back to external placeholder requests)
  useEffect(() => {
    if (categories.length === 0) return;
    const entries: [string, string[]][] = categories.slice(0, 7).map((cat) => {
      const imgUrl = typeof cat.image === 'string' ? cat.image : cat.image?.url || '';
      return [cat._id, [imgUrl]];
    });
    setCategoryImages(new Map<string, string[]>(entries));
  }, [categories]);

  useEffect(() => () => { if (addTimer.current) clearTimeout(addTimer.current); }, []);

  const { auth, cartStore } = stores;

  useEffect(() => {
    const likedSet = new Set<string>(
      (auth?.wishlist || []).map((item: any) => String(item?._id || item?.product?._id || item))
    );
    setLikedItems(likedSet);
  }, [auth?.wishlist]);

  const toggleLike = useCallback(async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!auth?.token) {
      toast({
        title: 'Please login to save to wishlist',
        status: 'info',
        duration: 2500,
        isClosable: true,
      });
      router.push('/login');
      return;
    }
    const wasLiked = likedItems.has(id);
    setLikedItems((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(id);
      else next.add(id);
      return next;
    });
    try {
      await auth.toggleLikeProduct(id);
      toast({
        title: wasLiked ? 'Removed from wishlist' : 'Added to wishlist',
        status: 'success',
        duration: 1800,
      });
    } catch {
      setLikedItems((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(id);
        else next.delete(id);
        return next;
      });
    }
  }, [auth, likedItems, router, toast]);

  const addToCart = useCallback(async (id: string, qty = 1) => {
    const target = liveProducts.find((p) => p.id === id);
    if (!target) return;
    if (needsVariantChoice(target)) {
      router.push(getProductPath(target));
      return;
    }
    setCart((c) => ({ ...c, [id]: Math.min(10, (c[id] || 0) + qty) }));
    setJustAdded(id);
    if (addTimer.current) clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => setJustAdded(null), 1100);
    try {
      await cartStore.addToCart(
        {
          _id: target.id,
          productId: target.productId,
          name: target.name,
          price: target.compareAt || target.price,
          discountPrice: target.price,
          images: [target.image],
        },
        qty
      );
      toast({
        title: `${target.name} added to cart`,
        status: 'success',
        duration: 1800,
      });
    } catch (err: any) {
      toast({
        title: typeof err === 'string' ? err : err?.message || 'Could not add to cart',
        status: 'error',
        duration: 2500,
      });
    }
  }, [cartStore, liveProducts, router, toast]);

  const setQty = useCallback((id: string, qty: number) => {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(10, qty);
      return next;
    });
  }, []);

  const openQV = useCallback((p: Product) => {
    const targetId = p?.productId || p?.id;
    if (targetId && !targetId.startsWith('p-') && !targetId.startsWith('hero-')) {
      router.push(`/product?productId=${encodeURIComponent(targetId)}`);
      return;
    }
    setQv(p);
    setQvOpen(true);
  }, []);

  const shopDeals = useCallback(() => {
    setFilter('Gadgets');
    requestAnimationFrame(() => gridRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }));
  }, [reduced]);

  const handleFilterAll = useCallback(() => setFilter('All'), []);
  const handleCloseQV = useCallback(() => setQvOpen(false), []);
  const handleCloseCart = useCallback(() => setCartOpen(false), []);
  const handleCheckout = useCallback(() => {
    setCartOpen(false);
    router.push('/checkout');
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let list = await shopStore.getRecommendedProducts(14, "discovery");
        if (!Array.isArray(list) || list.length === 0) {
          const res = await shopStore.getAllProducts({ page: 1, limit: 14 });
          list = Array.isArray(res)
            ? res
            : res?.data?.products || res?.data || res?.products || [];
        }
        if (!active || !Array.isArray(list) || list.length === 0) return;
        const mapped: Product[] = list.map((p: any, idx: number) => {
          const basePrice = Number(p.price || 0);
          const discPrice = Number(p.discountPrice || 0);
          const effectivePrice = discPrice > 0 && discPrice < basePrice ? discPrice : basePrice;
          const compareAt = discPrice > 0 && discPrice < basePrice ? basePrice : effectivePrice;
          return {
            id: String(p._id || p.id || idx),
            productId: p.productId ? String(p.productId) : undefined,
            skus: p.skus,
            name: String(p.name || 'Product'),
            category: (p.category?.name || 'Electronics') as ShopCategory,
            price: effectivePrice,
            compareAt,
            rating: Number(p.ratings?.average || 0),
            reviews: Number(p.ratings?.count || 0),
            image: p.images?.[0] || HERO.image,
            blurb: String(p.description || p.category?.name || 'Featured local product'),
            tag: idx === 0 ? 'Recommended' : undefined,
            isNew: idx < 4,
          };
        });
        setLiveProducts(mapped);
      } catch {
        // ignore and keep empty state
      } finally {
        if (active) setProductsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sourceProducts = liveProducts;
  const heroProduct = liveProducts[0];
  const visible = useMemo(() => sourceProducts.filter((p) => filter === 'All' || p.category === filter), [sourceProducts, filter]);
  const variants = useMemo(() => assignVariants(visible.length), [visible.length]);
  const justIn = useMemo(() => sourceProducts.filter((p) => p.isNew).slice(0, 3), [sourceProducts]);
  const justInOrder = 10 + Math.min(3, visible.length) * 2 - 1;

  const catCount = Math.min(categories.length, 7);
  const catSpan = (i: number) => (i === 0 || (i === catCount - 1 && (catCount - 1) % 2 === 1) ? 2 : 1);

  return (
    <Box bg="transparent" color={C.ink} _dark={{ color: '#F2F3FF' }} position="relative" overflowX="clip" py={{ base: 4, md: 6 }}>
        {/* Header */}
        <Flex justify="space-between" align="center" mb={{ base: 3, md: 4 }} gap={3}>
          <Box minW={0}>
            <Heading as="h2" fontSize={{ base: 'lg', sm: 'xl', md: '2xl' }} fontWeight="800" letterSpacing="tight" lineHeight={1.2}>
              Fresh picks
            </Heading>
            <Text fontSize={{ base: 'xs', md: 'sm' }} {...mutedText} mt={0.5} noOfLines={1}>
              Handpicked tech, fashion and home finds
            </Text>
          </Box>
          <HStack spacing={2} flexShrink={0}>
            <Flex align="center" gap="5px" h="42px" px="12px" borderRadius="full" aria-label={`${likedItems.size} in wishlist`} {...surface}>
              <Icon as={FaHeart} color={C.coral} boxSize="14px" />
              <Text fontSize="13px" fontWeight={700}>{likedItems.size}</Text>
            </Flex>
            <Box position="relative">
              <IconButton
                aria-label={`Open cart, ${cartCount} items`}
                onClick={() => setCartOpen(true)}
                isRound
                h="42px"
                w="42px"
                bg={C.ink}
                color="white"
                _dark={{ bg: C.citron, color: C.ink }}
                _hover={{}}
                _active={{ transform: 'scale(.92)' }}
                icon={<FiShoppingBag size={18} />}
              />
              {cartCount > 0 && (
                <Flex
                  key={cartCount}
                  position="absolute"
                  top="-4px"
                  right="-4px"
                  minW="20px"
                  h="20px"
                  px="5px"
                  align="center"
                  justify="center"
                  borderRadius="full"
                  bg={C.coral}
                  color="white"
                  fontSize="11px"
                  fontWeight={700}
                  borderWidth="2px"
                  borderColor={bg}
                  animation={anim(`${pop} .4s ease`)}
                >
                  {cartCount}
                </Flex>
              )}
            </Box>
          </HStack>
        </Flex>

        {/* Filters */}
        <Flex wrap="wrap" gap="6px" mb="10px" role="group" display={{base:"none",md:"flex"}} aria-label="Filter products by category">
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <Button
                key={f}
                size="sm"
                h="34px"
                px="14px"
                borderRadius="full"
                fontWeight={700}
                fontSize="13px"
                aria-pressed={active}
                onClick={() => setFilter(f)}
                bg={active ? C.ink : 'white'}
                color={active ? 'white' : C.ink}
                borderWidth="1px"
                borderColor={active ? C.ink : 'blackAlpha.100'}
                _dark={{ bg: active ? C.citron : '#171A33', color: active ? C.ink : '#F2F3FF', borderColor: active ? C.citron : 'whiteAlpha.200' }}
                _hover={{}}
                _active={{ transform: 'scale(.95)' }}
                transition="background .2s, color .2s, transform .15s"
              >
                {f}
              </Button>
            );
          })}
        </Flex>
        <VisuallyHidden aria-live="polite">{`Showing ${visible.length} products`}</VisuallyHidden>

        {/* Bento grid */}
        {productsLoading && liveProducts.length === 0 ? (
          <Box
            display="grid"
            gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }}
            gap={{ base: '10px', md: '12px' }}
          >
            <Skeleton
              gridColumn={{ base: 'span 2', md: 'span 2' }}
              h={{ base: '280px', md: '360px' }}
              borderRadius="24px"
              startColor={skStart}
              endColor={skEnd}
            />
            <VStack gridColumn={{ base: 'span 2', md: 'span 2' }} spacing="12px" align="stretch">
              <Skeleton h={{ base: '130px', md: '174px' }} borderRadius="24px" startColor={skStart} endColor={skEnd} />
              <Skeleton h={{ base: '130px', md: '174px' }} borderRadius="24px" startColor={skStart} endColor={skEnd} />
            </VStack>
          </Box>
        ) : !heroProduct ? null : (
          <Box
            ref={gridRef}
            display="grid"
            gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }}
            gridAutoRows={{ base: '10px', md: '12px' }}
            gridAutoFlow="row dense"
            gap={{ base: '10px', md: '12px' }}
            scrollMarginTop="12px"
          >
            <HeroCard
              p={heroProduct}
              liked={likedItems.has(heroProduct.id)}
              added={justAdded === heroProduct.id}
              onLike={toggleLike}
              onAdd={addToCart}
              onOpen={openQV}
            />
            <PromoCard onShop={shopDeals} />
            <JustInCard items={justIn} orderBase={justInOrder} onOpen={openQV} onAll={handleFilterAll} />
            {visible.map((p, i) => (
              <ProductTile
                key={`${filter}-${p.id}`}
                p={p}
                variant={variants[i]}
                i={i}
                order={10 + i * 2}
                liked={likedItems.has(p.id)}
                added={justAdded === p.id}
                onLike={toggleLike}
                onAdd={addToCart}
                onOpen={openQV}
              />
            ))}
          </Box>
        )}

      {qvOpen && (
        <QuickView
          product={qv}
          isOpen={qvOpen}
          onClose={handleCloseQV}
          liked={qv ? likedItems.has(qv.id) : false}
          onLike={(e) => qv && toggleLike(qv.id, e)}
          added={qv ? justAdded === qv.id : false}
          onAdd={(qty) => qv && addToCart(qv.id, qty)}
        />
      )}
      {cartOpen && (
        <CartDrawer
          isOpen={cartOpen}
          onClose={handleCloseCart}
          lines={cartLines}
          onQty={setQty}
          onCheckout={handleCheckout}
        />
      )}
    </Box>
  );
});

export default BentoGridSection;
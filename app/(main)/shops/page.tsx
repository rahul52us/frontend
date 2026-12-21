'use client'

import { AddIcon, ArrowUpIcon, CloseIcon, SearchIcon } from '@chakra-ui/icons'
import {
  Box,
  Button,
  Container,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Fade,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  // keyframes,
  Select,
  Stack,
  Tag,
  TagCloseButton,
  TagLabel,
  Text,
  useBreakpointValue,
  useColorModeValue,
  useDisclosure,
  usePrefersReducedMotion,
  useToast,
  VStack,
} from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { observer } from 'mobx-react-lite'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { IconType } from 'react-icons'
import {
  FiCoffee,
  FiGrid,
  FiHeart,
  FiHome,
  FiMapPin,
  FiNavigation,
  FiPlusSquare,
  FiShoppingBag,
  FiShoppingCart,
  FiSliders,
  FiSmartphone,
} from 'react-icons/fi'
import { authentication } from '../../config/utils/routes'
import useDebounce from '../../component/config/component/customHooks/useDebounce'
import stores from '../../store/stores'
import ShopSection from '../component/shopSection/ShopSection'

/* ---------- keyframes ---------- */
const fadeSlideUp = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`
const float = keyframes`
  0%, 100% { transform: translateY(0) scale(1); }
  50%      { transform: translateY(-14px) scale(1.06); }
`
const pulseRing = keyframes`
  0%   { transform: scale(1);   opacity: 0.6; }
  100% { transform: scale(2.2); opacity: 0; }
`
const shimmer = keyframes`
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
`

/* ---------- static data ---------- */
const categories: { label: string; icon: IconType }[] = [
  { label: 'All Shops', icon: FiGrid },
  { label: 'Grocery', icon: FiShoppingCart },
  { label: 'Clothing', icon: FiShoppingBag },
  { label: 'Electronics', icon: FiSmartphone },
  { label: 'Restaurants', icon: FiCoffee },
  { label: 'Beauty', icon: FiHeart },
  { label: 'Home', icon: FiHome },
  { label: 'Pharmacy', icon: FiPlusSquare },
]
const radiusOptions = [2, 5, 10, 20, 50]

type GeoFilter = { lat: number | null; lng: number | null; radiusKm: number }
type ActiveTag = { key: string; label: string; onRemove: () => void }

const ShopsPage = observer(() => {
  const router = useRouter()
  const toast = useToast()
  const reduceMotion = usePrefersReducedMotion()
  const anim = (value: string) => (reduceMotion ? undefined : value)
  const isMobile = useBreakpointValue({ base: true, md: false }) ?? false
  const { isOpen, onOpen, onClose } = useDisclosure()
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const [toolbarHidden, setToolbarHidden] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [cityStateQuery, setCityStateQuery] = useState('')
  const [placeInput, setPlaceInput] = useState('')
  const debouncedPlaceInput = useDebounce(placeInput, 400)
  const [placePredictions, setPlacePredictions] = useState<any[]>([])
  const [showPredictions, setShowPredictions] = useState(false)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [radiusKm, setRadiusKm] = useState(5)
  const [sortBy, setSortBy] = useState<'distance' | 'latest'>('distance')
  const [geoFilter, setGeoFilter] = useState<GeoFilter>({ lat: null, lng: null, radiusKm: 5 })
  const lastY = useRef(0)
  const autocompleteServiceRef = useRef<any>(null)
  const geocoderRef = useRef<any>(null)

  /* ---------- theme tokens ---------- */
  const pageBg = useColorModeValue('gray.50', 'gray.900')
  const surface = useColorModeValue('white', 'gray.800')
  const stickyBg = useColorModeValue('rgba(255,255,255,0.88)', 'rgba(26,32,44,0.88)')
  const textColor = useColorModeValue('gray.800', 'white')
  const subTextColor = useColorModeValue('gray.600', 'gray.400')
  const borderColor = useColorModeValue('gray.200', 'whiteAlpha.200')
  const inputBg = useColorModeValue('gray.100', 'whiteAlpha.100')
  const heroGradient = useColorModeValue(
    'linear(to-br, #F5F3FF, #EFF6FF, #FDF2F8)',
    'linear(to-br, whiteAlpha.100, whiteAlpha.50)'
  )
  const bannerGradient = useColorModeValue('linear(to-r, #F5F3FF, #EFF6FF)', 'linear(to-r, whiteAlpha.100, whiteAlpha.50)')

  const geoActive = geoFilter.lat !== null && geoFilter.lng !== null

  /* ---------- effects ---------- */
  // scroll: show scroll-to-top + hide toolbar on scroll down (mobile only)
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY
      setShowScrollBtn(y > 300)
      if (isMobile) {
        const delta = y - lastY.current
        if (Math.abs(delta) > 8) {
          setToolbarHidden(delta > 0 && y > 160)
          lastY.current = y
        }
      } else {
        setToolbarHidden(false)
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isMobile])

  // ShopSection already debounces searchQuery; sync directly to avoid double-debounce lag
  useEffect(() => {
    setDebouncedQuery(searchQuery.trim())
  }, [searchQuery])

  useEffect(() => {
    setGeoFilter((prev) => ({ ...prev, radiusKm }))
  }, [radiusKm])

  // Initialize Google Maps Places Autocomplete + Geocoder for City/State/Area search
  useEffect(() => {
    if (typeof window === 'undefined') return
    if ((window as any).google?.maps?.places) {
      autocompleteServiceRef.current = new (window as any).google.maps.places.AutocompleteService()
      geocoderRef.current = new (window as any).google.maps.Geocoder()
      return
    }
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
    if (!apiKey) return
    const existingScript = document.getElementById('google-maps-script')
    if (!existingScript) {
      const script = document.createElement('script')
      script.id = 'google-maps-script'
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`
      script.async = true
      script.onload = () => {
        if ((window as any).google?.maps?.places) {
          autocompleteServiceRef.current = new (window as any).google.maps.places.AutocompleteService()
          geocoderRef.current = new (window as any).google.maps.Geocoder()
        }
      }
      document.head.appendChild(script)
    }
  }, [])

  // Fetch Google Maps place predictions using debounced input
  useEffect(() => {
    const q = debouncedPlaceInput.trim()
    if (q.length < 2) {
      setPlacePredictions([])
      return
    }
    if (!autocompleteServiceRef.current && (window as any).google?.maps?.places) {
      autocompleteServiceRef.current = new (window as any).google.maps.places.AutocompleteService()
      geocoderRef.current = new (window as any).google.maps.Geocoder()
    }
    if (!autocompleteServiceRef.current) return
    autocompleteServiceRef.current.getPlacePredictions(
      { input: q, componentRestrictions: { country: 'in' } },
      (predictions: any[], status: string) => {
        if (status === 'OK' && Array.isArray(predictions)) {
          setPlacePredictions(predictions.slice(0, 6))
        } else {
          setPlacePredictions([])
        }
      }
    )
  }, [debouncedPlaceInput])

  const handleSelectPlace = (prediction: any) => {
    const mainText = prediction?.structured_formatting?.main_text || prediction?.description?.split(',')[0] || ''
    setPlaceInput(mainText)
    setShowPredictions(false)
    setPlacePredictions([])

    if (!geocoderRef.current && (window as any).google?.maps?.Geocoder) {
      geocoderRef.current = new (window as any).google.maps.Geocoder()
    }
    if (!geocoderRef.current) {
      setCityStateQuery(mainText)
      return
    }

    geocoderRef.current.geocode({ placeId: prediction.place_id }, (results: any[], status: string) => {
      if (status === 'OK' && results?.[0]) {
        const res = results[0]
        let city = ''
        let state = ''
        for (const comp of res.address_components || []) {
          if (comp.types.includes('locality')) city = comp.long_name
          else if (!city && comp.types.includes('administrative_area_level_2')) city = comp.long_name
          if (comp.types.includes('administrative_area_level_1')) state = comp.long_name
        }
        const resolved = city || state || mainText
        setPlaceInput(resolved)
        setCityStateQuery(resolved)
      } else {
        setCityStateQuery(mainText)
      }
    })
  }

  const activeCoords =
    stores.auth.user?.location?.coordinates ||
    stores.auth.user?.coordinates ||
    stores.auth.guestLocation?.coordinates;
  const activeCoordKey = Array.isArray(activeCoords) && activeCoords.length === 2 ? activeCoords.join(',') : '';

  useEffect(() => {
    if (Array.isArray(activeCoords) && activeCoords.length === 2) {
      const [lng, lat] = activeCoords.map(Number);
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        setGeoFilter((prev) =>
          prev.lat === lat && prev.lng === lng ? prev : { ...prev, lat, lng }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCoordKey])

  // keep the active category chip centered in the scroll strip
  useEffect(() => {
    const el = document.getElementById(`cat-${activeCategory ?? 'All Shops'}`)
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [activeCategory])

  /* ---------- handlers ---------- */
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  const clearGeoFilter = () => {
    setGeoFilter((prev) => ({ lat: null, lng: null, radiusKm: prev.radiusKm }))
  }

  const clearAll = () => {
    clearGeoFilter()
    setSearchQuery('')
    setCityStateQuery('')
    setPlaceInput('')
    setPlacePredictions([])
    setDebouncedQuery('')
    setActiveCategory(null)
    setSortBy('distance')
    setRadiusKm(5)
  }

  const detectLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast({ title: 'Location not supported on this browser', status: 'error', duration: 3000, position: 'top' })
      return
    }

    setGeoLoading(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        setGeoFilter((prev) => ({ lat, lng, radiusKm: prev.radiusKm }))
        void stores.auth.updateCurrentLocation({ coordinates: [lng, lat] }).catch(() => {})
        setGeoLoading(false)
        toast({ title: 'Showing shops near you', status: 'success', duration: 2000, position: 'top' })
      },
      (error) => {
        setGeoLoading(false)
        toast({
          title: 'Could not get your location',
          description: error.message || 'Please allow location access and try again.',
          status: 'error',
          duration: 4000,
          position: 'top',
        })
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }, [toast])

  /* ---------- derived ---------- */
  const hasCityFilter = Boolean(cityStateQuery.trim())
  const activeFilterCount =
    (hasCityFilter ? 1 : geoActive ? 1 : 0) +
    (sortBy !== 'distance' ? 1 : 0) +
    (!hasCityFilter && radiusKm !== 5 ? 1 : 0)

  const activeTags = [
    hasCityFilter
      ? {
          key: 'city',
          label: `Location: ${cityStateQuery.trim()}`,
          onRemove: () => {
            setCityStateQuery('')
            setPlaceInput('')
          },
        }
      : geoActive && { key: 'geo', label: `Within ${radiusKm} km`, onRemove: clearGeoFilter },
    sortBy === 'latest' && { key: 'sort', label: 'Latest first', onRemove: () => setSortBy('distance') },
    activeCategory && { key: 'cat', label: activeCategory, onRemove: () => setActiveCategory(null) },
    searchQuery.trim() && { key: 'q', label: `“${searchQuery.trim()}”`, onRemove: () => setSearchQuery('') },
  ].filter(Boolean) as ActiveTag[]

  /* ---------- shared filter controls (inline on desktop, drawer on mobile) ---------- */
  const renderFilters = (vertical: boolean) => (
    <Stack
      direction={vertical ? 'column' : 'row'}
      spacing={vertical ? 6 : 2.5}
      align={vertical ? 'stretch' : 'center'}
    >
      {vertical && (
        <Box>
          <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={subTextColor} mb={2}>
            City or area
          </Text>
          <Input
            value={placeInput}
            onChange={(e) => {
              const val = e.target.value
              setPlaceInput(val)
              if (!val.trim()) setCityStateQuery('')
            }}
            onBlur={() => setCityStateQuery(placeInput.trim())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setCityStateQuery(placeInput.trim())
            }}
            placeholder="e.g. Mumbai, Andheri, Delhi..."
            size="sm"
            h="42px"
            borderRadius="xl"
            bg={inputBg}
            border="1px solid"
            borderColor={borderColor}
          />
        </Box>
      )}
      {!hasCityFilter && (
        <Box>
          {vertical && (
            <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={subTextColor} mb={2}>
              Distance
            </Text>
          )}
          <HStack spacing={1.5}>
            {radiusOptions.map((r) => {
              const active = radiusKm === r
              return (
                <Button
                  key={r}
                  flex={vertical ? 1 : undefined}
                  size="sm"
                  h="36px"
                  px={vertical ? 0 : 3}
                  borderRadius="full"
                  fontWeight="700"
                  fontSize="13px"
                  onClick={() => setRadiusKm(r)}
                  colorScheme={active ? 'brand' : 'gray'}
                  variant={active ? 'solid' : 'outline'}
                  transition="all 0.2s"
                  _active={{ transform: 'scale(0.95)' }}
                >
                  {r} km
                </Button>
              )
            })}
          </HStack>
        </Box>
      )}

      <Box>
        {vertical && (
          <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color={subTextColor} mb={2}>
            Sort by
          </Text>
        )}
        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'distance' | 'latest')}
          size="sm"
          h={vertical ? '44px' : '36px'}
          w={vertical ? 'full' : '160px'}
          borderRadius="full"
          borderColor={borderColor}
          bg={inputBg}
          fontWeight="600"
        >
          <option value="distance">Nearest first</option>
          <option value="latest">Latest first</option>
        </Select>
      </Box>

      <Box position="relative">
        <Button
          onClick={() => {
            setCityStateQuery('')
            setPlaceInput('')
            detectLocation()
          }}
          isLoading={geoLoading}
          loadingText="Detecting"
          leftIcon={<Icon as={FiNavigation} />}
          size="sm"
          h={vertical ? '44px' : '36px'}
          w={vertical ? 'full' : 'auto'}
          px={5}
          borderRadius="full"
          colorScheme="brand"
          variant={geoActive && !cityStateQuery ? 'solid' : 'outline'}
          fontWeight="700"
          transition="all 0.2s"
          _hover={{ transform: 'translateY(-1px)' }}
          _active={{ transform: 'scale(0.97)' }}
        >
          {geoActive && !cityStateQuery ? 'Near you' : 'Use my location'}
        </Button>
        {geoActive && !cityStateQuery && (
          <Box position="absolute" top="-2px" right="-2px" w="10px" h="10px">
            <Box position="absolute" inset={0} borderRadius="full" bg="green.400" animation={anim(`${pulseRing} 1.8s ease-out infinite`)} />
            <Box position="absolute" inset={0} borderRadius="full" bg="green.400" border="2px solid" borderColor={surface} />
          </Box>
        )}
      </Box>
    </Stack>
  )

  const pagePx = { base: 4, md: 5, xl: 8 }

  return (
    <Box bg={pageBg} minH="100vh" position="relative" pt={{ base: 3, md: 0 }} pb={{ base: 0, md: 10 }}>
      {/* ---------- sticky / card toolbar: mobile card + desktop sticky bar ---------- */}
      <Box
        position={{ base: 'relative', md: 'sticky' }}
        top={{ md: 0 }}
        zIndex={20}
        mx={{ base: 4, md: 0 }}
        bg={{ base: surface, md: stickyBg }}
        backdropFilter={{ md: 'saturate(180%) blur(12px)' }}
        borderRadius={{ base: '2xl', md: 'none' }}
        border={{ base: '1px solid', md: 'none' }}
        borderBottom="1px solid"
        borderColor={borderColor}
        boxShadow={{ base: '0 2px 12px rgba(0, 0, 0, 0.04)', md: 'none' }}
        transform={{ md: toolbarHidden && !searchFocused && !isOpen ? 'translateY(-110%)' : 'translateY(0)' }}
        transition={{ md: 'transform 0.3s ease' }}
      >
        <Container maxW="100%" px={{ base: 3.5, md: 5, xl: 8 }} py={{ base: 3.5, md: 3 }}>
          <Stack spacing={{ base: 3, md: 3 }}>
            {/* Mobile compact header inside the card */}
            <Flex align="center" justify="space-between" gap={2} display={{ base: 'flex', md: 'none' }}>
              <Box minW={0}>
                <Heading fontSize="md" fontWeight="800" color={textColor} letterSpacing="-0.02em" lineHeight="1.2">
                  Explore shops
                </Heading>
                <HStack
                  as="button"
                  type="button"
                  onClick={onOpen}
                  spacing={1}
                  mt={0.5}
                  color={subTextColor}
                >
                  <Icon as={FiMapPin} boxSize={3} color="var(--color-primary)" />
                  <Text fontSize="xs" fontWeight="600">
                    {geoActive ? `Within ${radiusKm} km` : 'All areas'} • {sortBy === 'distance' ? 'Nearest' : 'Latest'}
                  </Text>
                </HStack>
              </Box>

              <HStack spacing={2} flexShrink={0}>
                <IconButton
                  aria-label="Search shops"
                  icon={mobileSearchOpen ? <CloseIcon boxSize={2.5} /> : <SearchIcon boxSize={3.5} />}
                  size="sm"
                  w="34px"
                  h="34px"
                  borderRadius="full"
                  bg={mobileSearchOpen || searchQuery ? 'purple.500' : inputBg}
                  color={mobileSearchOpen || searchQuery ? 'white' : textColor}
                  border="1px solid"
                  borderColor={mobileSearchOpen || searchQuery ? 'purple.500' : borderColor}
                  onClick={() => {
                    if (mobileSearchOpen && searchQuery) {
                      setSearchQuery('')
                    }
                    setMobileSearchOpen((v) => !v)
                  }}
                />
                <Box position="relative">
                  <IconButton
                    aria-label="Open filters"
                    icon={<Icon as={FiSliders} boxSize={3.5} />}
                    onClick={onOpen}
                    size="sm"
                    w="34px"
                    h="34px"
                    borderRadius="full"
                    bg={inputBg}
                    border="1px solid"
                    borderColor={borderColor}
                  />
                  {activeFilterCount > 0 && (
                    <Box
                      position="absolute"
                      top="0px"
                      right="0px"
                      w="8px"
                      h="8px"
                      borderRadius="full"
                      bg="purple.500"
                      border="1.5px solid"
                      borderColor={surface}
                    />
                  )}
                </Box>
              </HStack>
            </Flex>

            <Flex
              gap={2}
              align="center"
              display={{ base: mobileSearchOpen || searchQuery ? 'flex' : 'none', md: 'flex' }}
            >
              <InputGroup size="md" flex={1} maxW={{ lg: '340px' }}>
                <InputLeftElement pointerEvents="none" h="42px">
                  <SearchIcon color="gray.400" boxSize={3.5} />
                </InputLeftElement>
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                  }}
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  placeholder="Search shops or categories..."
                  h="42px"
                  borderRadius="full"
                  bg={inputBg}
                  border="1px solid"
                  borderColor={borderColor}
                  fontSize={{ base: '14px', md: '15px' }}
                  _placeholder={{ color: 'gray.400' }}
                  _hover={{ borderColor }}
                  _focus={{
                    bg: surface,
                    borderColor: 'purple.400',
                    boxShadow: '0 0 0 4px rgba(124, 58, 237, 0.12)',
                  }}
                  transition="all 0.2s"
                  sx={{ '&::-webkit-search-cancel-button': { display: 'none' } }}
                />
                {searchQuery && (
                  <InputRightElement h="42px">
                    <IconButton
                      aria-label="Clear search"
                      icon={<CloseIcon boxSize={2} />}
                      size="xs"
                      variant="ghost"
                      borderRadius="full"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setSearchQuery('')}
                    />
                  </InputRightElement>
                )}
              </InputGroup>

              <Box display={{ base: 'none', md: 'block' }} position="relative" flex={1} maxW={{ sm: '230px', lg: '250px' }}>
                <InputGroup size="md">
                  <InputLeftElement pointerEvents="none" h="42px">
                    <Icon as={FiMapPin} color="var(--color-primary)" boxSize={3.5} />
                  </InputLeftElement>
                  <Input
                    value={placeInput}
                    onChange={(e) => {
                      const val = e.target.value
                      setPlaceInput(val)
                      setShowPredictions(true)
                      if (!val.trim()) {
                        setCityStateQuery('')
                      }
                    }}
                    onFocus={() => {
                      setSearchFocused(true)
                      setShowPredictions(true)
                    }}
                    onBlur={() => {
                      setSearchFocused(false)
                      setTimeout(() => setShowPredictions(false), 180)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setCityStateQuery(placeInput.trim())
                        setShowPredictions(false)
                      }
                    }}
                    placeholder="City / area"
                    h="42px"
                    borderRadius="full"
                    bg={inputBg}
                    border="1px solid"
                    borderColor={borderColor}
                    fontSize={{ base: '13px', md: '14px' }}
                    _placeholder={{ color: 'gray.400' }}
                    _hover={{ borderColor }}
                    _focus={{
                      bg: surface,
                      borderColor: 'purple.400',
                      boxShadow: '0 0 0 4px rgba(124, 58, 237, 0.12)',
                    }}
                    transition="all 0.2s"
                  />
                  {placeInput && (
                    <InputRightElement h="42px">
                      <IconButton
                        aria-label="Clear city or state"
                        icon={<CloseIcon boxSize={2} />}
                        size="xs"
                        variant="ghost"
                        borderRadius="full"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setPlaceInput('')
                          setCityStateQuery('')
                          setPlacePredictions([])
                        }}
                      />
                    </InputRightElement>
                  )}
                </InputGroup>

                {showPredictions && placePredictions.length > 0 && (
                  <Box
                    position="absolute"
                    top="46px"
                    left={0}
                    right={0}
                    bg={surface}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="xl"
                    boxShadow="lg"
                    zIndex={60}
                    overflow="hidden"
                  >
                    {placePredictions.map((pred) => (
                      <Flex
                        key={pred.place_id}
                        px={3}
                        py={2.5}
                        align="center"
                        gap={2}
                        cursor="pointer"
                        _hover={{ bg: inputBg }}
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectPlace(pred)
                        }}
                      >
                        <Icon as={FiMapPin} boxSize={3.5} color="var(--color-primary)" flexShrink={0} />
                        <Box minW={0}>
                          <Text fontSize="xs" fontWeight="700" color={textColor} noOfLines={1}>
                            {pred.structured_formatting?.main_text || pred.description}
                          </Text>
                          {pred.structured_formatting?.secondary_text && (
                            <Text fontSize="11px" color={subTextColor} noOfLines={1}>
                              {pred.structured_formatting.secondary_text}
                            </Text>
                          )}
                        </Box>
                      </Flex>
                    ))}
                  </Box>
                )}
              </Box>

              {/* filter button: tablet only (mobile uses header filter button) */}
              <Box display={{ base: 'none', md: 'block', lg: 'none' }} position="relative" flexShrink={0}>
                <IconButton
                  aria-label="Open filters"
                  icon={<Icon as={FiSliders} boxSize={4} />}
                  onClick={onOpen}
                  h="42px"
                  w="42px"
                  borderRadius="full"
                  bg={surface}
                  border="1px solid"
                  borderColor={borderColor}
                  _active={{ transform: 'scale(0.94)' }}
                />
                {activeFilterCount > 0 && (
                  <Flex
                    position="absolute"
                    top="-4px"
                    right="-4px"
                    minW="18px"
                    h="18px"
                    px={1}
                    align="center"
                    justify="center"
                    borderRadius="full"
                    bg="purple.500"
                    color="white"
                    fontSize="10px"
                    fontWeight="800"
                  >
                    {activeFilterCount}
                  </Flex>
                )}
              </Box>

              {/* inline filters: desktop */}
              <Box display={{ base: 'none', lg: 'block' }} ml="auto">
                {renderFilters(false)}
              </Box>
            </Flex>

            {/* category chips */}
            <Box
              w="full"
              overflowX="auto"
              css={{
                '&::-webkit-scrollbar': { display: 'none' },
                msOverflowStyle: 'none',
                scrollbarWidth: 'none',
                scrollSnapType: 'x proximity',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <HStack spacing={2} w="max-content" pr={1}>
                {categories.map((category) => {
                  const isActive =
                    activeCategory === category.label || (category.label === 'All Shops' && !activeCategory)
                  return (
                    <Button
                      key={category.label}
                      id={`cat-${category.label}`}
                      onClick={() => setActiveCategory(category.label === 'All Shops' ? null : category.label)}
                      h={{ base: '31px', md: '34px' }}
                      px={{ base: 3, md: 3.5 }}
                      borderRadius="full"
                      fontSize={{ base: '12px', md: '13px' }}
                      fontWeight="700"
                      whiteSpace="nowrap"
                      leftIcon={<Icon as={category.icon} boxSize={3.5} />}
                      bg={isActive ? undefined : inputBg}
                      bgGradient={isActive ? 'linear(to-r, brand.400, brand.500)' : undefined}
                      color={isActive ? 'white' : textColor}
                      border="1px solid"
                      borderColor={isActive ? 'transparent' : borderColor}
                      boxShadow={isActive ? '0 4px 10px rgba(124, 58, 237, 0.25)' : 'none'}
                      _hover={{
                        borderColor: isActive ? 'transparent' : 'brand.300',
                      }}
                      _active={{ transform: 'scale(0.97)' }}
                      sx={{ scrollSnapAlign: 'start' }}
                    >
                      {category.label}
                    </Button>
                  )
                })}
              </HStack>
            </Box>
          </Stack>
        </Container>
      </Box>

      {/* ---------- content ---------- */}
      <Container maxW="100%" px={pagePx} pt={{ base: 4, md: 5 }}>
        {/* active filter tags (hide redundant geo tag on mobile since it's in the top pill) */}
        {activeTags.length > 0 && (
          <HStack
            spacing={2}
            flexWrap="wrap"
            rowGap={2}
            mb={3}
            display={
              activeTags.length === 1 && activeTags[0].key === 'geo'
                ? { base: 'none', md: 'flex' }
                : 'flex'
            }
          >
            {activeTags.map((tag) => (
              <Tag
                key={tag.key}
                size="md"
                borderRadius="full"
                colorScheme="brand"
                variant="subtle"
                display={tag.key === 'geo' ? { base: 'none', md: 'inline-flex' } : 'inline-flex'}
              >
                <TagLabel fontWeight="600">{tag.label}</TagLabel>
                <TagCloseButton onClick={tag.onRemove} />
              </Tag>
            ))}
            <Button size="xs" variant="link" colorScheme="brand" onClick={clearAll}>
              Clear all
            </Button>
          </HStack>
        )}

        {/* section heading (hidden on mobile default view to avoid repeating Explore Shops) */}
        <Flex
          justify="space-between"
          align="baseline"
          mb={3}
          display={{ base: activeCategory ? 'flex' : 'none', md: 'flex' }}
        >
          <Heading
            key={activeCategory ?? 'All Shops'}
            fontSize={{ base: 'md', md: 'xl' }}
            fontWeight="800"
            color={textColor}
            letterSpacing="-0.01em"
          >
            {activeCategory ?? (geoActive ? 'Stores Near You' : 'Verified Stores')}
          </Heading>
          <Text fontSize="xs" color={subTextColor} fontWeight="500">
            {sortBy === 'distance' ? 'Nearest first' : 'Latest first'}
          </Text>
        </Flex>

        <ShopSection
          searchQuery={debouncedQuery}
          cityFilter={cityStateQuery}
          activeCategory={activeCategory}
          geoFilter={geoFilter}
          sortBy={sortBy}
        />

        {/* ---------- partner banner ---------- */}
        <Box
          position="relative"
          overflow="hidden"
          mt={{ base: 8, md: 16 }}
          bgGradient={bannerGradient}
          border="1px solid"
          borderColor={borderColor}
          borderRadius={{ base: '2xl', md: '3xl' }}
          px={{ base: 4, md: 10 }}
          py={{ base: 5, md: 8 }}
          transition="all 0.3s"
          _hover={{ boxShadow: '0 12px 30px rgba(124, 58, 237, 0.12)', transform: 'translateY(-2px)' }}
        >
          <Box
            position="absolute"
            top="-30px"
            right="-20px"
            w="140px"
            h="140px"
            borderRadius="full"
            bg="purple.200"
            opacity={0.4}
            filter="blur(35px)"
            pointerEvents="none"
            animation={anim(`${float} 8s ease-in-out infinite`)}
          />
          <Flex
            position="relative"
            direction={{ base: 'column', md: 'row' }}
            align={{ base: 'stretch', md: 'center' }}
            justify="space-between"
            gap={{ base: 3, md: 8 }}
          >
            <Box>
              <Text fontSize="xs" fontWeight="800" letterSpacing="widest" textTransform="uppercase" color="var(--color-primary)" mb={1}>
                For sellers
              </Text>
              <Heading fontSize={{ base: 'md', md: '2xl' }} fontWeight="800" color={textColor}>
                Own a shop? Start selling here
              </Heading>
              <Text fontSize="sm" color={subTextColor} mt={1} maxW="lg">
                List your store and reach customers in your neighbourhood.
              </Text>
            </Box>
            <Button
              leftIcon={<AddIcon boxSize={3} />}
              h={{ base: '44px', md: '48px' }}
              px={8}
              flexShrink={0}
              w={{ base: 'full', md: 'auto' }}
              borderRadius="full"
              color="white"
              fontWeight="700"
              bgGradient="linear(to-r, var(--color-primary), var(--color-secondary), var(--color-primary))"
              backgroundSize="200% auto"
              boxShadow="0 8px 20px rgba(124, 58, 237, 0.3)"
              transition="all 0.25s"
              _hover={{
                animation: anim(`${shimmer} 2s linear infinite`),
                transform: 'translateY(-2px)',
                boxShadow: '0 12px 26px rgba(124, 58, 237, 0.4)',
              }}
              _active={{ transform: 'scale(0.97)' }}
              onClick={() => router.push(authentication.register)}
            >
              Partner With Us
            </Button>
          </Flex>
        </Box>
      </Container>

      {/* ---------- mobile filter drawer ---------- */}
      <Drawer isOpen={isOpen} placement="bottom" onClose={onClose}>
        <DrawerOverlay backdropFilter="blur(2px)" />
        <DrawerContent borderTopRadius="3xl" pb="env(safe-area-inset-bottom)">
          <Box w="40px" h="4px" bg="gray.300" borderRadius="full" mx="auto" mt={3} />
          <DrawerHeader fontSize="lg" fontWeight="800" pb={2}>
            Filters
          </DrawerHeader>
          <DrawerBody py={3}>{renderFilters(true)}</DrawerBody>
          <DrawerFooter gap={3}>
            <Button flex={1} variant="outline" borderRadius="full" h="46px" onClick={clearAll}>
              Reset
            </Button>
            <Button flex={2} colorScheme="brand" borderRadius="full" h="46px" onClick={onClose}>
              Show shops
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* ---------- scroll to top ---------- */}
      <Fade in={showScrollBtn}>
        <IconButton
          icon={<ArrowUpIcon />}
          onClick={scrollToTop}
          position="fixed"
          bottom={{ base: 4, md: 10 }}
          right={{ base: 3, md: 10 }}
          bgGradient="linear(to-br, var(--color-primary), var(--color-secondary))"
          color="white"
          _hover={{ transform: 'translateY(-3px)' }}
          _active={{ transform: 'scale(0.94)' }}
          aria-label="Scroll to top"
          borderRadius="full"
          size="md"
          zIndex={30}
          boxShadow="0 10px 24px rgba(124, 58, 237, 0.35)"
        />
      </Fade>
    </Box>
  )
})

export default ShopsPage
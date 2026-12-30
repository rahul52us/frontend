"use client";
import axios from "axios";
import { ArrowBackIcon } from "@chakra-ui/icons";
import {
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  PinInput,
  PinInputField,
  Progress,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack
} from "@chakra-ui/react";
import { Autocomplete, GoogleMap, MarkerF, useLoadScript } from "@react-google-maps/api";
import { AnimatePresence, motion } from "framer-motion";
import { toJS } from "mobx";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import React, { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { FaUser } from "react-icons/fa";
import {
  FiCamera,
  FiCheck,
  FiCheckCircle,
  FiChevronRight,
  FiImage,
  FiMail,
  FiNavigation,
  FiPackage,
  FiPhone,
  FiShoppingBag,
  FiShoppingCart,
  FiTag,
  FiUser
} from "react-icons/fi";
import { LiaStoreAltSolid } from "react-icons/lia";
import ShowFileUploadFile from "../../../component/common/ShowFileUploadFile/ShowFileUploadFile";
import {
  getOptionalGstError,
  normalizeGstNumber,
} from "../../../config/utils/gstValidation";
import { buildBase64ImageUpload } from "../../../config/utils/imageUpload";
import { createCompanyCode } from "../../../dashboard/shop/component/utils/companyCode";
import stores from "../../../store/stores";
import { CategorySelector } from "./CategorySelector";
import GalleryBlock from "./GalleryBlock";
import RegisterInput from "./RegisterInput";
import { RoleSelector } from "./RoleSelector";
import UploadTile from "./UploadBlock";
import { fieldCardStyles, mapOptions } from "./utils/constant";

const MotionBox = motion(Box);
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
const GOOGLE_MAPS_LIBRARIES: any = ["places"];
const FALLBACK_CENTER = { lat: 28.6139, lng: 77.209 };
const mapContainerStyle = { width: "100%", height: "100%" };
const phoneRegex = /^[6-9]\d{9}$/;
const PRIMARY_COLOR = "var(--color-primary)";
const SOFT_PRIMARY_COLOR = "var(--color-primary-soft)";
const STORE_NAME_DUPLICATE_ERROR = "This shop name already exists. Please use another shop name.";
const STORE_NAME_CHECK_MIN_LENGTH = 2;

type Intent = "user" | "seller";

const isValidEmail = (email: string) => {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// ── Step Definitions ──
const USER_STEPS = [
  { title: "Let's get started", subtitle: "Enter your phone and email to begin" },
  { title: "Tell us about you", subtitle: "Just a few details about yourself" },
  { title: "Verify OTP", subtitle: "Secure your account" },
];

const SELLER_STEPS = [
  { title: "Let's get started", subtitle: "Enter your phone and email to begin" },
  { title: "Tell us about your shop", subtitle: "Build your storefront" },
  { title: "Choose categories", subtitle: "Select what you sell" },
  { title: "Set your shop location", subtitle: "Help buyers find you" },
  { title: "Show your shop", subtitle: "Add photos to build trust" },
  { title: "Verify OTP", subtitle: "Secure your account" },
];

// Each step gets left-panel content
const stepMeta: Record<string, {
  tagline: string;
  points: { icon: any; text: string }[];
  illustration: React.ReactNode;
}> = {
  "Let's get started": {
    tagline: "Buy & sell, locally.",
    points: [
      { icon: FiShoppingCart, text: "Browse shops near you" },
      { icon: FiCheck,        text: "Fast, secure checkout" },
      { icon: FiPackage,      text: "Track your orders" },
    ],
    illustration: (
      <Image
        src="/images/register/step1.svg"
        alt="Get started"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Tell us about you": {
    tagline: "Your profile, your identity.",
    points: [
      { icon: FiUser,  text: "Personalised experience" },
      { icon: FiCheck, text: "Saved addresses & orders" },
      { icon: FiPhone, text: "One number, everything" },
    ],
    illustration: (
      <Image
        src="/images/register/users.svg"
        alt="Get started"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Tell us about your shop": {
    tagline: "Build your storefront.",
    points: [
      { icon: FiShoppingBag, text: "Your shop, your brand" },
      { icon: FiCheck,       text: "GST ready invoicing" },
      { icon: FiPackage,     text: "Manage listings easily" },
    ],
    illustration: (
      <Image
        src="/images/register/about-shop.svg"
        alt="Get started"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Choose categories": {
    tagline: "Sell where buyers browse.",
    points: [
      { icon: FiShoppingBag, text: "Choose your main product areas" },
      { icon: FiCheck, text: "Keep product filters focused later" },
      { icon: FiPackage, text: "Help buyers discover your shop" },
    ],
    illustration: (
      <Image
        src="/images/register/business.svg"
        alt="Choose categories"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Set your shop location": {
    tagline: "Put your shop on the map.",
    points: [
      { icon: FiNavigation, text: "Auto-detect your location" },
      { icon: FiCheck,      text: "Buyers find you faster" },
      { icon: FiPhone,      text: "Accurate delivery zones" },
    ],
    illustration: (
       <Image
        src="/images/register/location.svg"
        alt="Get started"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Show your shop": {
    tagline: "A picture sells a thousand words.",
    points: [
      { icon: FiImage,       text: "Logo & cover image" },
      { icon: FiCamera,      text: "Real shop photos" },
      { icon: FiCheckCircle, text: "Build instant trust" },
    ],
    illustration: (
        <Image
        src="/images/register/business.svg"
        alt="Get started"
        w="full"
        maxH="280px"
        objectFit="contain"
      />
    ),
  },
  "Verify OTP": {
    tagline: "Almost there!",
    points: [
      { icon: FiCheck,       text: "One-time verification" },
      { icon: FiPhone,       text: "Sent to your mobile" },
      { icon: FiCheckCircle, text: "Secure & instant" },
    ],
    illustration: (
      <svg viewBox="0 0 260 220" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%">
        <circle cx="130" cy="100" r="72" fill="#EFF6FF" />
        <circle cx="130" cy="100" r="50" fill="#BFDBFE" />
        <circle cx="130" cy="100" r="32" fill="#3B82F6" />
        <path d="M114 100 L124 110 L146 88" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="60" y="178" width="140" height="12" rx="6" fill="#BFDBFE" />
        <rect x="90" y="196" width="80" height="10" rx="5" fill="#DBEAFE" />
      </svg>
    ),
  },
};

const hasPickedCoordinates = (coordinates: any) => {
  if (!Array.isArray(coordinates) || coordinates.length < 2) return false;
  const lng = Number(coordinates[0]);
  const lat = Number(coordinates[1]);
  return Number.isFinite(lng) && Number.isFinite(lat) && !(lng === 0 && lat === 0);
};

const parseAddressComponents = (components: google.maps.GeocoderAddressComponent[] = []) => {
  const findComponent = (...types: string[]) =>
    components.find((component) => types.every((type) => component.types.includes(type)))?.long_name || "";

  return {
    city:
      findComponent("locality", "political") ||
      findComponent("sublocality", "sublocality_level_1", "political") ||
      findComponent("administrative_area_level_2", "political"),
    state: findComponent("administrative_area_level_1", "political"),
    postalCode: findComponent("postal_code"),
    country: findComponent("country", "political"),
  };
};

const CenteredBox = ({ children, ...props }: any) => (
  <Flex align="center" justify="center" {...props}>
    {children}
  </Flex>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <Text mt={2} fontSize="sm" color="red.500">
      {message}
    </Text>
  ) : null;

const getErrorText = (error: any) =>
  String(
    error?.message ||
      error?.data?.message ||
      error?.response?.data?.message ||
      error?.response?.data ||
      error ||
      "",
  ).toLowerCase();

const UploadCard = ({
  title,
  helper,
  files,
  onFileChange,
  onRemove,
  icon,
  badgeText,
  formatHint,
  accentColor,
}: {
  title: string;
  helper: string;
  files: any;
  onFileChange: (file: File | null) => void;
  onRemove: () => void;
  icon: any;
  badgeText: string;
  formatHint: string;
  accentColor: "teal" | "blue";
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasFiles = Boolean(files && ((Array.isArray(files) && files.length) || !Array.isArray(files)));
  const openPicker = () => inputRef.current?.click();
  const accentScheme = accentColor === "blue" ? "blue" : "teal";

  return (
    <Box
      {...fieldCardStyles}
      borderColor={hasFiles ? `${accentColor}.200` : fieldCardStyles.borderColor}
      bg={hasFiles ? "white" : `${accentColor}.50`}
      p={{ base: 3, md: 5 }}
    >
      <VStack align="stretch" spacing={{ base: 2, md: 4 }}>
        <Stack
          direction="row"
          justify="space-between"
          align="center"
          spacing={2}
        >
          <HStack align="center" spacing={3}>
            <Circle size={{ base: "32px", md: "46px" }} bg="white" color={`${accentColor}.600`} boxShadow="sm" flexShrink={0}>
              <Icon as={icon} boxSize={{ base: 3.5, md: 5 }} />
            </Circle>
            <Box>
              <Text fontSize={{ base: "xs", md: "md" }} fontWeight="700" color="gray.900">
                {title}
              </Text>
              <Text fontSize="xs" color="gray.500" display={{ base: "none", md: "block" }}>
                {helper}
              </Text>
            </Box>
          </HStack>
          <Badge colorScheme={hasFiles ? "green" : accentScheme} borderRadius="full" px={{ base: 2, md: 3 }} py={0.5} fontSize={{ base: "9px", md: "xs" }}>
            {hasFiles ? "Added" : badgeText}
          </Badge>
        </Stack>

        {hasFiles ? (
          <Box borderWidth="1px" borderColor={`${accentColor}.100`} borderRadius="xl" bg="white" px={3} py={1}>
            <ShowFileUploadFile files={files} removeFile={onRemove} edit={false} />
          </Box>
        ) : (
          <Box
            role="button"
            tabIndex={0}
            borderWidth="1px"
            borderStyle="dashed"
            borderColor={`${accentColor}.200`}
            borderRadius="xl"
            py={{ base: 3, md: 8 }}
            px={{ base: 3, md: 6 }}
            textAlign="center"
            bg="white"
            cursor="pointer"
            transition="all 0.2s ease"
            _hover={{ borderColor: `${accentColor}.400`, bg: `${accentColor}.50` }}
            _focusVisible={{ outline: "none", boxShadow: "0 0 0 3px rgba(20, 184, 166, 0.22)" }}
            onClick={openPicker}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openPicker();
              }
            }}
          >
            <VStack spacing={1}>
              <Icon as={icon} boxSize={{ base: 4, md: 5 }} color={`${accentColor}.600`} />
              <Text fontSize={{ base: "xs", md: "sm" }} fontWeight="700" color="gray.800">
                Upload image
              </Text>
            </VStack>
          </Box>
        )}

        <Input
          ref={inputRef}
          type="file"
          accept="image/*"
          display="none"
          onChange={(event) => {
            const file = event.target.files?.[0] || null;
            onFileChange(file);
            event.target.value = "";
          }}
        />

        <Stack direction="row" spacing={2}>
          <Button size="xs" colorScheme="brand" variant={hasFiles ? "outline" : "solid"} borderRadius="full" onClick={openPicker} flex={1} h="32px">
            {hasFiles ? "Replace" : "Choose"}
          </Button>
          {hasFiles ? (
            <Button size="xs" variant="ghost" colorScheme="red" borderRadius="full" onClick={onRemove} h="32px">
              Remove
            </Button>
          ) : null}
        </Stack>
      </VStack>
    </Box>
  );
};

const SignUpForm = observer(() => {
  const router = useRouter();
  const toast = useToast({
    position: "top-right",
    duration: 3000,
    isClosable: true,
  });

  const { auth, companyStore, categoryStore } = stores;
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  const [intent, setIntent] = useState<Intent>("user");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const role = params.get("role");
      if (role === "seller" || role === "vendor") {
        setIntent("seller");
      }
    }
  }, []);
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");
  const [otp, setOtp] = useState("");
  const [otpTimer, setOtpTimer] = useState(60);
  const [referralCode, setReferralCode] = useState("");
  const [referralConfig, setReferralConfig] = useState<{ enabled: boolean; rewardAmount: number }>({
    enabled: true,
    rewardAmount: 50,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const urlRef = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
    if (urlRef) {
      setReferralCode(urlRef);
      sessionStorage.setItem("signup_referral_code", urlRef);
    } else {
      const savedRef = sessionStorage.getItem("signup_referral_code")?.trim().toUpperCase();
      if (savedRef) setReferralCode(savedRef);
    }

    axios
      .get("/wallet/config")
      .then((res) => {
        const d = res.data?.data;
        if (d) {
          setReferralConfig({
            enabled: d.referralEnabled !== false,
            rewardAmount: Number(d.referralRewardRupees ?? 50),
          });
        }
      })
      .catch(() => {});
  }, []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [geocoding, setGeocoding] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<any[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(false);

  // Theme-aware tokens
  const panelBg = useColorModeValue("white", "var(--color-surface)");
  const headerBorder = useColorModeValue("gray.100", "var(--color-border)");
  const headerText = useColorModeValue("gray.900", "var(--color-text-primary)");
  const headerSub = useColorModeValue("gray.500", "var(--color-text-secondary)");
  const otpBg = useColorModeValue("#F8FAFD", "var(--color-surface-soft)");
  const otpBorder = useColorModeValue("gray.200", "var(--color-border-strong)");
  const otpColor = useColorModeValue("gray.900", "white");
  const otpFocusBg = useColorModeValue("white", "var(--color-surface-elevated)");
  const backBtnBg = useColorModeValue("gray.50", "var(--color-surface-soft)");
  const [isRouteTransitioning, setIsRouteTransitioning] = useState(false);
  const [isSellerAccountVerified, setIsSellerAccountVerified] = useState(false);
  const [duplicateShopName, setDuplicateShopName] = useState("");
  const [storeNameChecking, setStoreNameChecking] = useState(false);
  const [isStoreNameAvailable, setIsStoreNameAvailable] = useState<boolean | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const navigationTimeoutRef = useRef<number | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const otpAutoSubmitRef = useRef("");
  const storeNameCheckRequestRef = useRef(0);
  const autoLocationAttemptedRef = useRef(false);

  const { isOpen: isImageModalOpen, onOpen: onImageModalOpen, onClose: onImageModalClose } = useDisclosure();
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const handlePreviewImage = (file: File | null) => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewImageUrl(url);
      onImageModalOpen();
    }
  };

  const [userData, setUserData] = useState({
    phone: "",
    name: "",
    email: "",
  });

  const [sellerData, setSellerData] = useState({
    storeName: "",
    gstNumber: "",
    description: "",
    categories: [] as string[],
    location: {
      address: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      coordinates: [0, 0],
    },
    logo: { file: [] as File[], isAdd: 0, isDeleted: 0 },
    coverImage: { file: [] as File[], isAdd: 0, isDeleted: 0 },
    gallery: [] as Array<{ file: File; title: string; isAdd: number }>,
  });

  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);

  const steps = intent === "seller" ? SELLER_STEPS : USER_STEPS;
  const activeStep = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;
  const isOtpStep = stepIndex === steps.length - 1;

  useEffect(() => {
    if (isOtpStep && otpTimer > 0) {
      const timer = window.setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
      return () => window.clearInterval(timer);
    }
  }, [isOtpStep, otpTimer]);
  const isSellerPhotosStep = intent === "seller" && activeStep.title === "Show your shop";
  const selectedCoordinates = sellerData.location.coordinates;
  const selectedPoint = hasPickedCoordinates(selectedCoordinates)
    ? { lng: Number(selectedCoordinates[0]), lat: Number(selectedCoordinates[1]) }
    : null;

  const meta = useMemo(() => stepMeta[activeStep.title] ?? stepMeta["Let's get started"], [activeStep.title]);
  const rootCategoryOptions = useMemo(
    () => categoryOptions.filter((category) => !category.parent && category.isActive !== false),
    [categoryOptions],
  );

  const mapCenter = useMemo(() => {
    if (selectedPoint) {
      return { lat: selectedPoint.lat, lng: selectedPoint.lng };
    }
    return FALLBACK_CENTER;
  }, [selectedPoint]);

  useEffect(() => {
    return () => {
      if (navigationTimeoutRef.current) {
        window.clearTimeout(navigationTimeoutRef.current);
      }
    };
  }, []);

  const focusPhoneInput = (delay = 0) => {
    const runFocus = () => {
      phoneInputRef.current?.focus();
      phoneInputRef.current?.select?.();
    };

    if (delay > 0) {
      window.setTimeout(runFocus, delay);
      return;
    }

    window.requestAnimationFrame(runFocus);
  };

  const focusOtpInput = (delay = 0) => {
    const runFocus = () => {
      otpInputRef.current?.focus();
      otpInputRef.current?.select?.();
    };

    if (delay > 0) {
      window.setTimeout(runFocus, delay);
      return;
    }

    window.requestAnimationFrame(runFocus);
  };

  useEffect(() => {
    if (stepIndex === 0) {
      focusPhoneInput(180);
      return;
    }
    if (isOtpStep) {
      focusOtpInput(220);
    }
  }, [isOtpStep, stepIndex]);

  useEffect(() => {
    const isSellerLocationStep = intent === "seller" && activeStep.title === "Set your shop location";
    const canAttemptAutoLocation = !GOOGLE_MAPS_API_KEY || isLoaded || Boolean(loadError);

    if (!isSellerLocationStep || !canAttemptAutoLocation) {
      return;
    }

    if (hasPickedCoordinates(sellerData.location.coordinates) || autoLocationAttemptedRef.current) {
      return;
    }

    autoLocationAttemptedRef.current = true;
    detectCurrentLocation({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep.title, intent, isLoaded, loadError, sellerData.location.coordinates]);

  useEffect(() => {
    if (intent !== "seller") {
      return;
    }

    let isMounted = true;

    const loadCategories = async () => {
      setCategoryLoading(true);
      try {
        const response = await categoryStore.getAllCategories();
        const nextCategories = response?.data || categoryStore.categories || [];
        if (isMounted) {
          setCategoryOptions(Array.isArray(nextCategories) ? nextCategories : []);
        }
      } finally {
        if (isMounted) {
          setCategoryLoading(false);
        }
      }
    };

    loadCategories();

    return () => {
      isMounted = false;
    };
  }, [categoryStore, intent]);

  useEffect(() => {
    if (!isOtpStep || otp.trim().length < 6) {
      otpAutoSubmitRef.current = "";
    }
  }, [isOtpStep, otp]);

  const setIntentSelection = (nextIntent: Intent) => {
    setIntent(nextIntent);
    setStepIndex(0);
    setToken("");
    setOtp("");
    setErrors({});
    setIsSellerAccountVerified(false);
    setDuplicateShopName("");
    setStoreNameChecking(false);
    setIsStoreNameAvailable(null);
  };

  const clearStoreNameDuplicateError = () => {
    setErrors((prev) => {
      if (prev.storeName !== STORE_NAME_DUPLICATE_ERROR) {
        return prev;
      }

      const { storeName, ...rest } = prev;
      return rest;
    });
  };

  const markStoreNameUnavailable = (name: string) => {
    setDuplicateShopName(name.trim().toLowerCase());
    setIsStoreNameAvailable(false);
    setErrors((prev) => ({
      ...prev,
      storeName: STORE_NAME_DUPLICATE_ERROR,
    }));
  };

  const markStoreNameAvailable = () => {
    setDuplicateShopName("");
    setIsStoreNameAvailable(true);
    clearStoreNameDuplicateError();
  };

  const checkStoreNameAvailabilityNow = async (
    name = sellerData.storeName,
    { showWarning = false }: { showWarning?: boolean } = {},
  ) => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setIsStoreNameAvailable(null);
      return false;
    }

    const requestId = storeNameCheckRequestRef.current + 1;
    storeNameCheckRequestRef.current = requestId;
    setStoreNameChecking(true);

    try {
      const availability = await companyStore.checkCompanyNameAvailability(trimmedName);
      const isCurrentRequest = storeNameCheckRequestRef.current === requestId;
      const isAvailable = availability?.available !== false;

      if (isCurrentRequest) {
        if (isAvailable) {
          markStoreNameAvailable();
        } else {
          markStoreNameUnavailable(trimmedName);
        }
      }

      return isAvailable;
    } catch (error: any) {
      if (showWarning) {
        toast({
          title: "Could not check shop name",
          description: error?.message || "We'll verify the name again when the shop is created.",
          status: "warning",
          duration: 3500,
        });
      }
      setIsStoreNameAvailable(null);
      return true;
    } finally {
      if (storeNameCheckRequestRef.current === requestId) {
        setStoreNameChecking(false);
      }
    }
  };

  useEffect(() => {
    if (intent !== "seller") {
      storeNameCheckRequestRef.current += 1;
      setStoreNameChecking(false);
      setIsStoreNameAvailable(null);
      return;
    }

    const trimmedName = sellerData.storeName.trim();

    if (!trimmedName) {
      storeNameCheckRequestRef.current += 1;
      setDuplicateShopName("");
      setStoreNameChecking(false);
      setIsStoreNameAvailable(null);
      clearStoreNameDuplicateError();
      return;
    }

    if (trimmedName.length < STORE_NAME_CHECK_MIN_LENGTH) {
      storeNameCheckRequestRef.current += 1;
      setStoreNameChecking(false);
      setIsStoreNameAvailable(null);
      return;
    }

    const requestId = storeNameCheckRequestRef.current + 1;
    storeNameCheckRequestRef.current = requestId;
    setStoreNameChecking(true);
    setIsStoreNameAvailable(null);

    const timer = window.setTimeout(async () => {
      try {
        const availability = await companyStore.checkCompanyNameAvailability(trimmedName);

        if (storeNameCheckRequestRef.current !== requestId) {
          return;
        }

        if (availability?.available === false) {
          markStoreNameUnavailable(trimmedName);
          return;
        }

        markStoreNameAvailable();
      } catch {
        if (storeNameCheckRequestRef.current === requestId) {
          setIsStoreNameAvailable(null);
        }
      } finally {
        if (storeNameCheckRequestRef.current === requestId) {
          setStoreNameChecking(false);
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
    };
  }, [companyStore, intent, sellerData.storeName]);

  const navigateWithAnimation = (href: string) => {
    if (isRouteTransitioning) return;

    setIsRouteTransitioning(true);

    if (navigationTimeoutRef.current) {
      window.clearTimeout(navigationTimeoutRef.current);
    }

    navigationTimeoutRef.current = window.setTimeout(() => {
      startTransition(() => {
        router.push(href);
      });
    }, 220);
  };

  const setSellerFieldValue = (path: string, value: any) => {
    setSellerData((prev: any) => {
      const next: any = Array.isArray(prev) ? [...prev] : { ...(prev || {}) };
      const keys = path.replace(/\[(\d+)\]/g, ".$1").split(".");
      let cursor = next;
      for (let i = 0; i < keys.length - 1; i += 1) {
        const key = keys[i];
        const existing = cursor[key];
        if (existing === undefined || existing === null) {
          cursor[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};
        } else if (Array.isArray(existing)) {
          cursor[key] = [...existing];
        } else if (typeof existing === "object") {
          cursor[key] = { ...existing };
        }
        cursor = cursor[key];
      }
      cursor[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const hydrateSellerLocation = (lat: number, lng: number) => {
    setSellerFieldValue("location.coordinates", [Number(lng.toFixed(6)), Number(lat.toFixed(6))]);

    if (!window.google?.maps) {
      return;
    }

    setGeocoding(true);
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      setGeocoding(false);
      if (status !== "OK" || !results?.length) return;
      const result = results[0];
      const parsed = parseAddressComponents(result.address_components || []);
      setSellerData((prev) => ({
        ...prev,
        location: {
          ...prev.location,
          coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
          address: result.formatted_address || prev.location.address,
          city: parsed.city || prev.location.city,
          state: parsed.state || prev.location.state,
          postalCode: parsed.postalCode || prev.location.postalCode,
          country: parsed.country || prev.location.country,
        },
      }));
    });
  };

  const detectCurrentLocation = ({ silent = false }: { silent?: boolean } = {}) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      if (!silent) {
        toast({
          title: "Location unavailable",
          description: "Geolocation is not supported on this device.",
          status: "warning",
        });
      }
      return;
    }

    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetectingLocation(false);
        hydrateSellerLocation(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        setDetectingLocation(false);
        if (!silent) {
          toast({
            title: "Unable to fetch location",
            description: error.message || "Please place the pin manually on the map.",
            status: "error",
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleMapClick = (event: google.maps.MapMouseEvent) => {
    const lat = event.latLng?.lat();
    const lng = event.latLng?.lng();
    if (typeof lat !== "number" || typeof lng !== "number") return;
    hydrateSellerLocation(lat, lng);
  };

  const onLoadAutocomplete = (autocompleteInstance: google.maps.places.Autocomplete) => {
    setAutocomplete(autocompleteInstance);
  };

  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        hydrateSellerLocation(lat, lng);
      } else {
        toast({
          title: "Location not found",
          description: "Please select a valid location from the dropdown.",
          status: "warning",
        });
      }
    }
  };

  const validateCurrentStep = (otpValue = otp) => {
    const nextErrors: Record<string, string> = {};

    if (stepIndex === 0) {
      if (!phoneRegex.test(userData.phone.trim())) {
        nextErrors.phone = "Enter a valid 10-digit phone number.";
      }
      if (!isValidEmail(userData.email)) {
        nextErrors.email = "Enter a valid email address.";
      }
    }

    if (intent === "user" && stepIndex === 1) {
      if (!userData.name.trim()) nextErrors.name = "Full name is required.";
    }

    if (intent === "seller" && activeStep.title === "Tell us about your shop") {
      if (!userData.name.trim()) nextErrors.name = "Owner name is required.";
      if (!sellerData.storeName.trim()) nextErrors.storeName = "Store name is required.";
      if (
        duplicateShopName &&
        sellerData.storeName.trim().toLowerCase() === duplicateShopName
      ) {
        nextErrors.storeName = STORE_NAME_DUPLICATE_ERROR;
      }
      if (isStoreNameAvailable === false) {
        nextErrors.storeName = STORE_NAME_DUPLICATE_ERROR;
      }
      const gstError = getOptionalGstError(sellerData.gstNumber);
      if (gstError) nextErrors.gstNumber = gstError;
    }

    if (intent === "seller" && activeStep.title === "Choose categories") {
      if (!sellerData.categories.length) nextErrors.categories = "Select at least one category.";
    }

    if (intent === "seller" && activeStep.title === "Set your shop location") {
      if (!hasPickedCoordinates(sellerData.location.coordinates)) nextErrors.coordinates = "Pick your shop location on the map.";
      if (!sellerData.location.address.trim()) nextErrors.address = "Address is required.";
      if (!sellerData.location.city.trim()) nextErrors.city = "City is required.";
      if (!sellerData.location.state.trim()) nextErrors.state = "State is required.";
      if (!sellerData.location.country.trim()) nextErrors.country = "Country is required.";
    }

    if (isOtpStep && otpValue.trim().length < 6) {
      nextErrors.otp = "Enter the 6-digit OTP.";
    }
    return nextErrors;
  };

  const handleImageProcessing = async (file?: File | null) => {
    if (!file) return null;
    return buildBase64ImageUpload(file, { isAdd: 1, isDeleted: 0 });
  };

  const createSellerCompany = async () => {
    const basePayload: any = {
      name: sellerData.storeName.trim(),
      description: sellerData.description.trim(),
      categories: sellerData.categories,
      gstNumber: normalizeGstNumber(sellerData.gstNumber) || undefined,
      location: sellerData.location,
      contactInfo: {
        phone: userData.phone.trim(),
        email: userData.email.trim() || undefined,
      },
      userId: auth.user?._id,
    };

    const logoFile = Array.isArray(sellerData.logo.file) ? sellerData.logo.file[0] : null;
    const coverFile = Array.isArray(sellerData.coverImage.file) ? sellerData.coverImage.file[0] : null;
    const logo = await handleImageProcessing(logoFile);
    const coverImage = await handleImageProcessing(coverFile);
    if (logo) basePayload.logo = logo;
    if (coverImage) basePayload.coverImage = coverImage;

    if (sellerData.gallery.length) {
      const gallery = await Promise.all(
        sellerData.gallery.map(async (item) => {
          const fileData = await handleImageProcessing(item.file);
          return fileData ? { file: fileData, title: item.title } : null;
        })
      );
      basePayload.gallery = gallery.filter(Boolean);
    }

    const phoneForCode = userData.phone.trim();
    let lastError: any = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await companyStore.createCompany({
          ...basePayload,
          companyCode: createCompanyCode(basePayload.name, phoneForCode, attempt),
        });
        return;
      } catch (error: any) {
        lastError = error;
        const message = error?.message || error?.data?.message || "";
        if (/company code already exists/i.test(message)) continue;
        throw error;
      }
    }

    throw lastError;
  };

  const handleSellerCompanyCreationError = (companyError: any) => {
    const errorText = getErrorText(companyError);
    const isDuplicateName =
      errorText.includes("company name already exists") ||
      errorText.includes("shop name already exists") ||
      errorText.includes("name already exists");

    if (isDuplicateName) {
      const normalizedName = sellerData.storeName.trim().toLowerCase();
      setDuplicateShopName(normalizedName);
      setIsStoreNameAvailable(false);
      setErrors({
        storeName: STORE_NAME_DUPLICATE_ERROR,
      });
      setStepIndex(1);
      toast({
        title: "Shop name already exists",
        description: "Your account is verified. Please choose a different shop name to finish setup.",
        status: "warning",
        duration: 4500,
      });
      return;
    }

    toast({
      title: "Shop was not created",
      description:
        companyError?.message ||
        companyError?.data?.message ||
        "Your account is verified, but shop creation failed. Please review the details and try again.",
      status: "error",
      duration: 4500,
    });
    setStepIndex(Math.max(0, steps.length - 2));
  };

  const finishSellerCompanyCreation = async () => {
    setLoading(true);
    try {
      await createSellerCompany();
      toast({
        title: "Seller onboarding complete",
        description: "Your shop has been created and is now pending review.",
        status: "success",
      });
      router.push("/dashboard");
    } catch (companyError: any) {
      handleSellerCompanyCreationError(companyError);
    } finally {
      setLoading(false);
    }
  };

  const submitRegistration = async () => {
    setLoading(true);
    try {
      const activeRefCode = referralConfig.enabled
        ? referralCode.trim().toUpperCase() ||
          (typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase() || undefined
            : undefined)
        : undefined;
      const payload = {
        name: userData.name.trim() || undefined,
        phone: userData.phone.trim(),
        email: userData.email.trim() || undefined,
        ...(activeRefCode ? { referralCode: activeRefCode } : {}),
      };

      const data = await auth.register(payload);
      if (data?.token) {
        setToken(data.token);
        setOtp("");
        otpAutoSubmitRef.current = "";
        setOtpTimer(60);
        setStepIndex(steps.length - 1);
        focusOtpInput(260);
        toast({
          title: "OTP Sent",
          description: "Please check your phone for the OTP.",
          status: "success",
        });
      }
    } catch (error: any) {
      const errorText = getErrorText(error);
      if (errorText.includes("user with this mobile number already exists")) {
        setErrors({ phone: "This mobile number is already registered. Please sign in instead." });
        setStepIndex(0);
        toast({
          title: "Number already exists",
          description: "Please use a different mobile number or sign in.",
          status: "warning",
        });
        return;
      }
      toast({
        title: "Registration Failed",
        description: error?.message || "Something went wrong.",
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    const nextErrors = validateCurrentStep();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (intent === "seller" && activeStep.title === "Tell us about your shop") {
      const isAvailable = await checkStoreNameAvailabilityNow(sellerData.storeName, { showWarning: true });
      if (!isAvailable) return;
    }

    if (stepIndex === 0) {
      setLoading(true);
      try {
        const availability = await auth.checkSignupPhoneAvailability(userData.phone.trim());
        if (!availability?.available) {
          setErrors({ phone: "This mobile number is already registered. Please sign in instead." });
          toast({
            title: "Number already exists",
            description: "Please use a different mobile number or sign in.",
            status: "warning",
          });
          return;
        }
      } catch (error: any) {
        toast({
          title: "Unable to verify phone number",
          description: error?.message || "Please try again.",
          status: "error",
        });
        return;
      } finally {
        setLoading(false);
      }
    }

    const isLastPreOtpStep = stepIndex === steps.length - 2;
    if (isLastPreOtpStep) {
      if (intent === "seller" && isSellerAccountVerified) {
        await finishSellerCompanyCreation();
        return;
      }
      await submitRegistration();
      return;
    }

    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handleOtpChange = (value: string) => {
    setOtp(value);

    if (errors.otp) {
      setErrors((prev) => ({ ...prev, otp: "" }));
    }

    const nextOtp = value.trim();
    if (nextOtp.length < 6 || !isOtpStep || loading || !token) {
      return;
    }

    if (otpAutoSubmitRef.current === nextOtp) {
      return;
    }

    otpAutoSubmitRef.current = nextOtp;
    void handleVerify(nextOtp);
  };

  const handleVerify = async (otpValue = otp) => {
    const normalizedOtp = otpValue.trim();
    const nextErrors = validateCurrentStep(normalizedOtp);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      if (!token) {
        throw new Error("Token missing. Please try registering again.");
      }

      const verified = await auth.verifyRegisterOtp({
        token,
        otp: normalizedOtp,
      });
      if (verified?.referralWarning) {
        toast({
          title: "Referral code not applied",
          description: verified.referralWarning,
          status: "warning",
          duration: 6000,
          isClosable: true,
        });
      }

      if (typeof window !== "undefined") {
        sessionStorage.removeItem("signup_referral_code");
      }

      if (intent === "seller") {
        setIsSellerAccountVerified(true);
        await finishSellerCompanyCreation();
        return;
      }

      toast({
        title: "Account created",
        description: "Your account is ready to use.",
        status: "success",
      });
      router.push("/");
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error?.message || "Invalid OTP.",
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (stepIndex === 0) return;
    if (isOtpStep) setOtp("");
    setErrors({});
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleGalleryFilesSelected = (files: File[]) => {
    if (!files.length) return;

    const nextItems = files.map((file) => ({
      file,
      title: file.name.replace(/\.[^/.]+$/, ""),
      isAdd: 1,
    }));

    setSellerData((prev) => ({
      ...prev,
      gallery: [...prev.gallery, ...nextItems],
    }));
  };

const roleOptions :any= [
  {
    value: 'user',
    label: 'Buyer',
    sub: 'Purchase products',
    icon: FaUser,
  },
  {
    value: 'seller',
    label: 'Seller',
    sub: 'Sell your items',
    icon: LiaStoreAltSolid,
  },
];


  const renderPhoneStep = () => (
    <VStack align="stretch" spacing={{ base: 5, md: 6 }}>


<RoleSelector
  options={roleOptions}
  value={intent}
  onChange={setIntentSelection}
/>


      {/* ── Phone Input ── */}
      <RegisterInput
        ref={phoneInputRef}
        label="Phone Number"
        required
        type="tel"
        inputMode="numeric"
        pattern="[0-9]*"
        value={userData.phone}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setUserData((prev) => ({
            ...prev,
            phone: e.target.value.replace(/\D/g, "").slice(0, 10),
          }))
        }
        placeholder="Enter 10-digit mobile number"
        error={errors.phone}
        accentColor={PRIMARY_COLOR}
        leftIcon={<FiPhone size={15} />}
        maxLength={10}
        autoFocus
      />

      {/* ── Email Input ── */}
      <RegisterInput
        label="Email"
        name="email"
        type="email"
        value={userData.email}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setUserData((prev) => ({ ...prev, email: e.target.value }))
        }
        placeholder="Optional email address"
        error={errors.email}
        accentColor={PRIMARY_COLOR}
        leftIcon={<FiMail size={15} />}
        hint="We'll send important updates here"
        autoComplete="email"
      />

      {/* ── Referral Code Input ── */}
      {referralConfig.enabled && (
        <RegisterInput
          label="Referral Code"
          name="referralCode"
          type="text"
          value={referralCode}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.value.trim().toUpperCase();
            setReferralCode(val);
            if (typeof window !== "undefined") {
              if (val) sessionStorage.setItem("signup_referral_code", val);
              else sessionStorage.removeItem("signup_referral_code");
            }
          }}
          placeholder="Optional friend's code (e.g. BS3CFE95)"
          accentColor={PRIMARY_COLOR}
          leftIcon={<FiTag size={15} />}
          hint={
            referralCode
              ? `Code ${referralCode} applied — get ₹${referralConfig.rewardAmount} wallet bonus on your 1st delivered order!`
              : `Have a friend's invite code? Enter it to earn ₹${referralConfig.rewardAmount} on your 1st delivered order`
          }
        />
      )}
    </VStack>
  );

  const renderUserProfileStep = () => (
    <VStack align="stretch" spacing={{ base: 4, md: 5 }}>
      <RegisterInput
        label="Full Name"
        required
        name="name"
        type="text"
        value={userData.name}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setUserData((prev) => ({ ...prev, name: event.target.value }))}
        placeholder="Your name"
        error={errors.name}
        accentColor={PRIMARY_COLOR}
        leftIcon={<FiUser size={15} />}
        autoComplete="name"
      />
    </VStack>
  );

  const renderSellerBasicsStep = () => {
    const trimmedStoreName = sellerData.storeName.trim();
    const canShowAvailability = trimmedStoreName.length >= STORE_NAME_CHECK_MIN_LENGTH;
    const storeNameHint = storeNameChecking
      ? "Checking shop name..."
      : canShowAvailability && isStoreNameAvailable
        ? "Shop name is available."
        : "This name should be unique for your storefront.";

    return (
      <VStack align="stretch" spacing={{ base: 4, md: 5 }}>
        <RegisterInput
          label="Owner Name"
          required
          name="name"
          type="text"
          value={userData.name}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setUserData((prev) => ({ ...prev, name: event.target.value }))}
          placeholder="Your full name"
          error={errors.name}
          accentColor={PRIMARY_COLOR}
          leftIcon={<FiUser size={15} />}
          autoComplete="name"
        />

        <RegisterInput
          label="Store Name"
          required
          name="storeName"
          type="text"
          value={sellerData.storeName}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
            const nextStoreName = event.target.value;
            setSellerData((prev) => ({ ...prev, storeName: nextStoreName }));
            setIsStoreNameAvailable(null);
            if (duplicateShopName && nextStoreName.trim().toLowerCase() !== duplicateShopName) {
              setDuplicateShopName("");
              clearStoreNameDuplicateError();
            }
          }}
          placeholder="Ex. Sharma Electronics"
          error={errors.storeName}
          hint={storeNameHint}
          accentColor={PRIMARY_COLOR}
          leftIcon={<FiShoppingBag size={15} />}
          rightIcon={
            storeNameChecking ? (
              <Spinner size="xs" color={PRIMARY_COLOR} />
            ) : canShowAvailability && isStoreNameAvailable ? (
              <FiCheckCircle size={16} color="#16A34A" />
            ) : undefined
          }
        />

        <RegisterInput
          label="GST Number"
          name="gstNumber"
          type="text"
          value={sellerData.gstNumber}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            setSellerData((prev) => ({
              ...prev,
              gstNumber: normalizeGstNumber(event.target.value),
            }))
          }
          placeholder="Optional — e.g. 22AAAAA0000A1Z5"
          error={errors.gstNumber}
          hint="Leave blank if you don't have one"
          accentColor={PRIMARY_COLOR}
        />

        <RegisterInput
          as="textarea"
          label="About Your Shop"
          name="description"
          value={sellerData.description}
          onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setSellerData((prev) => ({ ...prev, description: event.target.value }))}
          placeholder="What do you sell? What makes your store special?"
          accentColor={PRIMARY_COLOR}
          rows={3}
        />
      </VStack>
    );
  };

  const renderSellerCategoriesStep = () => (
    <VStack align="stretch" spacing={3}>
      <CategorySelector
        categories={categoryOptions}
        selected={sellerData.categories}
        onChange={(categories) =>
          setSellerData((prev) => ({ ...prev, categories }))
        }
        loading={categoryLoading}
        primaryColor={PRIMARY_COLOR}
        maxSelection={5}
      />
      <FieldError message={errors.categories} />
    </VStack>
  );
    // <VStack align="stretch" spacing={5}>
    //   <Box
    //     border="1.5px solid"
    //     borderColor="gray.200"
    //     borderRadius="2xl"
    //     bg="gray.50"
    //     p={{ base: 4, md: 5 }}
    //   >
    //     <Text fontSize="md" fontWeight="700" color="gray.900">
    //       Select shop categories
    //     </Text>
    //     <Text fontSize="sm" color="gray.500" mt={1}>
    //       These categories will decide what the seller can choose while adding products later.
    //     </Text>

    //     <Box mt={5}>
    //       {categoryLoading ? (
    //         <HStack color="gray.500">
    //           <Spinner size="sm" color={PRIMARY_COLOR} />
    //           <Text fontSize="sm">Loading categories...</Text>
    //         </HStack>
    //       ) : rootCategoryOptions.length === 0 ? (
    //         <Box borderRadius="xl" bg="white" border="1px solid" borderColor="gray.200" p={4}>
    //           <Text fontSize="sm" color="gray.500">
    //             No categories are available yet. Please ask superadmin to add categories first.
    //           </Text>
    //         </Box>
    //       ) : (
    //         <CheckboxGroup
    //           value={sellerData.categories}
    //           onChange={(selected) =>
    //             setSellerData((prev) => ({
    //               ...prev,
    //               categories: selected.map(String),
    //             }))
    //           }
    //         >
    //           <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
    //             {rootCategoryOptions.map((category) => {
    //               const isSelected = sellerData.categories.includes(category.name);
    //               return (
    //                 <Checkbox
    //                   key={category._id}
    //                   value={category.name}
    //                   border="1.5px solid"
    //                   borderColor={isSelected ? PRIMARY_COLOR : "gray.200"}
    //                   borderRadius="xl"
    //                   bg={isSelected ? SOFT_PRIMARY_COLOR : "white"}
    //                   color={isSelected ? "blue.700" : "gray.600"}
    //                   px={4}
    //                   py={3}
    //                   fontWeight="700"
    //                   _hover={{ borderColor: PRIMARY_COLOR, bg: SOFT_PRIMARY_COLOR }}
    //                 >
    //                   {category.name}
    //                 </Checkbox>
    //               );
    //             })}
    //           </SimpleGrid>
    //         </CheckboxGroup>
    //       )}
    //     </Box>

    //     <FieldError message={errors.categories} />
    //   </Box>

    //   {sellerData.categories.length ? (
    //     <HStack spacing={2} flexWrap="wrap">
    //       {sellerData.categories.map((categoryName) => (
    //         <Badge key={categoryName} colorScheme="brand" borderRadius="full" px={3} py={1}>
    //           {categoryName}
    //         </Badge>
    //       ))}
    //     </HStack>
    //   ) : null}
    // </VStack>
  const renderSellerLocationStep = () => (
    <VStack align="stretch" spacing={6}>
      {/* Map Card */}
      <Box
        borderRadius="2xl"
        overflow="hidden"
        border="1.5px solid"
        borderColor="gray.200"
      >
        {/* Card Header */}
        <Box px={4} pt={4} pb={3} bg="gray.50">
          <Text fontSize="md" fontWeight="700" color="gray.900" lineHeight="1.3">
            Shop location
          </Text>
          <Text fontSize="sm" color="gray.500" mt={0.5}>
            Tap the map to pin your shop, or search below.
          </Text>
        </Box>

        {/* Map Container */}
        <Box
          h={{ base: "280px", md: "380px" }}
          bg="var(--color-surface-hover)"
          position="relative"
          borderTopWidth="1px"
          borderColor="gray.200"
        >
          {!GOOGLE_MAPS_API_KEY ? (
            <CenteredBox h="100%">
              <Text fontSize="sm" color="gray.500" textAlign="center" px={6}>
                Add <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to enable the map.
              </Text>
            </CenteredBox>
          ) : loadError ? (
            <CenteredBox h="100%">
              <Text fontSize="sm" color="red.500" textAlign="center">
                Failed to load Google Maps.
              </Text>
            </CenteredBox>
          ) : !isLoaded ? (
            <CenteredBox h="100%">
              <Spinner size="sm" color="var(--color-secondary)" />
            </CenteredBox>
          ) : (
            <>
              {/* Search Bar — floated top */}
              <Box
                position="absolute"
                top={3}
                left={3}
                right={3}
                zIndex={2}
              >
                <Box
                  bg={panelBg}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor={headerBorder}
                  boxShadow="0 2px 8px rgba(0,0,0,0.12)"
                  overflow="hidden"
                >
                  <Autocomplete onLoad={onLoadAutocomplete} onPlaceChanged={onPlaceChanged}>
                    <Input
                      placeholder="Search for a location…"
                      h="44px"
                      border="none"
                      fontSize="sm"
                      bg="transparent"
                      color={headerText}
                      _focus={{ boxShadow: "none" }}
                      px={4}
                    />
                  </Autocomplete>
                </Box>
              </Box>

              {/* Use Current Location — floated bottom-right */}
              <Box position="absolute" bottom={3} right={3} zIndex={2}>
                <IconButton
                  aria-label="Use current location"
                  icon={<FiNavigation />}
                  onClick={() => detectCurrentLocation()}
                  isLoading={detectingLocation || geocoding}
                  bg={panelBg}
                  border="1px solid"
                  borderColor={headerBorder}
                  color="var(--color-primary)"
                  borderRadius="xl"
                  boxShadow="0 2px 8px rgba(0,0,0,0.15)"
                  h="44px"
                  w="44px"
                  minW="44px"
                  _hover={{ bg: "var(--color-surface-soft)" }}
                  _active={{ bg: "var(--color-surface-soft)" }}
                />
              </Box>

              {/* Pin Status Badge — floated bottom-left */}
              <Box position="absolute" bottom={3} left={3} zIndex={2}>
                <HStack
                  bg={panelBg}
                  border="1px solid"
                  borderColor={headerBorder}
                  borderRadius="full"
                  px={3}
                  py={1.5}
                  spacing={1.5}
                  boxShadow="0 1px 4px rgba(0,0,0,0.12)"
                >
                  <Box
                    w="7px"
                    h="7px"
                    borderRadius="full"
                    bg={selectedPoint ? "green.400" : "gray.300"}
                    flexShrink={0}
                  />
                  <Text fontSize="xs" fontWeight="600" color={selectedPoint ? "green.700" : "gray.500"}>
                    {selectedPoint
                      ? `${selectedPoint.lat.toFixed(4)}, ${selectedPoint.lng.toFixed(4)}`
                      : "No pin selected"}
                  </Text>
                </HStack>
              </Box>

              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={mapCenter}
                zoom={selectedPoint ? 15 : 11}
                options={{
                  ...mapOptions,
                  mapTypeControl: false,
                  streetViewControl: false,
                  fullscreenControl: false,
                  zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
                }}
                onClick={handleMapClick}
              >
                {selectedPoint && (
                  <MarkerF position={{ lat: selectedPoint.lat, lng: selectedPoint.lng }} />
                )}
              </GoogleMap>
            </>
          )}
        </Box>

        {/* Coordinates error */}
        {errors.coordinates && (
          <Box px={4} pb={2}>
            <FieldError message={errors.coordinates} />
          </Box>
        )}
      </Box>

      {/* Address Fields */}
      <Box>
        <Text fontSize="sm" fontWeight="700" color="gray.900" mb={4}>
          Address details
        </Text>

        <VStack spacing={4} align="stretch">
          {/* Address — full width */}
          <RegisterInput
            label="Address"
            required
            name="address"
            type="text"
            value={sellerData.location.address}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSellerFieldValue("location.address", e.target.value)}
            placeholder="Street address"
            error={errors.address}
            accentColor={PRIMARY_COLOR}
          />

          {/* City + State — side by side */}
          <SimpleGrid columns={2} spacing={3}>
            <RegisterInput
              label="City"
              required
              name="city"
              type="text"
              value={sellerData.location.city}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSellerFieldValue("location.city", e.target.value)}
              placeholder="City"
              error={errors.city}
              accentColor={PRIMARY_COLOR}
            />

            <RegisterInput
              label="State"
              required
              name="state"
              type="text"
              value={sellerData.location.state}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSellerFieldValue("location.state", e.target.value)}
              placeholder="State"
              error={errors.state}
              accentColor={PRIMARY_COLOR}
            />
          </SimpleGrid>

          {/* Postal Code + Country — side by side */}
          <SimpleGrid columns={2} spacing={3}>
            <RegisterInput
              label="Postal code"
              name="postalCode"
              type="text"
              value={sellerData.location.postalCode}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSellerFieldValue("location.postalCode", e.target.value)}
              placeholder="000000"
              accentColor={PRIMARY_COLOR}
            />

            <RegisterInput
              label="Country"
              required
              name="country"
              type="text"
              value={sellerData.location.country}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSellerFieldValue("location.country", e.target.value)}
              placeholder="Country"
              error={errors.country}
              accentColor={PRIMARY_COLOR}
            />
          </SimpleGrid>
        </VStack>
      </Box>
    </VStack>
  );

  const renderSellerPhotosStep = () => {
    const completedMediaCount =
      Number(Boolean(sellerData.logo.file.length)) +
      Number(Boolean(sellerData.coverImage.file.length)) +
      Number(Boolean(sellerData.gallery.length));

    return (
      <VStack align="stretch" spacing={5} px={1}>
        {/* Header */}
        <Box>
          <Heading fontSize="lg" mt={1}>
            Add photos
          </Heading>

          <Text fontSize="sm" color="gray.500">
            Better photos = more trust 📈
          </Text>

          {/* Progress */}
          <Progress
            value={(completedMediaCount / 3) * 100}
            size="xs"
            mt={3}
            colorScheme="brand"
            borderRadius="full"
          />
        </Box>

        {/* Upload tiles */}
        <VStack spacing={4} align="stretch">
          <UploadTile
            title="Shop logo"
            subtitle="Used across your shop"
            icon={FiShoppingBag}
            file={sellerData.logo.file}
            onPreview={() => handlePreviewImage(sellerData.logo.file[0] || null)}
            onFileChange={(file) =>
              setSellerData((prev) => ({
                ...prev,
                logo: {
                  file: file ? [file] : [],
                  isAdd: file ? 1 : 0,
                  isDeleted: file ? 0 : 1,
                },
              }))
            }
            onRemove={() =>
              setSellerData((prev) => ({
                ...prev,
                logo: { file: [], isAdd: 0, isDeleted: 1 },
              }))
            }
          />

          <UploadTile
            title="Cover image"
            subtitle="Your shop banner"
            icon={FiImage}
            file={sellerData.coverImage.file}
            onPreview={() => handlePreviewImage(sellerData.coverImage.file[0] || null)}
            onFileChange={(file) =>
              setSellerData((prev) => ({
                ...prev,
                coverImage: {
                  file: file ? [file] : [],
                  isAdd: file ? 1 : 0,
                  isDeleted: file ? 0 : 1,
                },
              }))
            }
            onRemove={() =>
              setSellerData((prev) => ({
                ...prev,
                coverImage: { file: [], isAdd: 0, isDeleted: 1 },
              }))
            }
          />

          <GalleryBlock
            gallery={sellerData.gallery}
            setSellerData={setSellerData}
            handleGalleryFilesSelected={handleGalleryFilesSelected}
            onPreview={(index) =>
              handlePreviewImage(sellerData.gallery[index]?.file || null)
            }
          />
        </VStack>
      </VStack>
    );
  };

  const renderOtpStep = () => (
    <VStack spacing={{ base: 4, md: 8 }} align="center">
      <Text textAlign="center" color={headerSub} fontSize={{ base: "sm", md: "md" }}>
        Enter the OTP sent to {userData.phone}
      </Text>
      <HStack justify="center" spacing={{ base: 2, sm: 3 }}>
        <PinInput
          otp
          type="number"
          value={otp}
          onChange={handleOtpChange}
          size="md"
          focusBorderColor={PRIMARY_COLOR}
          autoFocus={isOtpStep}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <PinInputField
              key={i}
              ref={i === 0 ? otpInputRef : undefined}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              borderRadius="14px"
              bg={otpBg}
              border="1.5px solid"
              borderColor={otpBorder}
              color={otpColor}
              fontSize={{ base: "lg", sm: "xl" }}
              fontWeight="700"
              textAlign="center"
              h={{ base: "46px", sm: "52px" }}
              w={{ base: "46px", sm: "52px" }}
              _focus={{
                borderWidth: "2px",
                borderColor: PRIMARY_COLOR,
                bg: otpFocusBg,
                boxShadow: `0 0 0 3px ${intent === "seller" ? "rgba(20, 184, 166, 0.15)" : "rgba(59, 130, 246, 0.15)"}`
              }}
            />
          ))}
        </PinInput>
      </HStack>
      <FieldError message={errors.otp} />
      <HStack justify="space-between" w="full" maxW="340px" pt={1}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          color={headerSub}
          onClick={handleBack}
          isDisabled={loading}
        >
          Change number
        </Button>
        <Button
          type="button"
          variant="link"
          size="sm"
          color={PRIMARY_COLOR}
          fontWeight="700"
          isDisabled={otpTimer > 0 || loading}
          onClick={() => void submitRegistration()}
        >
          Resend {otpTimer > 0 ? `in ${otpTimer}s` : "now"}
        </Button>
      </HStack>
      <Text fontSize="xs" color={headerSub} textAlign="center">
        You can go back if you want to change the phone number or signup details.
      </Text>
    </VStack>
  );

  const renderCurrentStep = () => {
    switch (activeStep.title) {
      case "Let's get started":
        return renderPhoneStep();
      case "Tell us about you":
        return renderUserProfileStep();
      case "Tell us about your shop":
        return renderSellerBasicsStep();
      case "Choose categories":
        return renderSellerCategoriesStep();
      case "Set your shop location":
        return renderSellerLocationStep();
      case "Show your shop":
        return renderSellerPhotosStep();
      case "Verify OTP":
        return renderOtpStep();
      default:
        return renderPhoneStep();
    }
  };

  return (
    <MotionBox
      w="full"
      minH="100vh"
      h={{ base: "auto", md: "100vh" }}
      overflow={{ base: "visible", md: "hidden" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <Flex minH="100vh" direction={{ base: "column", md: "row" }}>

        {/* ─── LEFT PANEL (desktop only) ─── */}
        <Box
          display={{ base: "none", md: "flex" }}
          flexDirection="column"
          w={{ md: "400px", xl: "42%" }}
          flexShrink={0}
          position="sticky"
          top={0}
          h="100vh"
          bg="#0F172A"
          px={{ md: 10, xl: 14 }}
          py={12}
          overflow="hidden"
        >
          {/* Background Orbs */}
          <Box
            position="absolute"
            top="-20%"
            left="-15%"
            w="600px"
            h="600px"
            bg="#1E40AF"
            opacity="0.2"
            filter="blur(120px)"
            borderRadius="full"
            zIndex={0}
          />
          <Box
            position="absolute"
            bottom="-25%"
            right="-15%"
            w="600px"
            h="600px"
            bg="#2563EB"
            opacity="0.15"
            filter="blur(120px)"
            borderRadius="full"
            zIndex={0}
          />
          <Box
            position="absolute"
            top="50%"
            left="50%"
            transform="translate(-50%, -50%)"
            w="500px"
            h="500px"
            bg="#3B82F6"
            opacity="0.08"
            filter="blur(100px)"
            borderRadius="full"
            zIndex={0}
          />

          {/* Subtle dot pattern */}
     <Box
  position="absolute"
  inset={0}
  opacity={0.03}
  backgroundImage={`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM36 4V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`}
  backgroundRepeat="repeat"
  backgroundSize="60px 60px"
  zIndex={0}
/>
          {/* Branding */}
          <HStack spacing={3} mb="auto" zIndex={1}>
            <Box
              w="44px"
              h="44px"
              borderRadius="14px"
              bg="white"
              display="flex"
              alignItems="center"
              justifyContent="center"
              boxShadow="0 8px 24px rgba(37, 99, 235, 0.3)"
              position="relative"
              overflow="hidden"
            >
              <Box
                position="absolute"
                inset={0}
                bgGradient="linear(to-br, var(--color-primary), var(--color-secondary))"
                opacity={0.1}
              />
              <Icon as={FiShoppingBag} color="#2563EB" boxSize={6} zIndex={1} />
            </Box>
            <Box>
              <Text fontWeight="800" fontSize="xl" color="white" letterSpacing="-0.02em" lineHeight="1.2">
                Business Sahayata
              </Text>
              <Text fontSize="xs" color="var(--color-secondary)" fontWeight="600" mt={0.5}>
                Your business companion
              </Text>
            </Box>
          </HStack>

          {/* Illustration + Points */}
          <Box flex={1} display="flex" flexDirection="column" justifyContent="center" gap={10} zIndex={1} w="full">
            <Box w="100%" maxW={{ md: "300px", xl: "360px" }} mx="auto">
              <AnimatePresence mode="wait">
                <MotionBox
                  key={activeStep.title}
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.95 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                >
                  {meta.illustration}
                </MotionBox>
              </AnimatePresence>
            </Box>

            <AnimatePresence mode="wait">
              <MotionBox
                key={`text-${activeStep.title}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, delay: 0.08 }}
              >
                <Text
                  fontSize={{ md: "xl", xl: "2xl" }}
                  fontWeight="800"
                  color="white"
                  letterSpacing="-0.02em"
                  lineHeight="1.2"
                  mb={5}
                >
                  {meta.tagline}
                </Text>
                <VStack align="stretch" spacing={3.5}>
                  {meta.points.map((point, i) => (
                    <HStack key={i} spacing={3} align="center">
                      <Flex
                        w="32px"
                        h="32px"
                        borderRadius="10px"
                        flexShrink={0}
                        bg="whiteAlpha.200"
                        backdropFilter="blur(10px)"
                        align="center"
                        justify="center"
                        border="1px solid"
                        borderColor="whiteAlpha.300"
                      >
                        <Icon as={point.icon} boxSize={4} color="white" />
                      </Flex>
                      <Text fontSize="sm" fontWeight="500" color="whiteAlpha.900">
                        {point.text}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              </MotionBox>
            </AnimatePresence>
          </Box>

          {/* Step Progress */}
          <VStack align="stretch" spacing={3} mt="auto" pt={8} zIndex={1}>
            <HStack justify="space-between" align="center">
              <Text fontSize="xs" fontWeight="700" color="whiteAlpha.600" textTransform="uppercase" letterSpacing="0.05em">
                Step {stepIndex + 1} of {steps.length}
              </Text>
              <Text fontSize="xs" fontWeight="600" color="whiteAlpha.800">
                {Math.round(progress)}% Completed
              </Text>
            </HStack>
            <HStack spacing={1.5} w="full">
              {steps.map((_, i) => (
                <Box
                  key={i}
                  h="4px"
                  flex={i === stepIndex ? 2 : 1}
                  borderRadius="full"
                  bg={i === stepIndex ? "white" : (i < stepIndex ? "whiteAlpha.500" : "whiteAlpha.200")}
                  transition="all 0.3s ease"
                />
              ))}
            </HStack>
          </VStack>
        </Box>

        {/* ─── RIGHT PANEL (form) ─── */}
        <Box
          flex={1}
          h={{ base: "auto", md: "100vh" }}
          display="flex"
          flexDirection="column"
          bg={panelBg}
          position="relative"
        >
          {/* Sticky Header */}
          <Box
            position="sticky"
            top={0}
            bg={panelBg}
            zIndex={20}
            borderBottom="1px solid"
            borderColor={headerBorder}
            px={{ base: 4, md: 8 }}
            py={{ base: 3, md: 4 }}
            pt={{ base: "calc(env(safe-area-inset-top, 0px) + 12px)", md: 4 }}
          >
            <Flex justify="space-between" align="flex-start" gap={3}>
              <HStack spacing={3} align="flex-start" minW={0}>
                {stepIndex > 0 && (
                  <IconButton
                    aria-label="Go back"
                    icon={<ArrowBackIcon />}
                    variant="ghost"
                    size="sm"
                    borderRadius="full"
                    onClick={handleBack}
                    bg={backBtnBg}
                    _hover={{ bg: "var(--color-surface-alt)" }}
                    mt={0.5}
                    flexShrink={0}
                  />
                )}
                <Flex
                  w={{ base: "38px", md: "42px" }}
                  h={{ base: "38px", md: "42px" }}
                  borderRadius="12px"
                  bg={SOFT_PRIMARY_COLOR}
                  color={PRIMARY_COLOR}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={meta.points?.[0]?.icon || FiPhone} boxSize={{ base: 4, md: 5 }} />
                </Flex>
                <Box minW={0}>
                  <Heading fontSize={{ base: "lg", md: "xl" }} color={headerText} fontWeight="800" letterSpacing="-0.02em" lineHeight="1.2">
                    {activeStep.title}
                  </Heading>
                  <Text color={headerSub} fontSize={{ base: "xs", md: "sm" }} fontWeight="500" mt={1} lineHeight="1.35">
                    {activeStep.subtitle}
                  </Text>
                </Box>
              </HStack>
              <Badge
                bg={SOFT_PRIMARY_COLOR}
                color={PRIMARY_COLOR}
                borderRadius="full"
                px={2.5}
                py={1}
                fontSize="10px"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.05em"
                flexShrink={0}
                whiteSpace="nowrap"
              >
                Step {stepIndex + 1}/{steps.length}
              </Badge>
            </Flex>
          </Box>

          {/* Scrollable Content */}
          <Box flex={1} overflowY="auto">
            <Flex minH="100%" direction="column">
              <Box flex={1} minH={{ base: 4, md: 8 }} />

              <Box w="full" maxW={{ base: "full", md: "600px", xl: "750px" }} mx="auto" px={{ base: 2, md: 8 }}>
                <AnimatePresence mode="wait">
                  <MotionBox
                    key={`${intent}-${stepIndex}`}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                  >
                    {renderCurrentStep()}
                  </MotionBox>
                </AnimatePresence>

                {/* Desktop CTA */}
                <VStack spacing={5} mt={8} display={{ base: "none", md: "flex" }}>
                  <Button
                    w="full"
                    h="56px"
                    bg={PRIMARY_COLOR}
                    color="white"
                    fontSize="md"
                    fontWeight="600"
                    borderRadius="xl"
                    _hover={{ bg: PRIMARY_COLOR, opacity: 0.9, transform: "translateY(-1px)", boxShadow: "lg" }}
                    _active={{ bg: PRIMARY_COLOR, transform: "translateY(0)" }}
                    transition="all 0.3s ease"
                    onClick={isOtpStep ? () => void handleVerify() : handleContinue}
                    isLoading={loading}
                  >
                    {isOtpStep ? "Verify & Continue" : "Continue"}
                    {!isOtpStep && <Icon as={FiChevronRight} ml={2} />}
                  </Button>

                  <Text textAlign="center" color="gray.500" fontSize="xs">
                    By continuing, you agree to our{" "}
                    <a href="/terms" style={{ textDecoration: "underline", fontWeight: 600 }}>
                      Terms of Service
                    </a>{" "}
                    and{" "}
                    <a href="/privacy" style={{ textDecoration: "underline", fontWeight: 600 }}>
                      Privacy Policy
                    </a>
                    .
                  </Text>

                  <Text textAlign="center" color="gray.500" fontSize="sm" fontWeight="500">
                    Already have an account?{" "}
                    <Button
                      type="button"
                      variant="link"
                      color={PRIMARY_COLOR}
                      fontWeight="700"
                      fontSize="sm"
                      isDisabled={isRouteTransitioning}
                      onClick={() => navigateWithAnimation("/login")}
                    >
                      Sign in
                    </Button>
                  </Text>
                </VStack>
              </Box>

              <Box flex={1} minH={{ base: 24, md: 8 }} />
            </Flex>
          </Box>

          {/* ─── Mobile Sticky Footer ─── */}
          <Box
            display={{ base: "block", md: "none" }}
            position="fixed"
            bottom={0}
            left={0}
            right={0}
            bg={panelBg}
            px={5}
            pt={3}
            pb="calc(env(safe-area-inset-bottom, 0px) + 12px)"
            zIndex={30}
            borderTop="1px solid"
            borderColor={headerBorder}
            boxShadow="0 -4px 20px rgba(0,0,0,0.05)"
          >
            <VStack spacing={3}>
              <Button
                w="full"
                h="48px"
                bg={PRIMARY_COLOR}
                color="white"
                fontSize="sm"
                fontWeight="700"
                borderRadius="xl"
                onClick={isOtpStep ? () => void handleVerify() : handleContinue}
                isLoading={loading}
                _hover={{ bg: PRIMARY_COLOR, opacity: 0.9 }}
                _active={{ bg: PRIMARY_COLOR, transform: "scale(0.98)" }}
                transition="all 0.3s ease"
              >
                {isOtpStep ? "Verify & Continue" : "Continue"}
                {!isOtpStep && <Icon as={FiChevronRight} ml={2} />}
              </Button>
              <Text textAlign="center" color="gray.500" fontSize="xs" fontWeight="600">
                Already have an account?{" "}
                <Button
                  type="button"
                  variant="link"
                  color={PRIMARY_COLOR}
                  fontWeight="700"
                  fontSize="xs"
                  onClick={() => navigateWithAnimation("/login")}
                >
                  Sign in
                </Button>
              </Text>
            </VStack>
          </Box>
        </Box>

        {/* Image Preview Modal */}
        <Modal isOpen={isImageModalOpen} onClose={onImageModalClose} isCentered size="xl">
          <ModalOverlay bg="blackAlpha.700" backdropFilter="blur(8px)" />
          <ModalContent bg="transparent" boxShadow="none" mx={4}>
            <ModalCloseButton color="white" zIndex={10} bg="blackAlpha.500" borderRadius="full" />
            <ModalBody p={0}>
              <Flex justify="center" align="center">
                {previewImageUrl && (
                  <Image
                    src={previewImageUrl}
                    alt="Preview"
                    maxH="80vh"
                    objectFit="contain"
                    borderRadius="2xl"
                    boxShadow="2xl"
                  />
                )}
              </Flex>
            </ModalBody>
          </ModalContent>
        </Modal>

      </Flex>
    </MotionBox>
  );
});

export default SignUpForm;

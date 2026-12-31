"use client";

import { CloseIcon } from "@chakra-ui/icons";
import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import axios from "axios";
import {
  Box,
  Button,
  Center,
  Checkbox,
  Divider,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Icon,
  IconButton,
  Image,
  Input,
  Portal,
  Select,
  SimpleGrid,
  SlideFade,
  Spinner,
  Switch,
  Text,
  Textarea,
  useBreakpointValue,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { Field, FieldArray, Form, Formik } from "formik";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FaBolt,
  FaBoxOpen,
  FaCamera,
  FaChevronRight,
  FaCogs,
  FaFileAlt,
  FaGift,
  FaImage,
  FaInfoCircle,
  FaMagic,
  FaPlus,
  FaRupeeSign,
  FaSave,
  FaStar,
  FaTag,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { buildBase64ImageUpload } from "../../../config/utils/imageUpload";
import { dashboardPalette } from "../../../layouts/dashboardLayout/dashboardPalette";
import { useMerchantFormSx } from "../../shop/component/merchantTheme";
import { DEFAULT_LOW_STOCK_THRESHOLD } from "../utils/stockThreshold";
import CustomDrawer from "../../../component/common/Drawer/CustomDrawer";
import FreebieProductModal from "./FreebieProductModal";
import SkuStockEditor from "./SkuStockEditor";

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues: any;
  validationSchema: any;
  onSubmit: any;
  categories: any[];
  offersList?: any[];
  products?: any[];
  isEdit: boolean;
}

const VariantOptionsInput = ({
  options,
  onChangeOptions,
  onBlur,
  inputProps,
}: {
  options: string[];
  onChangeOptions: (next: string[]) => void;
  onBlur: () => void;
  inputProps: any;
}) => {
  const [text, setText] = useState(() =>
    Array.isArray(options) ? options.filter(Boolean).join(", ") : ""
  );

  useEffect(() => {
    const parsed = text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const incoming = Array.isArray(options) ? options.filter(Boolean) : [];
    if (parsed.join("|") !== incoming.join("|")) {
      setText(incoming.join(", "));
    }
  }, [options]);

  return (
    <Input
      value={text}
      placeholder="e.g. S, M, L or 256, 512"
      {...inputProps}
      onChange={(event) => {
        const raw = event.target.value;
        setText(raw);
        const nextOptions = raw
          .split(",")
          .map((option) => option.trim())
          .filter(Boolean);
        onChangeOptions(nextOptions);
      }}
      onBlur={() => {
        const normalized = text
          .split(",")
          .map((option) => option.trim())
          .filter(Boolean);
        setText(normalized.join(", "));
        onBlur();
      }}
    />
  );
};

type SectionId =
  | "basic"
  | "pricing"
  | "description"
  | "promotions"
  | "config"
  | "media";

type SectionTint = "sage" | "green" | "cyan" | "violet" | "indigo" | "rose";

const FORM_SECTIONS: {
  id: SectionId;
  title: string;
  subtitle: string;
  icon: any;
  tint: SectionTint;
}[] = [
  { id: "basic", title: "Basic Details", subtitle: "Identity of the product", icon: FaInfoCircle, tint: "sage" },
  { id: "pricing", title: "Pricing & Stock", subtitle: "Set price, tax and inventory", icon: FaRupeeSign, tint: "green" },
  { id: "description", title: "Description", subtitle: "Tell customers what makes it great", icon: FaFileAlt, tint: "cyan" },
  { id: "promotions", title: "Promotions", subtitle: "Discounts, freebies, offers", icon: FaGift, tint: "violet" },
  { id: "config", title: "Variants & Tags", subtitle: "Configurations and labels", icon: FaCogs, tint: "indigo" },
  { id: "media", title: "Product Media", subtitle: "Photos that sell the item", icon: FaImage, tint: "rose" },
];

const SECTION_TONES = {
  light: {
    sage: { bg: "#E8F7F1", color: "#1D7A61", soft: "rgba(29, 122, 97, 0.08)" },
    green: { bg: "#ECFDF5", color: "#15803D", soft: "rgba(21, 128, 61, 0.08)" },
    cyan: { bg: "#ECFEFF", color: "#0E7490", soft: "rgba(14, 116, 144, 0.08)" },
    violet: { bg: "#F5F3FF", color: "#6D28D9", soft: "rgba(109, 40, 217, 0.08)" },
    indigo: { bg: "#EEF2FF", color: "#4338CA", soft: "rgba(67, 56, 202, 0.08)" },
    rose: { bg: "#FFF1F2", color: "#BE123C", soft: "rgba(190, 18, 60, 0.08)" },
  },
  dark: {
    sage: { bg: "rgba(45, 212, 191, 0.14)", color: "#7DD3C7", soft: "rgba(45, 212, 191, 0.08)" },
    green: { bg: "rgba(16, 185, 129, 0.14)", color: "#6EE7B7", soft: "rgba(16, 185, 129, 0.08)" },
    cyan: { bg: "rgba(34, 211, 238, 0.14)", color: "#67E8F9", soft: "rgba(34, 211, 238, 0.08)" },
    violet: { bg: "rgba(139, 92, 246, 0.14)", color: "#C4B5FD", soft: "rgba(139, 92, 246, 0.08)" },
    indigo: { bg: "rgba(99, 102, 241, 0.16)", color: "#A5B4FC", soft: "rgba(99, 102, 241, 0.08)" },
    rose: { bg: "rgba(244, 63, 94, 0.14)", color: "#FDA4AF", soft: "rgba(244, 63, 94, 0.08)" },
  },
} as const;

const getProductImage = (image: any) => image?.preview || image || "https://via.placeholder.com/600x600?text=Product";

const getErrorText = (error: unknown) => (typeof error === "string" ? error : undefined);

const buildTouchedState = (errors: any): any => {
  if (Array.isArray(errors)) {
    return errors.map((item) => buildTouchedState(item));
  }

  if (errors && typeof errors === "object") {
    return Object.fromEntries(
      Object.entries(errors).map(([key, value]) => [key, buildTouchedState(value)])
    );
  }

  return true;
};

const collectErrorMessages = (errors: Record<string, any>): string[] => {
  if (!errors || typeof errors !== "object") {
    return [];
  }

  const messages: string[] = [];

  Object.values(errors).forEach((value) => {
    if (typeof value === "string") {
      messages.push(value);
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (typeof item === "string") {
          messages.push(item);
        } else if (item && typeof item === "object") {
          messages.push(...collectErrorMessages(item));
        }
      });
      return;
    }

    if (value && typeof value === "object") {
      messages.push(...collectErrorMessages(value));
    }
  });

  return messages;
};

const DRAWER_TRANSITION_MS = 260;

const ProductForm: React.FC<ProductFormProps> = ({
  isOpen,
  onClose,
  initialValues,
  validationSchema,
  onSubmit,
  categories,
  offersList = [],
  products = [],
  isEdit,
}) => {
  const merchantFormSx = useMerchantFormSx();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quickFileInputRef = useRef<HTMLInputElement>(null);
  const quickCameraInputRef = useRef<HTMLInputElement>(null);
  const freebieModalTargetOfferRef = useRef<string | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [activeSection, setActiveSection] = useState<SectionId>("basic");
  const [isQuickMode, setIsQuickMode] = useState<boolean>(!isEdit);
  const [isAiFilling, setIsAiFilling] = useState<boolean>(false);
  const [tagInput, setTagInput] = useState("");
  const [isFreebieModalOpen, setIsFreebieModalOpen] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  const isDesktop = useBreakpointValue({ base: false, md: true }) ?? false;
  const isDark = useColorModeValue(false, true);
  const overlayBg = useColorModeValue("rgba(15, 23, 42, 0.24)", "rgba(2, 6, 23, 0.62)");
  const shell = useColorModeValue("white", dashboardPalette.shell);
  const surface = useColorModeValue("white", dashboardPalette.surface);
  const surfaceMuted = useColorModeValue("#F8FAFC", dashboardPalette.surfaceAlt);
  const surfaceSoft = useColorModeValue("#F1F5F9", dashboardPalette.surfaceSoft);
  const border = useColorModeValue("#E2E8F0", dashboardPalette.border);
  const borderStrong = useColorModeValue("#CBD5E1", dashboardPalette.borderStrong);
  const text = useColorModeValue("#0F172A", dashboardPalette.text);
  const textMuted = useColorModeValue("#64748B", dashboardPalette.textMuted);
  const textSoft = useColorModeValue("#94A3B8", dashboardPalette.textSoft);
  const accent = useColorModeValue("#2563EB", dashboardPalette.accent);
  const accentStrong = useColorModeValue("#1D4ED8", dashboardPalette.accentStrong);
  const accentSoft = useColorModeValue("rgba(37, 99, 235, 0.08)", dashboardPalette.accentSoft);
  const success = useColorModeValue("#15803D", dashboardPalette.success);
  const successSoft = useColorModeValue("rgba(34, 197, 94, 0.12)", dashboardPalette.successSoft);
  const danger = useColorModeValue("#DC2626", dashboardPalette.danger);
  const dangerSoft = useColorModeValue("rgba(239, 68, 68, 0.10)", dashboardPalette.dangerSoft);
  const warningSoft = useColorModeValue("rgba(234, 88, 12, 0.10)", dashboardPalette.warningSoft);
  const sheetShadow = useColorModeValue("0 28px 60px rgba(37, 99, 235, 0.12)", "0 40px 72px rgba(2, 6, 23, 0.34)");
  const heroGradient = useColorModeValue(
    "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
    "linear-gradient(135deg, #102349 0%, #173B7A 100%)"
  );

  const sectionIndex = useMemo(
    () => FORM_SECTIONS.findIndex((section) => section.id === activeSection),
    [activeSection]
  );
  const cancelBorderColor = useColorModeValue("red.300", "red.500");
  const cancelTextColor = useColorModeValue("red.500", "red.300");
  const cancelHoverBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.15)");
  const cancelHoverBorder = useColorModeValue("red.400", "red.400");
  const cancelHoverColor = useColorModeValue("red.600", "red.200");
  const cancelActiveBg = useColorModeValue("red.100", "rgba(239, 68, 68, 0.25)");

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);

      const frame = window.requestAnimationFrame(() => {
        setIsVisible(true);
      });

      return () => {
        window.cancelAnimationFrame(frame);
      };
    }

    setIsVisible(false);

    const timeout = window.setTimeout(() => {
      setShouldRender(false);
    }, DRAWER_TRANSITION_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setActiveSection("basic");
      setIsQuickMode(!isEdit);
      setIsAiFilling(false);
      setTagInput("");
    }
  }, [isOpen, isEdit, initialValues?._id]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

  if (!isOpen) {
    return null;
  }

  const sectionTone = (tint: SectionTint) =>
    isDark ? SECTION_TONES.dark[tint] : SECTION_TONES.light[tint];

  const sharedInputStyles = {
    bg: surfaceMuted,
    borderColor: borderStrong,
    color: text,
    borderRadius: "18px",
    _placeholder: { color: textSoft },
    _hover: { borderColor: accent },
    _focusVisible: {
      borderColor: accent,
      boxShadow: `0 0 0 1px ${accent}`,
      bg: surface,
    },
  };

  const selectMenuSx = {
    option: {
      color: isDark ? dashboardPalette.text : "#0F172A",
      backgroundColor: isDark ? dashboardPalette.shell : "#FFFFFF",
    },
  };

  const runPhotoAiAutofill = async (
    imageItem: any,
    setFieldValue: (field: string, value: any) => void,
    rootCategories: any[],
    currentValues: any
  ) => {
    const base64 = String(imageItem?.buffer || "").trim();
    if (!base64) {
      toast({
        title: "Upload a new photo first",
        description: "Select or snap a product photo to auto-fill details with AI.",
        status: "info",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsAiFilling(true);
    try {
      const response = await axios.post("/product/ai-autofill", {
        imageBase64: base64,
        mimeType: imageItem?.type || "image/webp",
        fileName: imageItem?.filename || "",
        categoryNames: rootCategories.map((c: any) => c?.name).filter(Boolean),
      });

      const suggestion = response?.data?.data;
      if (!suggestion) return;

      let filledAny = false;
      if (suggestion.name && !String(currentValues?.name || "").trim()) {
        setFieldValue("name", suggestion.name);
        filledAny = true;
      } else if (suggestion.name && suggestion.source !== "fallback") {
        setFieldValue("name", suggestion.name);
        filledAny = true;
      }

      if (suggestion.brand) {
        setFieldValue("brand", suggestion.brand);
        filledAny = true;
      }
      if (suggestion.weight) {
        setFieldValue("weight", suggestion.weight);
        filledAny = true;
      }
      if (suggestion.description) {
        setFieldValue("description", suggestion.description);
        filledAny = true;
      }
      if (Array.isArray(suggestion.tags) && suggestion.tags.length > 0) {
        setFieldValue("tags", suggestion.tags);
      }
      if (suggestion.category) {
        const matchedCat = rootCategories.find(
          (c: any) =>
            String(c?.name || "").trim().toLowerCase() ===
            String(suggestion.category).trim().toLowerCase()
        );
        if (matchedCat?._id) {
          setFieldValue("category", matchedCat._id);
          setFieldValue("subCategories", []);
          filledAny = true;
        }
      }

      if (filledAny) {
        toast({
          title: suggestion.source === "fallback" ? "Details suggested from filename" : "Details filled from photo!",
          description: "Check Name & Category, then enter Price & Stock.",
          status: "success",
          duration: 3500,
          isClosable: true,
        });
      }
    } catch (error: any) {
      toast({
        title: "Could not auto-fill from photo",
        description: error?.response?.data?.message || "Please enter product name manually.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsAiFilling(false);
    }
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    setFieldValue: (field: string, value: any) => void,
    currentImages: any[],
    onFirstUpload?: (firstUploaded: any) => void
  ) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    setIsUploadingImages(true);

    try {
      const uploads = await Promise.all(
        files.map(async (file) => {
          const payload = await buildBase64ImageUpload(file, { isAdd: 1, isDeleted: 0 });
          const preview = URL.createObjectURL(file);
          objectUrlsRef.current.push(preview);
          return { ...payload, preview };
        })
      );

      setFieldValue("images", [...currentImages, ...uploads]);
      if (onFirstUpload && currentImages.length === 0 && uploads.length > 0) {
        onFirstUpload(uploads[0]);
      }
    } catch (error: any) {
      toast({
        title: "Image upload failed",
        description: error?.message || "We could not process the selected image files.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setIsUploadingImages(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };

  const handleQuickMediaAction = async (
    source: "camera" | "gallery",
    setFieldValue: (field: string, value: any) => void,
    currentImages: any[],
    onFirstUpload?: (firstUploaded: any) => void
  ) => {
    const triggerWebFallback = () => {
      if (source === "camera") {
        quickCameraInputRef.current?.click();
      } else {
        quickFileInputRef.current?.click();
      }
    };

    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("Camera")) {
      triggerWebFallback();
      return;
    }

    try {
      const permKey = source === "camera" ? "camera" : "photos";
      const currentPerms = await Camera.checkPermissions();
      let status = (currentPerms as any)?.[permKey];

      if (status !== "granted" && status !== "limited") {
        const requested = await Camera.requestPermissions({ permissions: [permKey] });
        status = (requested as any)?.[permKey];
      }

      if (status !== "granted" && status !== "limited") {
        toast({
          title: source === "camera" ? "Camera permission required" : "Gallery permission required",
          description: "Please allow permission in App Settings to add product photos.",
          status: "warning",
          duration: 4000,
          isClosable: true,
        });
        return;
      }

      setIsUploadingImages(true);
      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: source === "camera" ? CameraSource.Camera : CameraSource.Photos,
      });

      if (!photo?.base64String) {
        return;
      }

      const format = (photo.format || "jpeg").toLowerCase();
      const dataUrl = `data:image/${format};base64,${photo.base64String}`;
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `product_${Date.now()}.${format}`, {
        type: blob.type || `image/${format}`,
      });
      const payload = await buildBase64ImageUpload(file, { isAdd: 1, isDeleted: 0 });
      const preview = URL.createObjectURL(file);
      objectUrlsRef.current.push(preview);
      const uploaded = { ...payload, preview };

      setFieldValue("images", [...currentImages, uploaded]);
      if (onFirstUpload && currentImages.length === 0) {
        onFirstUpload(uploaded);
      }
    } catch (error: any) {
      const msg = String(error?.message || "").toLowerCase();
      if (msg.includes("cancel")) {
        return;
      }
      if (msg.includes("not implemented") || msg.includes("unimplemented")) {
        triggerWebFallback();
        return;
      }
      toast({
        title: "Could not open " + source,
        description: error?.message || "Please try again.",
        status: "error",
        duration: 3500,
        isClosable: true,
      });
    } finally {
      setIsUploadingImages(false);
    }
  };

  const showValidationToast = (errors: Record<string, any>) => {
    const messages = collectErrorMessages(errors);
    if (messages.length === 0) {
      return;
    }

    toast({
      title: "Please fix the highlighted fields",
      description: (
        <VStack align="start" spacing={1} mt={1}>
          {messages.slice(0, 5).map((message, index) => (
            <Text key={`${message}-${index}`} fontSize="sm">
              - {message}
            </Text>
          ))}
          {messages.length > 5 ? (
            <Text fontSize="sm" opacity={0.8}>
              ...and {messages.length - 5} more
            </Text>
          ) : null}
        </VStack>
      ),
      status: "error",
      duration: 5500,
      isClosable: true,
      position: "top",
    });
  };

  return (
    <Portal>
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={validationSchema}
        onSubmit={onSubmit}
      >
          {(formik) => {
            const rootCategories = categories.filter((category) => !category.parent);
            const availableSubCategories = categories.filter(
              (category) =>
                category.parent &&
                (category.parent?._id === formik.values.category ||
                  category.parent === formik.values.category)
            );
            const selectedOffers = Array.isArray(formik.values.offers) ? formik.values.offers : [];
            const activeSectionConfig = FORM_SECTIONS.find((section) => section.id === activeSection) || FORM_SECTIONS[0];
            const activeTone = sectionTone(activeSectionConfig.tint);

            const toggleOffer = (offer: any) => {
              const currentIndex = selectedOffers.findIndex((item: any) => item.offerId === offer.offerId);

              if (currentIndex >= 0) {
                formik.setFieldValue(
                  "offers",
                  selectedOffers.filter((item: any) => item.offerId !== offer.offerId)
                );
                return;
              }

              const defaultConfig =
                offer.type === "discount"
                  ? { discountPercentage: "", maxDiscountAmount: "", minCartValue: "" }
                  : offer.type === "buyXgetY"
                    ? { buyQuantity: "", getQuantity: "" }
                    : { freebieProductId: "", freebieProductName: "" };

              formik.setFieldValue("offers", [
                ...selectedOffers,
                {
                  offerId: offer.offerId,
                  type: offer.type,
                  isEnabled: true,
                  config: defaultConfig,
                },
              ]);
            };

            const updateOfferConfig = (offerId: string, key: string, value: any) => {
              const currentIndex = selectedOffers.findIndex((item: any) => item.offerId === offerId);
              if (currentIndex < 0) {
                return;
              }

              formik.setFieldValue(`offers[${currentIndex}].config.${key}`, value);
            };

            const updateOfferEnabled = (offerId: string, enabled: boolean) => {
              const currentIndex = selectedOffers.findIndex((item: any) => item.offerId === offerId);
              if (currentIndex < 0) {
                return;
              }

              formik.setFieldValue(`offers[${currentIndex}].isEnabled`, enabled);
            };

            const openFreebieModal = (offerId: string) => {
              freebieModalTargetOfferRef.current = offerId;
              setIsFreebieModalOpen(true);
            };

            const addTag = () => {
              const nextTag = tagInput.trim();
              if (!nextTag) {
                return;
              }

              const nextTags = Array.isArray(formik.values.tags) ? [...formik.values.tags] : [];
              const hasTag = nextTags.some(
                (tag: string) => tag.toLowerCase() === nextTag.toLowerCase()
              );

              if (!hasTag) {
                formik.setFieldValue("tags", [...nextTags, nextTag]);
              }

              setTagInput("");
            };

            const removeTag = (tagToRemove: string) => {
              formik.setFieldValue(
                "tags",
                (formik.values.tags || []).filter((tag: string) => tag !== tagToRemove)
              );
            };

            const handleSubmitClick = async () => {
              const errors = await formik.validateForm();

              if (Object.keys(errors).length > 0) {
                formik.setTouched(buildTouchedState(errors));
                showValidationToast(errors);
                return;
              }

              await formik.submitForm();
            };

            const goToNextSection = () => {
              if (sectionIndex >= FORM_SECTIONS.length - 1) {
                return;
              }

              setActiveSection(FORM_SECTIONS[sectionIndex + 1].id);
            };

            const goToPreviousSection = () => {
              if (sectionIndex <= 0) {
                return;
              }

              setActiveSection(FORM_SECTIONS[sectionIndex - 1].id);
            };

            const renderMetaEditor = (
              fieldName: "productDetails" | "information",
              label: string,
              hint: string
            ) => (
              <FieldArray name={fieldName}>
                {({ push, remove }) => (
                  <VStack align="stretch" spacing={3}>
                    <HStack justify="space-between" align="center">
                      <Box>
                        <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                          {label}
                        </Text>
                        <Text mt={1} fontSize="sm" color={textMuted}>
                          {hint}
                        </Text>
                      </Box>
                      <Button
                        type="button"
                        leftIcon={<FaPlus />}
                        size="sm"
                        borderRadius="full"
                        variant="ghost"
                        color={accentStrong}
                        _hover={{ bg: accentSoft }}
                        onClick={() => push({ key: "", value: "" })}
                      >
                        Add row
                      </Button>
                    </HStack>

                    {(formik.values[fieldName] || []).length > 0 ? (
                      <VStack align="stretch" spacing={2}>
                        {(formik.values[fieldName] || []).map((row: any, index: number) => (
                          <HStack key={`${fieldName}-${index}`} align="start" spacing={2}>
                            <FormControl
                              isInvalid={Boolean(
                                (formik.errors as any)[fieldName]?.[index]?.key &&
                                  (formik.touched as any)[fieldName]?.[index]?.key
                              )}
                            >
                              <Input
                                value={row?.key || ""}
                                placeholder="Label"
                                {...sharedInputStyles}
                                onChange={(event) =>
                                  formik.setFieldValue(`${fieldName}[${index}].key`, event.target.value)
                                }
                              />
                              <FormErrorMessage>
                                {getErrorText((formik.errors as any)[fieldName]?.[index]?.key)}
                              </FormErrorMessage>
                            </FormControl>

                            <FormControl
                              isInvalid={Boolean(
                                (formik.errors as any)[fieldName]?.[index]?.value &&
                                  (formik.touched as any)[fieldName]?.[index]?.value
                              )}
                            >
                              <Input
                                value={row?.value || ""}
                                placeholder="Value"
                                {...sharedInputStyles}
                                onChange={(event) =>
                                  formik.setFieldValue(`${fieldName}[${index}].value`, event.target.value)
                                }
                              />
                              <FormErrorMessage>
                                {getErrorText((formik.errors as any)[fieldName]?.[index]?.value)}
                              </FormErrorMessage>
                            </FormControl>

                            <IconButton
                              aria-label={`Remove ${label} row`}
                              icon={<FaTrash />}
                              borderRadius="18px"
                              bg={dangerSoft}
                              color={danger}
                              _hover={{ bg: dangerSoft }}
                              _active={{ transform: "scale(0.96)" }}
                              onClick={() => remove(index)}
                            />
                          </HStack>
                        ))}
                      </VStack>
                    ) : (
                      <Box borderRadius="22px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                        <Text fontSize="sm" color={textMuted}>
                          No rows added yet.
                        </Text>
                      </Box>
                    )}
                  </VStack>
                )}
              </FieldArray>
            );

            const renderSectionContent = (sectionId: SectionId) => {
              switch (sectionId) {
                case "basic":
                  return (
                    <VStack align="stretch" spacing={5}>
                      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                        <Field name="name">
                          {({ field, form }: any) => (
                            <FormControl isRequired isInvalid={Boolean(form.errors.name && form.touched.name)}>
                              <FormLabel>Product name</FormLabel>
                              <Input {...field} placeholder="e.g. Wireless headphones" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.name)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="brand">
                          {({ field, form }: any) => (
                            <FormControl isInvalid={Boolean(form.errors.brand && form.touched.brand)}>
                              <FormLabel>Brand</FormLabel>
                              <Input {...field} placeholder="e.g. Sony" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.brand)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>
                        <FormControl>
                          <HStack justify="space-between" mb={1}>
                            <FormLabel mb={0}>Location (Optional)</FormLabel>
                            <Field name="latitude">
                              {({ form }: any) => (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => {
                                    if (typeof navigator !== "undefined" && navigator.geolocation) {
                                      navigator.geolocation.getCurrentPosition((pos) => {
                                        form.setFieldValue("latitude", String(pos.coords.latitude.toFixed(6)));
                                        form.setFieldValue("longitude", String(pos.coords.longitude.toFixed(6)));
                                      });
                                    }
                                  }}
                                >
                                  Detect GPS
                                </Button>
                              )}
                            </Field>
                          </HStack>
                          <SimpleGrid columns={2} spacing={2}>
                            <Field name="latitude">
                              {({ field }: any) => (
                                <Input {...field} placeholder="Latitude" {...sharedInputStyles} />
                              )}
                            </Field>
                            <Field name="longitude">
                              {({ field }: any) => (
                                <Input {...field} placeholder="Longitude" {...sharedInputStyles} />
                              )}
                            </Field>
                          </SimpleGrid>
                        </FormControl>

                        <Field name="sku">
                          {({ field, form }: any) => (
                            <FormControl isInvalid={Boolean(form.errors.sku && form.touched.sku)}>
                              <FormLabel>SKU</FormLabel>
                              <Input {...field} placeholder="e.g. SKU-00123" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.sku)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="category">
                          {({ field, form }: any) => (
                            <FormControl isRequired isInvalid={Boolean(form.errors.category && form.touched.category)}>
                              <FormLabel>Category</FormLabel>
                              <Select
                                {...field}
                                placeholder="Select category"
                                {...sharedInputStyles}
                                sx={selectMenuSx}
                                onChange={(event) => {
                                  form.setFieldValue("category", event.target.value);
                                  form.setFieldValue("subCategories", []);
                                }}
                              >
                                {rootCategories.map((category: any) => (
                                  <option key={category._id} value={category._id}>
                                    {category.name}
                                  </option>
                                ))}
                              </Select>
                              <FormErrorMessage>{getErrorText(form.errors.category)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="weight">
                          {({ field, form }: any) => (
                            <FormControl isInvalid={Boolean(form.errors.weight && form.touched.weight)}>
                              <FormLabel>Weight</FormLabel>
                              <Input {...field} placeholder="e.g. 250g" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.weight)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>
                      </SimpleGrid>

                      <Divider borderColor={border} />

                      <FieldArray name="subCategories">
                        {({ push, remove }) => (
                          <VStack align="stretch" spacing={3}>
                            <HStack justify="space-between" align="center">
                              <Box>
                                <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                                  Subcategories
                                </Text>
                                <Text mt={1} fontSize="sm" color={textMuted}>
                                  Select one or more subcategories for better discoverability.
                                </Text>
                              </Box>
                              <Button
                                type="button"
                                leftIcon={<FaPlus />}
                                size="sm"
                                borderRadius="full"
                                variant="ghost"
                                color={accentStrong}
                                _hover={{ bg: accentSoft }}
                                onClick={() => push("")}
                                isDisabled={!formik.values.category || availableSubCategories.length === 0}
                              >
                                Add
                              </Button>
                            </HStack>

                            {!formik.values.category ? (
                              <Box borderRadius="22px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                                <Text fontSize="sm" color={textMuted}>
                                  Choose a category first to load subcategories.
                                </Text>
                              </Box>
                            ) : availableSubCategories.length === 0 ? (
                              <Box borderRadius="22px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                                <Text fontSize="sm" color={textMuted}>
                                  No subcategories are available for this category yet.
                                </Text>
                              </Box>
                            ) : formik.values.subCategories?.length > 0 ? (
                              <VStack align="stretch" spacing={2}>
                                {formik.values.subCategories.map((subCategory: string, index: number) => (
                                  <HStack key={`subcategory-${index}`} align="start" spacing={2}>
                                    <FormControl
                                      isInvalid={Boolean(
                                        (formik.errors as any).subCategories?.[index] &&
                                          (formik.touched as any).subCategories?.[index]
                                      )}
                                    >
                                      <Select
                                        value={subCategory}
                                        placeholder="Select subcategory"
                                        {...sharedInputStyles}
                                        sx={selectMenuSx}
                                        onChange={(event) =>
                                          formik.setFieldValue(`subCategories[${index}]`, event.target.value)
                                        }
                                      >
                                        {availableSubCategories.map((category: any) => (
                                          <option key={category._id} value={category._id}>
                                            {category.name}
                                          </option>
                                        ))}
                                      </Select>
                                      <FormErrorMessage>
                                        {getErrorText((formik.errors as any).subCategories?.[index])}
                                      </FormErrorMessage>
                                    </FormControl>

                                    <IconButton
                                      aria-label="Remove subcategory"
                                      icon={<FaTrash />}
                                      borderRadius="18px"
                                      bg={dangerSoft}
                                      color={danger}
                                      _hover={{ bg: dangerSoft }}
                                      _active={{ transform: "scale(0.96)" }}
                                      onClick={() => remove(index)}
                                    />
                                  </HStack>
                                ))}
                              </VStack>
                            ) : (
                              <Box borderRadius="22px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                                <Text fontSize="sm" color={textMuted}>
                                  No subcategory selected yet.
                                </Text>
                              </Box>
                            )}
                          </VStack>
                        )}
                      </FieldArray>
                    </VStack>
                  );

                case "pricing":
                  return (
                    <VStack align="stretch" spacing={5}>
                      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                        <Field name="price">
                          {({ field, form }: any) => (
                            <FormControl isRequired isInvalid={Boolean(form.errors.price && form.touched.price)}>
                              <FormLabel>Price (Rs)</FormLabel>
                              <Input {...field} type="number" min={0} step="0.01" placeholder="0.00" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.price)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="discountPrice">
                          {({ field, form }: any) => (
                            <FormControl isInvalid={Boolean(form.errors.discountPrice && form.touched.discountPrice)}>
                              <FormLabel>Discount price (Rs)</FormLabel>
                              <Input {...field} type="number" min={0} step="0.01" placeholder="0.00" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.discountPrice)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="taxRate">
                          {({ field, form }: any) => (
                            <FormControl isInvalid={Boolean(form.errors.taxRate && form.touched.taxRate)}>
                              <FormLabel>Tax rate (%)</FormLabel>
                              <Input {...field} type="number" min={0} max={100} placeholder="18" {...sharedInputStyles} />
                              <FormErrorMessage>{getErrorText(form.errors.taxRate)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>
                      </SimpleGrid>

                      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                        <Field name="stock">
                          {({ field, form }: any) => (
                            <FormControl isRequired isInvalid={Boolean(form.errors.stock && form.touched.stock)}>
                              <FormLabel>Stock quantity</FormLabel>
                              <Input {...field} type="number" min={0} placeholder="0" isReadOnly={form.values.hasSkuStock} {...sharedInputStyles} />
                              {form.values.hasSkuStock ? (
                                <Text mt={1} fontSize="xs" color={textMuted}>
                                  Total of all options. Change it in Variants &amp; Tags.
                                </Text>
                              ) : null}
                              <FormErrorMessage>{getErrorText(form.errors.stock)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Field name="lowStockThreshold">
                          {({ field, form }: any) => (
                            <FormControl
                              isRequired
                              isInvalid={Boolean(form.errors.lowStockThreshold && form.touched.lowStockThreshold)}
                            >
                              <FormLabel>Low stock threshold</FormLabel>
                              <Input
                                {...field}
                                type="number"
                                min={1}
                                placeholder={String(DEFAULT_LOW_STOCK_THRESHOLD)}
                                {...sharedInputStyles}
                              />
                              <FormErrorMessage>{getErrorText(form.errors.lowStockThreshold)}</FormErrorMessage>
                            </FormControl>
                          )}
                        </Field>

                        <Box borderRadius="24px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                          <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                            Inventory note
                          </Text>
                          <Text mt={2} fontSize="sm" color={textMuted}>
                            Use whole numbers for stock. The alert triggers when stock is at or below the threshold.
                          </Text>
                        </Box>
                      </SimpleGrid>

                      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                        <Field name="deliveryBy">
                          {({ field, form }: any) => (
                            <>
                              <FormControl>
                                <FormLabel>Delivery handled by</FormLabel>
                                <Select {...field} {...sharedInputStyles}>
                                  <option value="platform">Business Sahayata (Platform Courier)</option>
                                  <option value="seller">Seller Self-Delivery</option>
                                </Select>
                              </FormControl>

                              {form?.values?.deliveryBy === "seller" && (
                                <>
                                  <Field name="selfDeliveryFee">
                                    {({ field: feeField }: any) => (
                                      <FormControl>
                                        <FormLabel>Self-delivery fee (₹)</FormLabel>
                                        <Input {...feeField} type="number" min={0} placeholder="0" {...sharedInputStyles} />
                                      </FormControl>
                                    )}
                                  </Field>
                                  <Field name="selfFreeDeliveryAbove">
                                    {({ field: freeField }: any) => (
                                      <FormControl>
                                        <FormLabel>Free delivery above (₹, 0 = none)</FormLabel>
                                        <Input {...freeField} type="number" min={0} placeholder="500" {...sharedInputStyles} />
                                      </FormControl>
                                    )}
                                  </Field>
                                </>
                              )}
                            </>
                          )}
                        </Field>
                      </SimpleGrid>
                    </VStack>
                  );

                case "description":
                  return (
                    <VStack align="stretch" spacing={5}>
                      <Field name="description">
                        {({ field, form }: any) => (
                          <FormControl isInvalid={Boolean(form.errors.description && form.touched.description)}>
                            <FormLabel>Product description</FormLabel>
                            <Textarea
                              {...field}
                              rows={7}
                              resize="vertical"
                              placeholder="Describe what makes this product useful, premium, or special."
                              {...sharedInputStyles}
                            />
                            <FormErrorMessage>{getErrorText(form.errors.description)}</FormErrorMessage>
                          </FormControl>
                        )}
                      </Field>

                      <Divider borderColor={border} />
                      {renderMetaEditor("productDetails", "Specifications", "Add product specs like material, dimensions, or color.")}
                      <Divider borderColor={border} />
                      {renderMetaEditor("information", "Additional information", "Add extra notes like care instructions or package contents.")}
                    </VStack>
                  );

                case "promotions":
                  return (
                    <VStack align="stretch" spacing={5}>
                      <Box borderRadius="24px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                        <HStack justify="space-between" align="center" spacing={4}>
                          <HStack align="start" spacing={3}>
                            <Center boxSize="42px" borderRadius="16px" bg={warningSoft} color="#C2410C">
                              <FaStar />
                            </Center>
                            <Box>
                              <Text fontSize="sm" fontWeight="700" color={text}>
                                Mark as featured
                              </Text>
                              <Text mt={1} fontSize="sm" color={textMuted}>
                                Featured products surface more prominently in your catalog.
                              </Text>
                            </Box>
                          </HStack>
                          <Switch
                            isChecked={Boolean(formik.values.isFeatured)}
                            onChange={(event) => formik.setFieldValue("isFeatured", event.target.checked)}
                          />
                        </HStack>
                      </Box>

                      <Box>
                        <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                          Active offers
                        </Text>
                        <Text mt={1} fontSize="sm" color={textMuted}>
                          Attach discount campaigns, buy X get Y offers, or freebies to this product.
                        </Text>
                      </Box>

                      {offersList.length === 0 ? (
                        <Box borderRadius="24px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={5}>
                          <Text fontSize="sm" color={textMuted}>
                            No active offers are available right now.
                          </Text>
                        </Box>
                      ) : (
                        <VStack align="stretch" spacing={3}>
                          {offersList.map((offer: any) => {
                            const selected = selectedOffers.find((item: any) => item.offerId === offer.offerId);

                            return (
                              <Box
                                key={offer.offerId}
                                borderRadius="24px"
                                borderWidth="1px"
                                borderColor={selected ? accent : border}
                                bg={selected ? accentSoft : surfaceMuted}
                                px={4}
                                py={4}
                              >
                                <HStack justify="space-between" align="start" spacing={3}>
                                  <Box flex="1">
                                    <Checkbox isChecked={Boolean(selected)} onChange={() => toggleOffer(offer)}>
                                      <Text fontWeight="700" color={text}>
                                        {offer.name}
                                      </Text>
                                    </Checkbox>
                                    <Text mt={2} fontSize="sm" color={textMuted}>
                                      {(offer.description || "").trim() || `Offer type: ${offer.type}`}
                                    </Text>
                                  </Box>

                                  {selected ? (
                                    <VStack align="end" spacing={1}>
                                      <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                                        Enabled
                                      </Text>
                                      <Switch
                                        isChecked={selected.isEnabled !== false}
                                        onChange={(event) =>
                                          updateOfferEnabled(offer.offerId, event.target.checked)
                                        }
                                      />
                                    </VStack>
                                  ) : null}
                                </HStack>

                                {selected && offer.type === "discount" ? (
                                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3} mt={4}>
                                    <FormControl>
                                      <FormLabel>Discount %</FormLabel>
                                      <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={selected.config?.discountPercentage ?? ""}
                                        placeholder="e.g. 20"
                                        {...sharedInputStyles}
                                        onChange={(event) =>
                                          updateOfferConfig(offer.offerId, "discountPercentage", event.target.value)
                                        }
                                      />
                                    </FormControl>
                                    <FormControl>
                                      <FormLabel>Max discount (Rs)</FormLabel>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={selected.config?.maxDiscountAmount ?? ""}
                                        placeholder="e.g. 500"
                                        {...sharedInputStyles}
                                        onChange={(event) =>
                                          updateOfferConfig(offer.offerId, "maxDiscountAmount", event.target.value)
                                        }
                                      />
                                    </FormControl>
                                    <FormControl>
                                      <FormLabel>Min cart value (Rs)</FormLabel>
                                      <Input
                                        type="number"
                                        min={0}
                                        value={selected.config?.minCartValue ?? ""}
                                        placeholder="e.g. 999"
                                        {...sharedInputStyles}
                                        onChange={(event) =>
                                          updateOfferConfig(offer.offerId, "minCartValue", event.target.value)
                                        }
                                      />
                                    </FormControl>
                                  </SimpleGrid>
                                ) : null}

                                {selected && offer.type === "buyXgetY" ? (
                                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} mt={4}>
                                    <FormControl>
                                      <FormLabel>Buy quantity (X)</FormLabel>
                                      <Input
                                        type="number"
                                        min={1}
                                        value={selected.config?.buyQuantity ?? ""}
                                        placeholder="e.g. 2"
                                        {...sharedInputStyles}
                                        onChange={(event) =>
                                          updateOfferConfig(offer.offerId, "buyQuantity", event.target.value)
                                        }
                                      />
                                    </FormControl>
                                    <FormControl>
                                      <FormLabel>Get quantity (Y)</FormLabel>
                                      <Input
                                        type="number"
                                        min={1}
                                        value={selected.config?.getQuantity ?? ""}
                                        placeholder="e.g. 1"
                                        {...sharedInputStyles}
                                        onChange={(event) =>
                                          updateOfferConfig(offer.offerId, "getQuantity", event.target.value)
                                        }
                                      />
                                    </FormControl>
                                  </SimpleGrid>
                                ) : null}

                                {selected && offer.type === "freebie" ? (
                                  <Box mt={4}>
                                    <FormLabel>Select freebie product</FormLabel>
                                    {selected.config?.freebieProductId ? (
                                      <HStack
                                        justify="space-between"
                                        align="center"
                                        spacing={3}
                                        borderRadius="20px"
                                        borderWidth="1px"
                                        borderColor={success}
                                        bg={successSoft}
                                        px={3}
                                        py={3}
                                      >
                                        <HStack spacing={3} minW={0}>
                                          <Image
                                            src={
                                              products.find((product) => product._id === selected.config?.freebieProductId)
                                                ?.images?.[0]?.preview ||
                                              products.find((product) => product._id === selected.config?.freebieProductId)
                                                ?.images?.[0] ||
                                              "https://via.placeholder.com/80x80?text=Freebie"
                                            }
                                            alt="Freebie product"
                                            boxSize="48px"
                                            borderRadius="16px"
                                            objectFit="cover"
                                          />
                                          <Box minW={0}>
                                            <Text fontSize="sm" fontWeight="700" color={text} noOfLines={1}>
                                              {products.find((product) => product._id === selected.config?.freebieProductId)?.name ||
                                                "Selected freebie"}
                                            </Text>
                                            <Text fontSize="xs" color={textMuted}>
                                              Rs{" "}
                                              {Number(
                                                products.find((product) => product._id === selected.config?.freebieProductId)?.price || 0
                                              ).toLocaleString("en-IN")}
                                            </Text>
                                          </Box>
                                        </HStack>

                                        <Button
                                          type="button"
                                          size="sm"
                                          borderRadius="full"
                                          variant="outline"
                                          borderColor={borderStrong}
                                          color={accentStrong}
                                          _hover={{ bg: surface }}
                                          onClick={() => openFreebieModal(offer.offerId)}
                                        >
                                          Change
                                        </Button>
                                      </HStack>
                                    ) : (
                                      <Button
                                        type="button"
                                        leftIcon={<FaGift />}
                                        w="full"
                                        h="46px"
                                        borderRadius="full"
                                        variant="outline"
                                        borderColor={borderStrong}
                                        color={accentStrong}
                                        _hover={{ bg: surface }}
                                        onClick={() => openFreebieModal(offer.offerId)}
                                      >
                                        Select freebie product
                                      </Button>
                                    )}

                                    <FreebieProductModal
                                      isOpen={
                                        isFreebieModalOpen &&
                                        freebieModalTargetOfferRef.current === offer.offerId
                                      }
                                      onClose={() => setIsFreebieModalOpen(false)}
                                      products={products.filter((product) => product._id !== formik.values._id)}
                                      selectedProductId={selected.config?.freebieProductId}
                                      onSelect={(product) => {
                                        updateOfferConfig(offer.offerId, "freebieProductId", product._id);
                                        updateOfferConfig(offer.offerId, "freebieProductName", product.name);
                                      }}
                                    />
                                  </Box>
                                ) : null}
                              </Box>
                            );
                          })}
                        </VStack>
                      )}
                    </VStack>
                  );

                case "config":
                  return (
                    <VStack align="stretch" spacing={5}>
                      <Box>
                        <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                          Tags
                        </Text>
                        <Box
                          mt={2.5}
                          borderRadius="24px"
                          borderWidth="1px"
                          borderColor={border}
                          bg={surfaceMuted}
                          px={3}
                          py={3}
                        >
                          <HStack spacing={2} flexWrap="wrap" align="center">
                            {(formik.values.tags || []).map((tag: string) => (
                              <HStack
                                key={tag}
                                spacing={1.5}
                                px={3}
                                py={1.5}
                                borderRadius="full"
                                bg={accentSoft}
                                color={accentStrong}
                              >
                                <Icon as={FaTag} boxSize={3} />
                                <Text fontSize="xs" fontWeight="700">
                                  {tag}
                                </Text>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  minW="auto"
                                  h="18px"
                                  px={0}
                                  color={accentStrong}
                                  _hover={{ bg: "transparent" }}
                                  onClick={() => removeTag(tag)}
                                >
                                  <CloseIcon boxSize={2.5} />
                                </Button>
                              </HStack>
                            ))}

                            <HStack flex="1" minW={{ base: "100%", md: "220px" }} spacing={2}>
                              <Input
                                value={tagInput}
                                placeholder="Add tag and press Enter"
                                border="none"
                                bg="transparent"
                                color={text}
                                _focusVisible={{ boxShadow: "none" }}
                                _placeholder={{ color: textSoft }}
                                onChange={(event) => setTagInput(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    addTag();
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                h="34px"
                                borderRadius="full"
                                px={4}
                                bg={accent}
                                color="white"
                                _hover={{ bg: accentStrong }}
                                onClick={addTag}
                              >
                                Add
                              </Button>
                            </HStack>
                          </HStack>
                        </Box>
                      </Box>

                      <Divider borderColor={border} />

                      <FieldArray name="variants">
                        {({ push, remove }) => (
                          <VStack align="stretch" spacing={3}>
                            <HStack justify="space-between" align="center">
                              <Box>
                                <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="0.12em" color={textSoft}>
                                  Variants
                                </Text>
                                <Text mt={1} fontSize="sm" color={textMuted}>
                                  Define configurable options like size, color, or storage.
                                </Text>
                              </Box>
                              <Button
                                type="button"
                                leftIcon={<FaPlus />}
                                size="sm"
                                borderRadius="full"
                                variant="ghost"
                                color={accentStrong}
                                _hover={{ bg: accentSoft }}
                                onClick={() => push({ name: "", options: [] })}
                              >
                                Add variant
                              </Button>
                            </HStack>

                            {formik.values.variants?.length > 0 ? (
                              <VStack align="stretch" spacing={3}>
                                {formik.values.variants.map((variant: any, index: number) => (
                                  <Box
                                    key={`variant-${index}`}
                                    borderRadius="24px"
                                    borderWidth="1px"
                                    borderColor={border}
                                    bg={surfaceMuted}
                                    px={4}
                                    py={4}
                                  >
                                    <HStack justify="space-between" align="center" mb={3}>
                                      <Text fontSize="sm" fontWeight="700" color={text}>
                                        Variant #{index + 1}
                                      </Text>
                                      <IconButton
                                        aria-label="Remove variant"
                                        icon={<FaTrash />}
                                        borderRadius="18px"
                                        bg={dangerSoft}
                                        color={danger}
                                        _hover={{ bg: dangerSoft }}
                                        _active={{ transform: "scale(0.96)" }}
                                        onClick={() => remove(index)}
                                      />
                                    </HStack>

                                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                                      <Field name={`variants.${index}.name`}>
                                        {({ field, form }: any) => (
                                          <FormControl
                                            isRequired
                                            isInvalid={Boolean(
                                              form.errors.variants?.[index]?.name &&
                                                form.touched.variants?.[index]?.name
                                            )}
                                          >
                                            <FormLabel>Variant name</FormLabel>
                                            <Input {...field} placeholder="e.g. Size" {...sharedInputStyles} />
                                            <FormErrorMessage>
                                              {getErrorText(form.errors.variants?.[index]?.name)}
                                            </FormErrorMessage>
                                          </FormControl>
                                        )}
                                      </Field>

                                      <FormControl
                                        isRequired
                                        isInvalid={Boolean(
                                          (formik.errors as any).variants?.[index]?.options &&
                                            (formik.touched as any).variants?.[index]?.options
                                        )}
                                      >
                                        <FormLabel>Options (comma separated)</FormLabel>
                                        <VariantOptionsInput
                                          options={formik.values.variants[index]?.options || []}
                                          onChangeOptions={(nextOptions) =>
                                            formik.setFieldValue(`variants.${index}.options`, nextOptions)
                                          }
                                          onBlur={() => formik.setFieldTouched(`variants.${index}.options`, true)}
                                          inputProps={sharedInputStyles}
                                        />
                                        <FormErrorMessage>
                                          {getErrorText((formik.errors as any).variants?.[index]?.options)}
                                        </FormErrorMessage>
                                      </FormControl>
                                    </SimpleGrid>

                                    {Array.isArray(formik.values.variants[index]?.options) &&
                                    formik.values.variants[index].options.length > 0 ? (
                                      <HStack mt={3} spacing={1.5} flexWrap="wrap">
                                        {formik.values.variants[index].options.filter(Boolean).map((option: string) => (
                                          <Box
                                            key={`${variant.name}-${option}`}
                                            px={2.5}
                                            py={1}
                                            borderRadius="full"
                                            bg={surface}
                                            borderWidth="1px"
                                            borderColor={border}
                                            color={textMuted}
                                            fontSize="11px"
                                            fontWeight="700"
                                          >
                                            {option}
                                          </Box>
                                        ))}
                                      </HStack>
                                    ) : null}
                                  </Box>
                                ))}
                              </VStack>
                            ) : (
                              <Box borderRadius="24px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                                <Text fontSize="sm" color={textMuted}>
                                  No variants added yet.
                                </Text>
                              </Box>
                            )}
                          </VStack>
                        )}
                      </FieldArray>

                      <SkuStockEditor
                        formik={formik}
                        inputProps={sharedInputStyles}
                        getImageUrl={getProductImage}
                        colors={{ border, surface, surfaceMuted, text, textMuted, textSoft, danger, dangerSoft }}
                      />
                    </VStack>
                  );

                case "media":
                  return (
                    <VStack align="stretch" spacing={4}>
                      <Box
                        as="label"
                        cursor="pointer"
                        borderRadius="28px"
                        borderWidth="2px"
                        borderStyle="dashed"
                        borderColor={borderStrong}
                        bg={surfaceMuted}
                        px={6}
                        py={{ base: 8, md: 10 }}
                        textAlign="center"
                        transition="border-color 0.2s ease, background-color 0.2s ease"
                        _hover={{ borderColor: accent, bg: accentSoft }}
                      >
                        <Center mx="auto" boxSize="52px" borderRadius="20px" bg={accentSoft} color={accentStrong}>
                          {isUploadingImages ? <Spinner size="sm" /> : <FaUpload />}
                        </Center>
                        <Text mt={3} fontSize="sm" fontWeight="700" color={text}>
                          {isUploadingImages ? "Uploading images..." : "Tap to upload images"}
                        </Text>
                        <Text mt={1} fontSize="xs" color={textMuted}>
                          PNG, JPG, or WEBP supported
                        </Text>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: "none" }}
                          onChange={(event) =>
                            handleImageUpload(event, formik.setFieldValue, formik.values.images || [])
                          }
                        />
                      </Box>

                      <FormControl isInvalid={Boolean(formik.errors.images && formik.touched.images)}>
                        {(formik.values.images || []).length > 0 ? (
                          <SimpleGrid columns={{ base: 3, md: 4 }} spacing={3}>
                            {(formik.values.images || []).map((image: any, index: number) => (
                              <Box
                                key={`image-${index}`}
                                position="relative"
                                aspectRatio={1}
                                overflow="hidden"
                                borderRadius="22px"
                                borderWidth="1px"
                                borderColor={border}
                                bg={surfaceSoft}
                              >
                                <Image
                                  src={getProductImage(image)}
                                  alt={`Product image ${index + 1}`}
                                  w="100%"
                                  h="100%"
                                  objectFit="cover"
                                />
                                <IconButton
                                  aria-label="Remove image"
                                  icon={<CloseIcon boxSize={2.5} />}
                                  size="sm"
                                  position="absolute"
                                  top={2}
                                  right={2}
                                  borderRadius="full"
                                  bg="rgba(255,255,255,0.92)"
                                  color={danger}
                                  _hover={{ bg: "white" }}
                                  onClick={() => {
                                    formik.setFieldValue(
                                      "images",
                                      (formik.values.images || []).filter(
                                        (_: any, imageIndex: number) => imageIndex !== index
                                      )
                                    );
                                  }}
                                />
                              </Box>
                            ))}
                          </SimpleGrid>
                        ) : (
                          <Box borderRadius="24px" borderWidth="1px" borderColor={border} bg={surfaceMuted} px={4} py={4}>
                            <Text fontSize="sm" color={textMuted}>
                              Upload at least one image to publish the product.
                            </Text>
                          </Box>
                        )}

                        <FormErrorMessage>{getErrorText(formik.errors.images)}</FormErrorMessage>
                      </FormControl>
                    </VStack>
                  );

                default:
                  return null;
              }
            };
            const isLastMobileStep = sectionIndex === FORM_SECTIONS.length - 1;
            const mobileProgress = ((sectionIndex + 1) / FORM_SECTIONS.length) * 100;

            const renderQuickAddContent = () => {
              const currentImages = Array.isArray(formik.values.images) ? formik.values.images : [];
              const firstUploadableImage = currentImages.find((img: any) => Boolean(img?.buffer));
              const quickCategories = rootCategories.slice(0, 6);

              return (
                <VStack align="stretch" spacing={4} py={1}>
                  {/* 1. Photo + AI Auto-Fill */}
                  <Box
                    borderRadius="18px"
                    borderWidth="1px"
                    borderColor={border}
                    bg={surfaceMuted}
                    p={{ base: 3.5, md: 4 }}
                  >
                    <Flex justify="space-between" align="center" gap={2} mb={3} flexWrap="wrap">
                      <Text fontSize="sm" fontWeight="700" color={text}>
                        1. Product Photo
                      </Text>
                      {isAiFilling ? (
                        <HStack
                          spacing={1.5}
                          px={2.5}
                          py={0.5}
                          borderRadius="full"
                          bg={accentSoft}
                          color={accent}
                          fontSize="11px"
                          fontWeight="700"
                        >
                          <Spinner size="xs" />
                          <Text>Reading...</Text>
                        </HStack>
                      ) : !firstUploadableImage ? (
                        <HStack
                          spacing={1}
                          px={2.5}
                          py={0.5}
                          borderRadius="full"
                          bg={accentSoft}
                          color={accent}
                          fontSize="11px"
                          fontWeight="700"
                        >
                          <Icon as={FaMagic} boxSize={2.5} />
                          <Text>Auto-fill</Text>
                        </HStack>
                      ) : null}
                    </Flex>

                    <Input
                      ref={quickFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      display="none"
                      onChange={(event) =>
                        handleImageUpload(
                          event,
                          formik.setFieldValue,
                          currentImages,
                          (firstUploaded) => {
                            runPhotoAiAutofill(
                              firstUploaded,
                              formik.setFieldValue,
                              rootCategories,
                              formik.values
                            );
                          }
                        )
                      }
                    />
                    <Input
                      ref={quickCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      display="none"
                      onChange={(event) =>
                        handleImageUpload(
                          event,
                          formik.setFieldValue,
                          currentImages,
                          (firstUploaded) => {
                            runPhotoAiAutofill(
                              firstUploaded,
                              formik.setFieldValue,
                              rootCategories,
                              formik.values
                            );
                          }
                        )
                      }
                    />

                    {currentImages.length === 0 ? (
                      <Box>
                        {isUploadingImages || isAiFilling ? (
                          <Center py={4} borderRadius="14px" bg={surface} borderWidth="1px" borderColor={border}>
                            <HStack spacing={2.5}>
                              <Spinner size="sm" color={accent} />
                              <Text fontSize="sm" fontWeight="700" color={text}>
                                {isAiFilling ? "Reading photo..." : "Loading photo..."}
                              </Text>
                            </HStack>
                          </Center>
                        ) : (
                          <SimpleGrid columns={2} spacing={2.5}>
                            <Flex
                              as="button"
                              type="button"
                              align="center"
                              justify="center"
                              gap={2.5}
                              h="54px"
                              px={3}
                              borderRadius="14px"
                              bg={surface}
                              border="1px solid"
                              borderColor={borderStrong}
                              boxShadow="xs"
                              transition="all 0.16s ease"
                              _hover={{ borderColor: accent, bg: accentSoft }}
                              _active={{ transform: "scale(0.98)" }}
                              onClick={() =>
                                handleQuickMediaAction(
                                  "camera",
                                  formik.setFieldValue,
                                  currentImages,
                                  (firstUploaded) => {
                                    runPhotoAiAutofill(
                                      firstUploaded,
                                      formik.setFieldValue,
                                      rootCategories,
                                      formik.values
                                    );
                                  }
                                )
                              }
                            >
                              <Center boxSize="30px" borderRadius="10px" bg={accentSoft} color={accent} flexShrink={0}>
                                <Icon as={FaCamera} boxSize={3.5} />
                              </Center>
                              <Text fontSize="sm" fontWeight="700" color={text}>
                                Camera
                              </Text>
                            </Flex>
                            <Flex
                              as="button"
                              type="button"
                              align="center"
                              justify="center"
                              gap={2.5}
                              h="54px"
                              px={3}
                              borderRadius="14px"
                              bg={surface}
                              border="1px solid"
                              borderColor={borderStrong}
                              boxShadow="xs"
                              transition="all 0.16s ease"
                              _hover={{ borderColor: accent, bg: accentSoft }}
                              _active={{ transform: "scale(0.98)" }}
                              onClick={() =>
                                handleQuickMediaAction(
                                  "gallery",
                                  formik.setFieldValue,
                                  currentImages,
                                  (firstUploaded) => {
                                    runPhotoAiAutofill(
                                      firstUploaded,
                                      formik.setFieldValue,
                                      rootCategories,
                                      formik.values
                                    );
                                  }
                                )
                              }
                            >
                              <Center boxSize="30px" borderRadius="10px" bg={surfaceMuted} color={textMuted} flexShrink={0}>
                                <Icon as={FaImage} boxSize={3.5} />
                              </Center>
                              <Text fontSize="sm" fontWeight="700" color={text}>
                                Gallery
                              </Text>
                            </Flex>
                          </SimpleGrid>
                        )}
                      </Box>
                    ) : (
                      <HStack spacing={2.5} overflowX="auto" pb={1}>
                        {currentImages.map((img: any, idx: number) => {
                          const src = img?.preview || img?.url || img?.buffer || "";
                          return (
                            <Box
                              key={`quick-img-${idx}`}
                              position="relative"
                              boxSize="72px"
                              borderRadius="12px"
                              overflow="hidden"
                              border="1px solid"
                              borderColor={borderStrong}
                              flexShrink={0}
                            >
                              <Image src={src} alt={`Product ${idx + 1}`} w="full" h="full" objectFit="cover" />
                              <IconButton
                                aria-label="Remove photo"
                                icon={<CloseIcon boxSize={2} />}
                                size="xs"
                                position="absolute"
                                top="4px"
                                right="4px"
                                minW="20px"
                                h="20px"
                                borderRadius="full"
                                bg="blackAlpha.700"
                                color="white"
                                _hover={{ bg: "red.500" }}
                                onClick={() => {
                                  const next = currentImages.filter((_: any, i: number) => i !== idx);
                                  formik.setFieldValue("images", next);
                                }}
                              />
                            </Box>
                          );
                        })}
                        <Center
                          as="button"
                          type="button"
                          boxSize="72px"
                          borderRadius="12px"
                          borderWidth="1.5px"
                          borderStyle="dashed"
                          borderColor={borderStrong}
                          bg={surface}
                          flexShrink={0}
                          _hover={{ borderColor: accent }}
                          onClick={() => quickFileInputRef.current?.click()}
                        >
                          <Icon as={FaPlus} color={accent} boxSize={4} />
                        </Center>
                      </HStack>
                    )}
                  </Box>

                  {/* 2. Product Name */}
                  <Field name="name">
                    {({ field, form }: any) => (
                      <FormControl isRequired isInvalid={Boolean(form.errors.name && form.touched.name)}>
                        <FormLabel fontSize="sm" fontWeight="700">
                          2. Product Name
                        </FormLabel>
                        <Input
                          {...field}
                          placeholder="e.g. Tata Salt 1kg, Parle-G, Cotton T-Shirt"
                          h="44px"
                          {...sharedInputStyles}
                        />
                        <FormErrorMessage>{getErrorText(form.errors.name)}</FormErrorMessage>
                      </FormControl>
                    )}
                  </Field>

                  {/* 3. Price & Stock */}
                  <SimpleGrid columns={2} spacing={3}>
                    <Field name="price">
                      {({ field, form }: any) => (
                        <FormControl isRequired isInvalid={Boolean(form.errors.price && form.touched.price)}>
                          <FormLabel fontSize="sm" fontWeight="700">
                            3. Price (₹)
                          </FormLabel>
                          <Input
                            {...field}
                            type="number"
                            min={0}
                            step="any"
                            placeholder="e.g. 120"
                            h="44px"
                            {...sharedInputStyles}
                          />
                          <FormErrorMessage>{getErrorText(form.errors.price)}</FormErrorMessage>
                        </FormControl>
                      )}
                    </Field>

                    <Field name="stock">
                      {({ field, form }: any) => (
                        <FormControl isRequired isInvalid={Boolean(form.errors.stock && form.touched.stock)}>
                          <FormLabel fontSize="sm" fontWeight="700">
                            Stock Qty
                          </FormLabel>
                          <Input
                            {...field}
                            type="number"
                            min={0}
                            placeholder="e.g. 25"
                            isReadOnly={form.values.hasSkuStock}
                            h="44px"
                            {...sharedInputStyles}
                          />
                          <FormErrorMessage>{getErrorText(form.errors.stock)}</FormErrorMessage>
                        </FormControl>
                      )}
                    </Field>
                  </SimpleGrid>

                  {/* 4. Category */}
                  <Field name="category">
                    {({ field, form }: any) => (
                      <FormControl isRequired isInvalid={Boolean(form.errors.category && form.touched.category)}>
                        <FormLabel fontSize="sm" fontWeight="700">
                          4. Category
                        </FormLabel>
                        <Select
                          {...field}
                          placeholder="Select category"
                          h="44px"
                          {...sharedInputStyles}
                          sx={selectMenuSx}
                          onChange={(event) => {
                            form.setFieldValue("category", event.target.value);
                            form.setFieldValue("subCategories", []);
                          }}
                        >
                          {rootCategories.map((category: any) => (
                            <option key={category._id} value={category._id}>
                              {category.name}
                            </option>
                          ))}
                        </Select>
                        {quickCategories.length > 0 ? (
                          <Flex gap={1.5} flexWrap="wrap" mt={2}>
                            {quickCategories.map((cat: any) => {
                              const isSelected = String(form.values.category) === String(cat._id);
                              return (
                                <Button
                                  key={cat._id}
                                  type="button"
                                  size="xs"
                                  borderRadius="full"
                                  variant={isSelected ? "solid" : "outline"}
                                  colorScheme={isSelected ? "brand" : "gray"}
                                  borderColor={borderStrong}
                                  onClick={() => {
                                    form.setFieldValue("category", cat._id);
                                    form.setFieldValue("subCategories", []);
                                  }}
                                >
                                  {cat.name}
                                </Button>
                              );
                            })}
                          </Flex>
                        ) : null}
                        <FormErrorMessage>{getErrorText(form.errors.category)}</FormErrorMessage>
                      </FormControl>
                    )}
                  </Field>

                  {/* 5. Description & Tags (Optional) */}
                  <VStack align="stretch" spacing={3}>
                    <Field name="description">
                      {({ field, form }: any) => (
                        <FormControl isInvalid={Boolean(form.errors.description && form.touched.description)}>
                          <FormLabel fontSize="sm" fontWeight="700">
                            5. Description{" "}
                            <Text as="span" fontSize="xs" fontWeight="500" color={textMuted}>
                              (Optional)
                            </Text>
                          </FormLabel>
                          <Textarea
                            {...field}
                            rows={4}
                            minH="96px"
                            placeholder="Product description (auto-fills from photo)"
                            py={2.5}
                            {...sharedInputStyles}
                          />
                          <FormErrorMessage>{getErrorText(form.errors.description)}</FormErrorMessage>
                        </FormControl>
                      )}
                    </Field>

                    <Box>
                      <FormLabel fontSize="sm" fontWeight="700" mb={1.5}>
                        Tags{" "}
                        <Text as="span" fontSize="xs" fontWeight="500" color={textMuted}>
                          (Optional)
                        </Text>
                      </FormLabel>
                      <HStack spacing={2}>
                        <Input
                          value={tagInput}
                          onChange={(event) => setTagInput(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === ",") {
                              event.preventDefault();
                              addTag();
                            }
                          }}
                          placeholder="Add tag (e.g. kids, toys, gift)"
                          h="40px"
                          {...sharedInputStyles}
                        />
                        <Button
                          type="button"
                          h="40px"
                          px={4}
                          borderRadius="14px"
                          variant="outline"
                          borderColor={borderStrong}
                          color={text}
                          fontSize="xs"
                          fontWeight="700"
                          onClick={addTag}
                        >
                          Add
                        </Button>
                      </HStack>
                      {Array.isArray(formik.values.tags) && formik.values.tags.length > 0 ? (
                        <Flex gap={1.5} flexWrap="wrap" mt={2}>
                          {formik.values.tags.map((tag: string) => (
                            <HStack
                              key={`quick-tag-${tag}`}
                              spacing={1.5}
                              px={2.5}
                              py={1}
                              borderRadius="full"
                              bg={accentSoft}
                              color={accent}
                              fontSize="xs"
                              fontWeight="600"
                            >
                              <Text>{tag}</Text>
                              <Box
                                as="button"
                                type="button"
                                onClick={() => removeTag(tag)}
                                aria-label={`Remove tag ${tag}`}
                                display="inline-flex"
                                alignItems="center"
                              >
                                <CloseIcon boxSize={2} />
                              </Box>
                            </HStack>
                          ))}
                        </Flex>
                      ) : null}
                    </Box>
                  </VStack>

                  {/* Optional Switch to Full Details */}
                  <Flex
                    justify="space-between"
                    align="center"
                    px={3.5}
                    py={2.5}
                    borderRadius="14px"
                    bg={surfaceMuted}
                    border="1px solid"
                    borderColor={border}
                  >
                    <Text fontSize="xs" color={textMuted}>
                      Discount, Variants ya Offers add karna hai?
                    </Text>
                    <Button
                      type="button"
                      size="xs"
                      variant="link"
                      color={accent}
                      fontWeight="700"
                      onClick={() => setIsQuickMode(false)}
                    >
                      More Options →
                    </Button>
                  </Flex>
                </VStack>
              );
            };

            return (
              <CustomDrawer
                isOpen={isVisible}
                onClose={onClose}
                size="2xl"
                width="760px"
                icon={FaBoxOpen}
                title={isEdit ? "Edit Product" : isQuickMode ? "Quick Add Product" : "Add Product"}
                subtitle={
                  isQuickMode
                    ? "Photo daalo, Price & Stock likho — 10 second mein live"
                    : isDesktop
                      ? (isEdit ? "Update inventory details, pricing, and media" : "Enter product details, pricing, and inventory")
                      : `${activeSectionConfig.title} • Step ${sectionIndex + 1} of ${FORM_SECTIONS.length}`
                }
                contentWrapper={Form}
                contentProps={{ sx: merchantFormSx }}
                bodyProps={{ px: { base: 4, md: 5 }, py: { base: 2, md: 4 } }}
                subHeader={
                  <Box px={{ base: 4, md: 5 }} py={2.5} bg={surface} borderBottomWidth="1px" borderColor={border}>
                    <Flex
                      p="4px"
                      borderRadius="12px"
                      bg={surfaceMuted}
                      border="1px solid"
                      borderColor={border}
                      gap={1.5}
                      align="center"
                    >
                      <Button
                        type="button"
                        flex={1}
                        size="xs"
                        h="32px"
                        px={3}
                        borderRadius="9px"
                        leftIcon={<Icon as={FaBolt} />}
                        variant={isQuickMode ? "solid" : "ghost"}
                        colorScheme={isQuickMode ? "brand" : "gray"}
                        onClick={() => setIsQuickMode(true)}
                      >
                        Quick Add (10 sec)
                      </Button>
                      <Button
                        type="button"
                        flex={1}
                        size="xs"
                        h="32px"
                        px={3}
                        borderRadius="9px"
                        leftIcon={<Icon as={FaCogs} />}
                        variant={!isQuickMode ? "solid" : "ghost"}
                        colorScheme={!isQuickMode ? "brand" : "gray"}
                        onClick={() => setIsQuickMode(false)}
                      >
                        Full Details
                      </Button>
                    </Flex>

                    {!isDesktop && !isQuickMode ? (
                      <Box mt={2.5}>
                        <Flex justify="space-between" align="center" gap={3}>
                          <Text
                            fontSize="xs"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.12em"
                            color={textSoft}
                          >
                            Step {sectionIndex + 1} of {FORM_SECTIONS.length}
                          </Text>

                          <Text fontSize="xs" color={textMuted} noOfLines={1}>
                            {activeSectionConfig.subtitle}
                          </Text>
                        </Flex>

                        <Box mt={2} h="5px" borderRadius="full" bg={surfaceMuted} overflow="hidden">
                          <Box
                            h="100%"
                            w={`${mobileProgress}%`}
                            borderRadius="full"
                            bg={accent}
                            transition="width 0.28s ease"
                          />
                        </Box>
                      </Box>
                    ) : null}
                  </Box>
                }
                footer={
                  isDesktop || isQuickMode ? (
                    <Flex
                      justify="space-between"
                      align="center"
                      gap={3}
                      w="full"
                    >
                      <Text display={{ base: "none", md: "block" }} fontSize="sm" color={textMuted}>
                        {isQuickMode
                          ? "Photo, Name, Price, Stock aur Category check karke Save dabayein."
                          : "Review every section in the drawer, then save when you are ready."}
                      </Text>

                      <HStack spacing={3} w={{ base: "full", md: "auto" }}>
                        <Button
                          type="button"
                          flex={{ base: 1, md: "initial" }}
                          h="40px"
                          px={5}
                          borderRadius="10px"
                          variant="outline"
                          borderColor={cancelBorderColor}
                          color={cancelTextColor}
                          bg="transparent"
                          fontWeight="600"
                          fontSize="sm"
                          _hover={{
                            bg: cancelHoverBg,
                            borderColor: cancelHoverBorder,
                            color: cancelHoverColor,
                          }}
                          _active={{
                            bg: cancelActiveBg,
                            transform: "scale(0.98)",
                          }}
                          transition="all 0.15s ease"
                          onClick={onClose}
                        >
                          Cancel
                        </Button>

                        <Button
                          type="button"
                          h="40px"
                          px={6}
                          borderRadius="10px"
                          bg="var(--color-primary, #065F68)"
                          color="white"
                          fontWeight="700"
                          fontSize="sm"
                          boxShadow="0 2px 6px rgba(6, 95, 104, 0.2)"
                          isLoading={formik.isSubmitting}
                          leftIcon={
                            <Icon as={isEdit ? FaSave : FaPlus} />
                          }
                          _hover={{
                            bg: "var(--color-primary-hover, #044249)",
                            transform: "translateY(-1px)",
                            boxShadow: "0 4px 12px rgba(6, 95, 104, 0.3)",
                          }}
                          _active={{
                            bg: "var(--color-primary-dark, #032b30)",
                            transform: "scale(0.98)",
                          }}
                          transition="all 0.15s ease"
                          onClick={handleSubmitClick}
                        >
                          {isEdit
                            ? "Save changes"
                            : "Save product"}
                        </Button>
                      </HStack>
                    </Flex>
                  ) : (
                    <VStack align="stretch" spacing={2.5} w="full">
                      <HStack spacing={3} w="full">
                        <Button
                          type="button"
                          flex={1}
                          h="40px"
                          borderRadius="10px"
                          variant="outline"
                          borderColor={sectionIndex === 0 ? cancelBorderColor : border}
                          color={sectionIndex === 0 ? cancelTextColor : text}
                          bg="transparent"
                          fontWeight="600"
                          fontSize="sm"
                          _hover={{
                            bg: sectionIndex === 0 ? cancelHoverBg : surfaceMuted,
                            borderColor: sectionIndex === 0 ? cancelHoverBorder : border,
                            color: sectionIndex === 0 ? cancelHoverColor : text,
                          }}
                          _active={{
                            bg: sectionIndex === 0 ? cancelActiveBg : surfaceMuted,
                            transform: "scale(0.98)",
                          }}
                          transition="all 0.15s ease"
                          onClick={
                            sectionIndex === 0
                              ? onClose
                              : goToPreviousSection
                          }
                        >
                          {sectionIndex === 0
                            ? "Cancel"
                            : "Previous"}
                        </Button>

                        <Button
                          type="button"
                          flex={1}
                          h="40px"
                          px={4}
                          borderRadius="10px"
                          bg="var(--color-primary, #065F68)"
                          color="white"
                          fontSize="sm"
                          fontWeight="700"
                          boxShadow="0 2px 6px rgba(6, 95, 104, 0.2)"
                          isLoading={
                            isLastMobileStep
                              ? formik.isSubmitting
                              : false
                          }
                          rightIcon={
                            !isLastMobileStep ? (
                              <FaChevronRight />
                            ) : undefined
                          }
                          _hover={{
                            bg: "var(--color-primary-hover, #044249)",
                            transform: "translateY(-1px)",
                            boxShadow: "0 4px 12px rgba(6, 95, 104, 0.3)",
                          }}
                          _active={{
                            bg: "var(--color-primary-dark, #032b30)",
                            transform: "scale(0.98)",
                          }}
                          transition="all 0.15s ease"
                          onClick={
                            isLastMobileStep
                              ? handleSubmitClick
                              : goToNextSection
                          }
                        >
                          {isLastMobileStep
                            ? isEdit
                              ? "Save changes"
                              : "Save product"
                            : "Next"}
                        </Button>
                      </HStack>
                    </VStack>
                  )
                }
              >
          {isQuickMode ? (
            renderQuickAddContent()
          ) : isDesktop ? (
            <VStack align="stretch" spacing={6}>
              {FORM_SECTIONS.map((section, idx) => {
                const tone = sectionTone(section.tint);

                return (
                  <Box
                    key={section.id}
                    pt={idx === 0 ? 1 : 5}
                    borderTopWidth={idx === 0 ? "0px" : "1px"}
                    borderTopColor={border}
                  >
                    <HStack align="center" spacing={3} mb={4}>
                      <Center
                        boxSize="32px"
                        borderRadius="10px"
                        bg={tone.bg}
                        color={tone.color}
                        flexShrink={0}
                      >
                        <Icon
                          as={section.icon}
                          boxSize={4}
                        />
                      </Center>

                      <Box minW={0} flex={1}>
                        <Text
                          fontSize="md"
                          fontWeight="700"
                          color={text}
                          lineHeight="1.2"
                        >
                          {section.title}
                        </Text>

                        <Text
                          mt={0.5}
                          fontSize="xs"
                          color={textMuted}
                          lineHeight="1.3"
                        >
                          {section.subtitle}
                        </Text>
                      </Box>
                    </HStack>

                    {renderSectionContent(section.id)}
                  </Box>
                );
              })}
            </VStack>
          ) : (
            <SlideFade
              in
              key={activeSection}
              offsetY="14px"
            >
              <Box py={2}>
                <HStack align="center" spacing={3} mb={4}>
                  <Center
                    boxSize="32px"
                    borderRadius="10px"
                    bg={activeTone.bg}
                    color={activeTone.color}
                    flexShrink={0}
                  >
                    <Icon
                      as={activeSectionConfig.icon}
                      boxSize={4}
                    />
                  </Center>

                  <Box minW={0} flex={1}>
                    <Text
                      fontSize="md"
                      fontWeight="700"
                      color={text}
                      lineHeight="1.2"
                    >
                      {activeSectionConfig.title}
                    </Text>

                    <Text
                      mt={0.5}
                      fontSize="xs"
                      color={textMuted}
                      lineHeight="1.3"
                    >
                      {activeSectionConfig.subtitle}
                    </Text>
                  </Box>
                </HStack>

                {renderSectionContent(activeSection)}
              </Box>
            </SlideFade>
          )}
        </CustomDrawer>
      );
          }}
      </Formik>
    </Portal>
  );
};
export default ProductForm;

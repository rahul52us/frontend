"use client";

import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  IconButton,
  Image,
  Input,
  Select,
  SimpleGrid,
  Switch,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useEffect } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";
import { getVariantLabel } from "../../../utils/cartLine";
import { getSkuKey } from "../../../utils/productSkus";
import { getActiveSkus, getCombinations, getSkuTotal, MAX_SKUS } from "../utils/skuForm";

interface SkuStockEditorProps {
  formik: any;
  inputProps: any;
  getImageUrl: (image: any) => string;
  colors: { border: string; surface: string; surfaceMuted: string; text: string; textMuted: string; textSoft: string; danger: string; dangerSoft: string };
}

/** Separate stock, price and photo for every size/colour. */
const SkuStockEditor = ({ formik, inputProps, getImageUrl, colors }: SkuStockEditorProps) => {
  const { values, setFieldValue } = formik;
  const isOn = Boolean(values.hasSkuStock);
  const combinations = getCombinations(values.variants);
  const rows = getActiveSkus(values);
  const images: any[] = Array.isArray(values.images) ? values.images : [];
  const tooMany = combinations.length > MAX_SKUS;
  const rowKeys = new Set(rows.map((row) => getSkuKey(row.options)));
  const notAdded = tooMany ? [] : combinations.filter((options) => !rowKeys.has(getSkuKey(options)));
  const total = getSkuTotal(rows);

  // The product's own stock is always the total of its sizes/colours
  useEffect(() => {
    if (isOn && Number(values.stock) !== total) setFieldValue("stock", total);
  }, [isOn, setFieldValue, total, values.stock]);

  const add = (list: Record<string, string>[]) =>
    setFieldValue("skus", [
      ...(values.skus || []).filter((sku: any) => !list.some((options) => getSkuKey(options) === getSkuKey(sku.options))),
      ...list.map((options) => ({ options, stock: 0, price: "", discountPrice: "", image: "" })),
    ]);

  const update = (options: any, change: Record<string, any>) =>
    setFieldValue(
      "skus",
      (values.skus || []).map((sku: any) => (getSkuKey(sku.options) === getSkuKey(options) ? { ...sku, ...change } : sku))
    );

  const remove = (options: any) =>
    setFieldValue("skus", (values.skus || []).filter((sku: any) => getSkuKey(sku.options) !== getSkuKey(options)));

  const toggle = () => {
    if (!isOn && rows.length === 0 && !tooMany) add(combinations);
    setFieldValue("hasSkuStock", !isOn);
  };

  if (combinations.length === 0) return null;

  return (
    <Box borderRadius="24px" borderWidth="1px" borderColor={colors.border} bg={colors.surfaceMuted} px={4} py={4}>
      <FormControl display="flex" alignItems="center" justifyContent="space-between" gap={3}>
        <Box>
          <FormLabel htmlFor="sku-stock-switch" mb={0} color={colors.text}>
            Separate stock for each option
          </FormLabel>
          <Text fontSize="sm" color={colors.textMuted}>
            Give every size or colour its own stock. Price and photo are optional.
          </Text>
        </Box>
        <Switch id="sku-stock-switch" isChecked={isOn} onChange={toggle} isDisabled={tooMany && !isOn} />
      </FormControl>

      {tooMany && (
        <Text mt={3} fontSize="sm" color={colors.danger}>
          These variants make more than {MAX_SKUS} combinations. Please remove some options.
        </Text>
      )}

      {isOn && !tooMany && (
        <VStack align="stretch" spacing={3} mt={4}>
          {rows.map((sku) => {
            const label = getVariantLabel(sku.options);
            const imageIndex = sku.image ? images.indexOf(sku.image) : -1;
            const field = (name: "stock" | "price" | "discountPrice", title: string, placeholder: string, step: string) => (
              <FormControl>
                <FormLabel fontSize="xs">{title}</FormLabel>
                <Input
                  {...inputProps}
                  type="number"
                  min={0}
                  step={step}
                  aria-label={`${title} of ${label}`}
                  placeholder={placeholder}
                  value={sku[name] ?? ""}
                  onChange={(event) => update(sku.options, { [name]: event.target.value })}
                />
              </FormControl>
            );
            return (
              <Box key={getSkuKey(sku.options)} borderRadius="18px" borderWidth="1px" borderColor={colors.border} bg={colors.surface} px={3} py={3}>
                <HStack justify="space-between" mb={2}>
                  <HStack minW={0}>
                    {imageIndex >= 0 && (
                      <Image src={getImageUrl(images[imageIndex])} alt={label} boxSize="32px" objectFit="cover" borderRadius="8px" />
                    )}
                    <Text fontWeight="700" fontSize="sm" color={colors.text} noOfLines={1}>
                      {label}
                    </Text>
                  </HStack>
                  <IconButton
                    aria-label={`Remove ${label}`}
                    icon={<FaTrash />}
                    size="sm"
                    bg={colors.dangerSoft}
                    color={colors.danger}
                    _hover={{ bg: colors.dangerSoft }}
                    onClick={() => remove(sku.options)}
                  />
                </HStack>
                <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
                  {field("stock", "Stock", "0", "1")}
                  {field("price", "Price (₹)", values.price ? `${values.price}` : "Same", "0.01")}
                  {field("discountPrice", "Sale price (₹)", "Optional", "0.01")}
                  <FormControl>
                    <FormLabel fontSize="xs">Photo</FormLabel>
                    <Select
                      {...inputProps}
                      aria-label={`Photo of ${label}`}
                      value={imageIndex >= 0 ? String(imageIndex) : ""}
                      onChange={(event) =>
                        update(sku.options, { image: event.target.value === "" ? "" : images[Number(event.target.value)] })
                      }
                    >
                      <option value="">Product photo</option>
                      {images.map((_, index) => (
                        <option key={index} value={index}>
                          Photo {index + 1}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                </SimpleGrid>
              </Box>
            );
          })}

          {notAdded.length > 0 && (
            <Box>
              <Flex align="center" justify="space-between" gap={2} mb={2}>
                <Text fontSize="sm" color={colors.textMuted}>
                  Not on sale. Tap to add:
                </Text>
                {notAdded.length > 1 && (
                  <Button size="xs" variant="ghost" onClick={() => add(notAdded)}>
                    Add all
                  </Button>
                )}
              </Flex>
              <Flex gap={2} wrap="wrap">
                {notAdded.map((options) => (
                  <Button key={getSkuKey(options)} size="xs" variant="outline" leftIcon={<FaPlus size={9} />} onClick={() => add([options])}>
                    {getVariantLabel(options)}
                  </Button>
                ))}
              </Flex>
            </Box>
          )}

          <Text fontSize="sm" fontWeight="700" color={colors.text}>
            Total stock: {total}
          </Text>
          <Text fontSize="xs" color={colors.textSoft}>
            Leave the price empty to sell at the product&apos;s price.
          </Text>
        </VStack>
      )}
    </Box>
  );
};

export default SkuStockEditor;

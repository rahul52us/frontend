import { getSkuKey } from "../../../utils/productSkus";

export const MAX_SKUS = 100;

/** Every possible size/colour combination of the variants typed in the form. */
export const getCombinations = (variants: any[]): Record<string, string>[] => {
  const groups = (Array.isArray(variants) ? variants : [])
    .map((variant) => ({
      name: String(variant?.name || "").trim(),
      options: Array.from(
        new Map(
          (Array.isArray(variant?.options) ? variant.options : [])
            .map((option: any) => String(option || "").trim())
            .filter(Boolean)
            .map((option: string) => [option.toLowerCase(), option] as [string, string])
        ).values()
      ) as string[],
    }))
    .filter((group) => group.name && group.options.length > 0);
  if (groups.length === 0) return [];
  // Stops early: nobody can fill in thousands of rows, and the browser should not freeze trying
  return groups.reduce<Record<string, string>[]>(
    (rows, group) =>
      rows.length > MAX_SKUS ? rows : rows.flatMap((row) => group.options.map((option) => ({ ...row, [group.name]: option }))),
    [{}]
  );
};

/** Rows of the form that still match the variants. Rows of a renamed option are ignored, not lost. */
export const getActiveSkus = (values: any): any[] => {
  const byKey = new Map((values?.skus || []).map((sku: any) => [getSkuKey(sku.options), sku]));
  return getCombinations(values?.variants)
    .map((options) => {
      const sku: any = byKey.get(getSkuKey(options));
      return sku ? { ...sku, options } : null;
    })
    .filter(Boolean);
};

export const getSkuTotal = (skus: any[]): number => skus.reduce((sum, sku) => sum + (Number(sku?.stock) || 0), 0);

/**
 * What is sent when saving. `stockBase` is the stock the seller saw when the form opened, so
 * orders that came in meanwhile are not overwritten.
 */
export const buildStockPayload = (values: any, original?: any) => {
  const skus = values?.hasSkuStock ? getActiveSkus(values) : [];
  const images = Array.isArray(values?.images) ? values.images : [];
  const savedStock = new Map((original?.skus || []).map((sku: any) => [getSkuKey(sku.options), Number(sku.stock || 0)]));
  return {
    hasSkuStock: undefined,
    skus: skus.map((sku: any) => ({
      options: sku.options,
      stock: Number(sku.stock || 0),
      price: sku.price === "" || sku.price == null ? null : Number(sku.price),
      discountPrice: sku.discountPrice === "" || sku.discountPrice == null ? null : Number(sku.discountPrice),
      imageIndex: sku.image ? images.indexOf(sku.image) : -1,
      ...(savedStock.has(getSkuKey(sku.options)) ? { stockBase: savedStock.get(getSkuKey(sku.options)) } : {}),
    })),
    stock: skus.length > 0 ? getSkuTotal(skus) : Number(values?.stock || 0),
    ...(original && !(original.skus?.length > 0) ? { stockBase: Number(original.stock || 0) } : {}),
  };
};

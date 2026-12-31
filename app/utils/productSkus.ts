/**
 * Size/colour-wise stock: `product.skus` holds the stock (and optional price/photo) of every
 * combination, and `product.stock` is their total. Products without `skus` have one shared stock.
 */
export interface ProductSku {
  key: string;
  options: Record<string, string>;
  stock: number;
  price?: number | null;
  discountPrice?: number | null;
  image?: string;
}

export interface OptionGroup {
  name: string;
  values: string[];
}

const clean = (value: any) => String(value ?? "").trim();
const lower = (value: any) => clean(value).toLowerCase();

export const getSkuKey = (options: any): string =>
  Object.entries(options || {})
    .filter(([name, value]) => clean(name) && clean(value))
    .map(([name, value]) => `${lower(name)}:${lower(value)}`)
    .sort()
    .join("|");

export const hasSkus = (product: any): boolean => Array.isArray(product?.skus) && product.skus.length > 0;

const pick = (options: any, name: string) =>
  clean(Object.entries(options || {}).find(([key]) => lower(key) === lower(name))?.[1]);

/** The choices a buyer sees, e.g. Size: M, XL. Only values that are really sold are listed. */
export const getOptionGroups = (product: any): OptionGroup[] => {
  const groups: OptionGroup[] = (Array.isArray(product?.variants) ? product.variants : [])
    .map((variant: any) => ({
      name: clean(variant?.name),
      values: Array.from(new Set<string>((variant?.options || []).map(clean).filter(Boolean))),
    }))
    .filter((group: OptionGroup) => group.name && group.values.length > 0);
  if (!hasSkus(product)) return groups;
  return Object.keys(product.skus[0]?.options || {}).map((name) => {
    const sold = new Set(product.skus.map((sku: ProductSku) => lower(pick(sku.options, name))));
    const ordered = groups.find((group) => lower(group.name) === lower(name))?.values || [];
    const values = ordered.filter((value) => sold.has(lower(value)));
    return {
      name,
      values: values.length > 0 ? values : Array.from(new Set<string>(product.skus.map((sku: ProductSku) => pick(sku.options, name)))),
    };
  });
};

export const findSku = (product: any, variant: any): ProductSku | null => {
  if (!hasSkus(product) || !variant || typeof variant !== "object") return null;
  const names = Object.keys(product.skus[0]?.options || {});
  const key = getSkuKey(Object.fromEntries(names.map((name) => [name, pick(variant, name)])));
  return product.skus.find((sku: ProductSku) => sku.key === key) || null;
};

/** True when any combination with this value, together with what is already chosen, has stock. */
export const isOptionAvailable = (product: any, chosen: Record<string, string>, name: string, value: string): boolean => {
  if (!hasSkus(product)) return true;
  return product.skus.some(
    (sku: ProductSku) =>
      Number(sku.stock) > 0 &&
      lower(pick(sku.options, name)) === lower(value) &&
      Object.entries(chosen).every(([other, picked]) => lower(other) === lower(name) || !picked || lower(pick(sku.options, other)) === lower(picked))
  );
};

/** The product with the price, stock and photo of the chosen size/colour. */
export const withVariant = (product: any, variant: any): any => {
  if (!product || !variant || typeof variant !== "object" || Object.keys(variant).length === 0) return product;
  const sku = findSku(product, variant);
  if (!sku) return { ...product, variant };
  const images = Array.isArray(product.images) ? product.images : product.image ? [product.image] : [];
  return {
    ...product,
    variant: sku.options,
    stock: Number(sku.stock) || 0,
    ...(Number(sku.price) > 0 ? { price: sku.price, discountPrice: sku.discountPrice || null } : {}),
    ...(sku.image ? { images: [sku.image, ...images.filter((image: any) => (image?.url || image) !== sku.image)] } : {}),
  };
};

/** A size/colour has to be picked on the product page before this can go in the cart. */
export const needsVariantChoice = (product: any): boolean => hasSkus(product) && !findSku(product, product?.variant);

export const getProductPath = (product: any): string =>
  `/product?productId=${encodeURIComponent(String(product?.productId || product?._id || product?.id || ""))}`;

/** Prices differ between sizes, so a card must say "From". */
export const hasPriceRange = (product: any): boolean =>
  hasSkus(product) &&
  new Set(product.skus.map((sku: ProductSku) => Number(sku.price) > 0 ? Number(sku.discountPrice || sku.price) : Number(product.discountPrice || product.price))).size > 1;

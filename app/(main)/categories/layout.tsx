import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Categories | Business Sahayata",
  description: "Explore all product categories across electronics, groceries, fashion, home essentials, and more on Business Sahayata.",
};

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}

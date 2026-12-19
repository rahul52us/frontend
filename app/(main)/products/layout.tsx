import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products | Business Sahayata",
  description: "Browse local products, deals, and everyday essentials from verified neighborhood sellers on Business Sahayata.",
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Local Shops | Business Sahayata",
  description: "Discover trusted local shops and neighborhood sellers near you on Business Sahayata.",
};

export default function ShopsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

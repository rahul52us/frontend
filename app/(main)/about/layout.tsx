import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us | Business Sahayata",
  description: "Learn about Business Sahayata — connecting local Indian shops and buyers with fast, transparent commerce.",
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import { FaInstagram, FaLinkedinIn, FaFacebook, FaYoutube } from 'react-icons/fa';
import { FaXTwitter } from "react-icons/fa6";

export const footerData = {
  companyInfo: {
    name: "BusinessSahayata",
    tagline: "Empowering Local Businesses",
    supportNumber: "+91 98991 29943",
    socialLinks: [
      {
        name: "LinkedIn",
        url: "https://www.linkedin.com/company/businesssahayata/",
        icon: FaLinkedinIn
      },
      {
        name: "Twitter",
        url: "https://x.com/businesssahayata",
        icon: FaXTwitter
      },
      {
        name: "Instagram",
        url: "https://www.instagram.com/businesssahayata/",
        icon: FaInstagram
      },
      {
        name: "Facebook",
        url: "https://www.facebook.com/businesssahayata",
        icon: FaFacebook
      },
      {
        name: "YouTube",
        url: "https://www.youtube.com/@businesssahayata",
        icon: FaYoutube
      }
    ]
  },
  contactInfo: {
    phone: "+91 98991 29943",
    email: "support@businesssahayata.com",
    address: "3rd Floor, Startup Hub, Sector 62, Noida, UP, IN- 201301"
  },
  sections: [
    {
      title: "Shop & Discover",
      links: [
        { name: "All Categories", href: "/categories" },
        { name: "Browse Products", href: "/products" },
        { name: "Local Shops", href: "/shops" },
        { name: "Today's Deals", href: "/products?sort=deals" },
        { name: "Trending", href: "/products?sort=trending" }
      ]
    },
    {
      title: "Sellers & Support",
      links: [
        { name: "Sell on Business Sahayata", href: "/register?role=seller" },
        { name: "About Us", href: "/about" },
        { name: "My Account", href: "/account" },
        { name: "Contact Us", href: "/about#contact" },
        { name: "Help & FAQ", href: "/about#faq" }
      ]
    }
  ],

  legalLinks: [
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Terms of Service", href: "/terms" },
    { name: "Refund Policy", href: "/terms" }
  ]
};

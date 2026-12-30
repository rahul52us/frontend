"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";

// The blog API does not exist yet, so nobody should land on an empty page
const BlogsPage = () => {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return null;
};

export default BlogsPage;

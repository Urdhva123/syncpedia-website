"use client";

import { useEffect } from "react";
import { trackMetaPixel } from "@/components/MetaPixel";

/** Fires ViewContent once when a course detail page mounts. */
export function CourseViewContent({
  slug,
  title,
  value,
}: {
  slug: string;
  title: string;
  value?: number;
}) {
  useEffect(() => {
    trackMetaPixel("ViewContent", {
      content_ids: [slug],
      content_name: title,
      content_type: "product",
      content_category: "course",
      ...(value != null ? { value, currency: "INR" } : {}),
    });
  }, [slug, title, value]);
  return null;
}

"use client";

import { usePathname } from "next/navigation";

export const useIsActive = (path: string): boolean => {
  const pathname = usePathname();
  return path === pathname;
};

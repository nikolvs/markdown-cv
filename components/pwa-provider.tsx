"use client";

import { SerwistProvider } from "@serwist/next/react";
import type { ReactNode } from "react";
import { getBasePath } from "@/lib/pwa/base-path";

export function PwaProvider({ children }: { children: ReactNode }) {
  const basePath = getBasePath();

  return (
    <SerwistProvider
      swUrl={`${basePath}/sw.js`}
      disable={process.env.NODE_ENV === "development"}
      reloadOnOnline={false}
      options={{ scope: `${basePath}/` }}
    >
      {children}
    </SerwistProvider>
  );
}

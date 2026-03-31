"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function RefreshOnSuccess() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      const timer = setTimeout(() => {
        router.replace("/dashboard");
        router.refresh();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, router]);

  if (searchParams.get("success") !== "true") return null;

  return (
    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
      Paiement confirmé, chargement de votre abonnement…
    </p>
  );
}

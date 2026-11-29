import React from "react";
import { getCars } from "@/lib/storage";
import { GreatDealsClient } from "@/components/GreatDealsClient";

export const dynamic = "force-dynamic";

export default async function GreatDealsPage() {
  const greatDeals = await getCars({
    dealRating: "Great Deal",
    sort: "savings_desc",
  });

  return <GreatDealsClient greatDeals={greatDeals} />;
}

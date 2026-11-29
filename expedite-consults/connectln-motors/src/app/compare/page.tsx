import React from "react";
import { getCars } from "@/lib/storage";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const allCars = await getCars({ sort: "savings_desc" });
  return <CompareClient allCars={allCars} />;
}

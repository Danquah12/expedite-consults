import React from "react";
import { readStore } from "@/lib/storage";
import { HomeMarketplace } from "@/components/HomeMarketplace";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const store = readStore();
  return <HomeMarketplace initialServices={store.services} />;
}

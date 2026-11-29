import React from "react";
import { getCaseStudies } from "@/lib/storage";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialCaseStudies = await getCaseStudies();
  return <HomeClient initialCaseStudies={initialCaseStudies} />;
}

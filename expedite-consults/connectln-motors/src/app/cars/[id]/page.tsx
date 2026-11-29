import React from "react";
import { notFound } from "next/navigation";
import { getCarById, getCars } from "@/lib/storage";
import { CarDetailClient } from "@/components/CarDetailClient";

export const dynamic = "force-dynamic";

export default async function CarDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const car = await getCarById(id);

  if (!car) {
    notFound();
  }

  const allCars = await getCars({ sort: "savings_desc" });
  const similarCars = allCars
    .filter((c) => c.id !== car.id)
    .sort((a, b) => {
      const aMatch = a.bodyStyle === car.bodyStyle ? 1 : 0;
      const bMatch = b.bodyStyle === car.bodyStyle ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 3);

  return <CarDetailClient car={car} similarCars={similarCars} />;
}

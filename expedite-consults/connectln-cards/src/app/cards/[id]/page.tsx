import React from "react";
import { notFound } from "next/navigation";
import { GREETING_CARDS } from "@/lib/seed";
import { CardPersonalizerClient } from "@/components/CardPersonalizerClient";

export default async function CardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const card = GREETING_CARDS.find((c) => c.id === id);

  if (!card) {
    notFound();
  }

  return <CardPersonalizerClient card={card} />;
}

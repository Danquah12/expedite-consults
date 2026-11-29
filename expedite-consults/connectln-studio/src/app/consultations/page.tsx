import React from "react";
import { getConsultations } from "@/lib/storage";
import ConsultationsPortalClient from "@/components/ConsultationsPortalClient";

export const dynamic = "force-dynamic";

export default async function ConsultationsPage() {
  const initialConsultations = await getConsultations();
  return <ConsultationsPortalClient initialConsultations={initialConsultations} />;
}

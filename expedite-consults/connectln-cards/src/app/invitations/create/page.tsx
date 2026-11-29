import React, { Suspense } from "react";
import { CreateInvitationClient } from "@/components/CreateInvitationClient";

export default function CreateInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#5A6475]">
          Loading invitation studio...
        </div>
      }
    >
      <CreateInvitationClient />
    </Suspense>
  );
}

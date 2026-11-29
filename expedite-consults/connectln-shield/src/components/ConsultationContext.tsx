"use client";

import React, { createContext, useContext, useState } from "react";

interface ConsultationModalOptions {
  serviceFocus?: string;
  urgency?: "Standard" | "Urgent Incident";
}

interface ConsultationContextValue {
  isOpen: boolean;
  defaultService: string;
  defaultUrgency: "Standard" | "Urgent Incident";
  openModal: (opts?: ConsultationModalOptions) => void;
  closeModal: () => void;
}

const ConsultationContext = createContext<ConsultationContextValue | undefined>(
  undefined
);

export function ConsultationProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [defaultService, setDefaultService] = useState("Managed Cyber Security");
  const [defaultUrgency, setDefaultUrgency] = useState<"Standard" | "Urgent Incident">(
    "Standard"
  );

  const openModal = (opts?: ConsultationModalOptions) => {
    setDefaultService(opts?.serviceFocus || "Managed Cyber Security");
    setDefaultUrgency(opts?.urgency || "Standard");
    setIsOpen(true);
  };

  const closeModal = () => setIsOpen(false);

  return (
    <ConsultationContext.Provider
      value={{ isOpen, defaultService, defaultUrgency, openModal, closeModal }}
    >
      {children}
    </ConsultationContext.Provider>
  );
}

export function useConsultationModal() {
  const ctx = useContext(ConsultationContext);
  if (!ctx) {
    throw new Error("useConsultationModal must be used inside ConsultationProvider");
  }
  return ctx;
}

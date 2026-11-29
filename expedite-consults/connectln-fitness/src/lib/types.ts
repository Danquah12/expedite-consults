export type ConsultationStatus = "pending" | "scheduled" | "completed" | "cancelled";

export type EnrollmentStatus = "pending" | "active" | "paused";

export type PlanId = "starter" | "pro" | "elite";

export type BillingCycle = "monthly" | "quarterly";

export interface Consultation {
  id: string;
  name: string;
  phone: string;
  email: string;
  goal: string;
  preferredSlot: string;
  notes: string;
  status: ConsultationStatus;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  name: string;
  phone: string;
  email: string;
  planId: PlanId;
  planName: string;
  billingCycle: BillingCycle;
  amountUsd: number;
  goal: string;
  startDate: string;
  status: EnrollmentStatus;
  createdAt: string;
}

export interface ConnectLnFitnessStore {
  consultations: Consultation[];
  enrollments: Enrollment[];
}

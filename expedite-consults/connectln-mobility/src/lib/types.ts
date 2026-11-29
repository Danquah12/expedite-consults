export type JobCategory =
  | "Healthcare"
  | "Engineering"
  | "Hospitality"
  | "IT"
  | "Skilled Trades";

export type CountryCode =
  | "USA"
  | "UK"
  | "Germany"
  | "Canada"
  | "Switzerland"
  | "Singapore"
  | "Australia"
  | "Ireland"
  | "Schengen"
  | "Japan";

export interface JobPosting {
  id: string;
  title: string;
  employer: string;
  country: CountryCode;
  city: string;
  category: JobCategory;
  salaryDisplay: string;
  salaryMonthlyNumeric: number;
  currency: "USD" | "EUR" | "GBP" | "CAD";
  contractType: string;
  experienceRequired: string;
  visaSponsorship: boolean;
  vacancies: number;
  featured: boolean;
  benefits: string[];
  requirements: string[];
  postedAt: string;
}

export interface StudyProgram {
  id: string;
  country: CountryCode;
  title: string;
  topUniversities: string[];
  tuitionRange: string;
  intakes: string[];
  ieltsRequirement: string;
  postStudyWork: string;
  processingWeeks: string;
  successRate: string;
  highlights: string[];
}

export type VisitVisaCategory = "Tourist" | "Business" | "Family Visit";

export interface VisitVisaPackage {
  id: string;
  country: CountryCode;
  title: string;
  category: VisitVisaCategory;
  validity: string;
  processingDays: string;
  consultationFee: string;
  embassyNote: string;
  checklist: string[];
  highlights: string[];
}

export type ApplicationStatus =
  | "Under Verification"
  | "Shortlisted by Employer"
  | "Interview Scheduled"
  | "Visa Processing";

export interface JobApplication {
  id: string;
  referenceId: string;
  jobId: string;
  jobTitle: string;
  country: string;
  fullName: string;
  email: string;
  phone: string;
  passportNumber: string;
  experienceYears: string;
  currentLocation: string;
  coverNote: string;
  status: ApplicationStatus;
  advisorNote: string;
  createdAt: string;
}

export type InquiryServiceType =
  | "Study Visa"
  | "Visit Visa"
  | "Jobs Abroad"
  | "Live Concierge"
  | "Free Visa Assessment"
  | "General";

export type InquiryStatus =
  | "Assigned to Advisor"
  | "Document Review"
  | "Consultation Scheduled"
  | "Completed";

export interface VisaInquiry {
  id: string;
  referenceId: string;
  serviceType: InquiryServiceType;
  fullName: string;
  phone: string;
  email: string;
  targetCountry: string;
  message: string;
  metadata?: Record<string, string>;
  status: InquiryStatus;
  advisorNote: string;
  createdAt: string;
}

export interface ConnectLnStoreData {
  jobs: JobPosting[];
  studyPrograms: StudyProgram[];
  visitPackages: VisitVisaPackage[];
  applications: JobApplication[];
  inquiries: VisaInquiry[];
}

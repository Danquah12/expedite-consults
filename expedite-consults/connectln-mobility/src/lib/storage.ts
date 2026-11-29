import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  ConnectLnStoreData,
  JobApplication,
  JobPosting,
  StudyProgram,
  VisaInquiry,
  VisitVisaPackage,
} from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), ".data");
const PRIMARY_DATA_FILE = path.join(PRIMARY_DATA_DIR, "connectln-mobility.json");
const FALLBACK_DATA_FILE = path.join(os.tmpdir(), "connectln-mobility.json");

const SEED_JOBS: JobPosting[] = [
  {
    id: "job-usa-cloud-01",
    title: "Principal Cloud Platform Architect (H-1B / O-1)",
    employer: "Apex Meridian Cloud Corp.",
    country: "USA",
    city: "New York, NY",
    category: "IT",
    salaryDisplay: "$165,000 - $195,000 / yr",
    salaryMonthlyNumeric: 16250,
    currency: "USD",
    contractType: "Full-Time • H-1B / O-1 Visa Sponsorship",
    experienceRequired: "6+ Years Distributed Systems",
    visaSponsorship: true,
    vacancies: 4,
    featured: true,
    benefits: [
      "Full H-1B / O-1 legal filing & PERM Green Card track",
      "Comprehensive US medical, dental & 401(k) match",
      "Up to $12,000 international relocation package",
    ],
    requirements: [
      "B.S. or M.S. in Computer Science or related field",
      "Production AWS, Kubernetes & multi-region Terraform",
      "Strong system architecture & stakeholder leadership",
    ],
    postedAt: "2026-11-22",
  },
  {
    id: "job-uk-nurse-02",
    title: "Registered Acute Care Nurse (NHS Health & Care Visa)",
    employer: "Thames Valley NHS Trust Partner",
    country: "UK",
    city: "London & Reading",
    category: "Healthcare",
    salaryDisplay: "£34,500 - £41,200 / yr",
    salaryMonthlyNumeric: 4400,
    currency: "GBP",
    contractType: "Full-Time • 5-Year Skilled Worker Visa",
    experienceRequired: "2+ Years Post-Registration",
    visaSponsorship: true,
    vacancies: 16,
    featured: true,
    benefits: [
      "Certificate of Sponsorship (CoS) & NMC fee coverage",
      "OSCE preparation & inbound flight reimbursed",
      "3 months transitional NHS housing support",
    ],
    requirements: [
      "BSc Nursing with active nursing board registration",
      "IELTS 7.0 overall or OET Grade B",
      "Minimum 12 months acute hospital experience",
    ],
    postedAt: "2026-11-21",
  },
  {
    id: "job-ch-pharma-03",
    title: "Biopharma Process Validation Engineer",
    employer: "Helvetia BioSciences AG",
    country: "Switzerland",
    city: "Basel",
    category: "Engineering",
    salaryDisplay: "$118,000 - $138,000 / yr",
    salaryMonthlyNumeric: 11500,
    currency: "USD",
    contractType: "Permanent • Swiss Permit B Sponsorship",
    experienceRequired: "4+ Years GMP Biologics",
    visaSponsorship: true,
    vacancies: 3,
    featured: true,
    benefits: [
      "Cantonal Permit B work authorization managed end-to-end",
      "Swiss pension pillar contributions & family relocation",
      "Annual SBB travel pass & performance bonus",
    ],
    requirements: [
      "Degree in Chemical, Biochemical or Process Engineering",
      "FDA / EMA GMP validation & cleanroom qualification",
      "Fluent English (German or French is an asset)",
    ],
    postedAt: "2026-11-20",
  },
  {
    id: "job-de-mechatronic-04",
    title: "Industrial Mechatronics & Robotics Specialist",
    employer: "Bavaria Precision Automation GmbH",
    country: "Germany",
    city: "Munich",
    category: "Skilled Trades",
    salaryDisplay: "€4,200 - €4,950 / mo",
    salaryMonthlyNumeric: 5300,
    currency: "EUR",
    contractType: "Permanent • EU Blue Card / Skilled Visa",
    experienceRequired: "3+ Years PLC & Robotics",
    visaSponsorship: true,
    vacancies: 9,
    featured: true,
    benefits: [
      "Federal Employment Agency (ZAV) pre-approval included",
      "German language & housing integration stipend",
      "30 days paid annual leave + statutory pension",
    ],
    requirements: [
      "Technical Diploma or B.Eng in Mechatronics / Electrical",
      "Siemens S7 / TIA Portal & KUKA robotics experience",
      "Commitment to A2/B1 German onboarding track",
    ],
    postedAt: "2026-11-19",
  },
  {
    id: "job-ca-devops-05",
    title: "Senior Site Reliability & FinOps Engineer",
    employer: "NorthStar FinTech Systems Inc.",
    country: "Canada",
    city: "Toronto, ON",
    category: "IT",
    salaryDisplay: "CA$112,000 - CA$134,000 / yr",
    salaryMonthlyNumeric: 8200,
    currency: "CAD",
    contractType: "Full-Time • Global Talent Stream LMIA",
    experienceRequired: "4+ Years Cloud & SRE",
    visaSponsorship: true,
    vacancies: 5,
    featured: true,
    benefits: [
      "2-week Global Talent Stream work permit & PR support",
      "Full dental, vision & paramedical health coverage",
      "Relocation stipend up to CA$5,000",
    ],
    requirements: [
      "Bachelor's in Computer Science or Software Engineering",
      "Production GCP/AWS, Kubernetes & observability stacks",
      "CLB 7+ English proficiency",
    ],
    postedAt: "2026-11-23",
  },
  {
    id: "job-sg-hospitality-06",
    title: "Director of Culinary Operations",
    employer: "Marina Bay Luxury Hospitality Group",
    country: "Singapore",
    city: "Marina Bay",
    category: "Hospitality",
    salaryDisplay: "$6,400 - $7,800 / mo",
    salaryMonthlyNumeric: 7800,
    currency: "USD",
    contractType: "Full-Time • Employment Pass (EP)",
    experienceRequired: "6+ Years 5-Star Luxury Hotels",
    visaSponsorship: true,
    vacancies: 2,
    featured: true,
    benefits: [
      "Fast-track Ministry of Manpower Employment Pass filing",
      "Executive housing allowance & private health insurance",
      "Annual performance bonus across APAC properties",
    ],
    requirements: [
      "Degree or Diploma in Culinary Arts & Hospitality Management",
      "Multi-outlet luxury hotel leadership track record",
      "ISO 22000 & HACCP culinary compliance",
    ],
    postedAt: "2026-11-18",
  },
  {
    id: "job-au-civil-07",
    title: "Senior Structural & Rail Infrastructure Engineer",
    employer: "Southern Cross Civil Partners Pty Ltd",
    country: "Australia",
    city: "Melbourne, VIC",
    category: "Engineering",
    salaryDisplay: "$108,000 - $128,000 / yr",
    salaryMonthlyNumeric: 10600,
    currency: "USD",
    contractType: "Full-Time • Subclass 482 TSS Visa",
    experienceRequired: "5+ Years Transit & Bridges",
    visaSponsorship: true,
    vacancies: 6,
    featured: false,
    benefits: [
      "Employer-nominated Subclass 482 to 186 PR pathway",
      "11.5% superannuation + family relocation airfare",
      "Chartered Engineer (CPEng) sponsorship support",
    ],
    requirements: [
      "Bachelor of Civil / Structural Engineering",
      "Bridge, tunnel or rail corridor design delivery",
      "IELTS 6.0+ or equivalent English qualification",
    ],
    postedAt: "2026-11-16",
  },
  {
    id: "job-ie-icu-08",
    title: "Critical Care & ICU Clinical Nurse",
    employer: "Dublin Beacon Healthcare Network",
    country: "Ireland",
    city: "Dublin",
    category: "Healthcare",
    salaryDisplay: "€44,000 - €53,000 / yr",
    salaryMonthlyNumeric: 4750,
    currency: "EUR",
    contractType: "Full-Time • Critical Skills Permit",
    experienceRequired: "2+ Years ICU / CCU",
    visaSponsorship: true,
    vacancies: 12,
    featured: false,
    benefits: [
      "NMBI decision letter & RCSI aptitude exam support",
      "Immediate Stamp 1G spouse work authorization",
      "Inbound airfare + 6 weeks transitional accommodation",
    ],
    requirements: [
      "BSc Nursing with NMBI eligibility",
      "IELTS 7.0 or OET Grade B",
      "Recent intensive care or emergency department experience",
    ],
    postedAt: "2026-11-21",
  },
  {
    id: "job-usa-rn-09",
    title: "Registered Nurse — Telemetry & Med-Surg (EB-3)",
    employer: "Atlantic Health Systems Network",
    country: "USA",
    city: "Boston, MA",
    category: "Healthcare",
    salaryDisplay: "$88,000 - $104,000 / yr",
    salaryMonthlyNumeric: 8600,
    currency: "USD",
    contractType: "Full-Time • Direct EB-3 / TN Sponsorship",
    experienceRequired: "2+ Years Acute Telemetry",
    visaSponsorship: true,
    vacancies: 14,
    featured: false,
    benefits: [
      "Direct Green Card (EB-3) or TN visa processing",
      "NCLEX-RN reimbursement & sign-on bonus ($7,500)",
      "Comprehensive US medical & tuition assistance",
    ],
    requirements: [
      "BSN with active RN license or NCLEX pass",
      "VisaScreen certificate eligibility",
      "Minimum 2 years acute inpatient nursing",
    ],
    postedAt: "2026-11-17",
  },
  {
    id: "job-ca-welder-10",
    title: "Certified Structural TIG/MIG Marine Welder",
    employer: "Pacific Maritime Fabrication Ltd.",
    country: "Canada",
    city: "Vancouver, BC",
    category: "Skilled Trades",
    salaryDisplay: "CA$38 - CA$46 / hr",
    salaryMonthlyNumeric: 5800,
    currency: "CAD",
    contractType: "Full-Time • 2-Year LMIA Work Permit",
    experienceRequired: "4+ Years Heavy Fabrication",
    visaSponsorship: true,
    vacancies: 10,
    featured: false,
    benefits: [
      "Overtime paid at 1.5x standard union hourly rate",
      "Safety gear, certification renewal & tool allowance",
      "BC Provincial Nominee (PNP) residency pathway",
    ],
    requirements: [
      "Red Seal / Trade Certificate in Structural Welding",
      "6G / ASME structural welding competency",
      "Blueprint reading & marine safety compliance",
    ],
    postedAt: "2026-11-14",
  },
];

const SEED_STUDY_PROGRAMS: StudyProgram[] = [
  {
    id: "study-usa",
    country: "USA",
    title: "United States — F-1 Degree & STEM OPT Pathways",
    topUniversities: [
      "New York University (NYU)",
      "Northeastern University",
      "Arizona State University",
      "University of Texas at Austin",
    ],
    tuitionRange: "$24,000 – $52,000 / yr (USD)",
    intakes: ["August (Fall Main)", "January (Spring)", "May (Summer)"],
    ieltsRequirement: "IELTS 6.5 – 7.0 / TOEFL iBT 85 – 100",
    postStudyWork: "12 Months OPT + 24 Months STEM Extension (3 Years)",
    processingWeeks: "3 – 6 Weeks I-20 & F-1 Consular Processing",
    successRate: "98.4%",
    highlights: [
      "Up to 36 months post-study STEM OPT work authorization",
      "Merit scholarships & graduate assistantship advisory",
      "Mock F-1 consular visa interviews & SEVIS I-901 guidance",
    ],
  },
  {
    id: "study-uk",
    country: "UK",
    title: "United Kingdom — Russell Group & Career Masters",
    topUniversities: [
      "University of Manchester",
      "University of Birmingham",
      "King's College London",
      "University of Leeds",
    ],
    tuitionRange: "£16,500 – £28,000 / yr (GBP)",
    intakes: ["September (Main)", "January", "May (Limited)"],
    ieltsRequirement: "IELTS 6.0 – 6.5 (TOEFL / PTE accepted)",
    postStudyWork: "2 Years Graduate Route Post-Study Visa",
    processingWeeks: "3 – 5 Weeks UKVI Turnaround",
    successRate: "98.7%",
    highlights: [
      "1-Year Master's degree accelerates global career ROI",
      "Up to £6,000 international merit scholarships available",
      "20 hrs/week part-time work rights during academic term",
    ],
  },
  {
    id: "study-ca",
    country: "Canada",
    title: "Canada — Co-op Degrees, PG Diplomas & PR Pathways",
    topUniversities: [
      "University of Toronto",
      "University of British Columbia",
      "Seneca Polytechnic",
      "Dalhousie University",
    ],
    tuitionRange: "$16,500 – $29,000 / yr (USD equiv.)",
    intakes: ["September", "January", "May"],
    ieltsRequirement: "IELTS 6.5 Overall (no band < 6.0) / PTE 60",
    postStudyWork: "Up to 3 Years Post-Graduation Work Permit (PGWP)",
    processingWeeks: "6 – 8 Weeks Study Permit",
    successRate: "97.6%",
    highlights: [
      "Paid co-op industry placements built into curriculum",
      "Provincial Attestation Letter (PAL) & GIC setup handled",
      "Direct Express Entry & PNP permanent residency points",
    ],
  },
  {
    id: "study-de",
    country: "Germany",
    title: "Germany — Tuition-Free Public STEM & Management",
    topUniversities: [
      "TU Munich",
      "RWTH Aachen",
      "TU Berlin",
      "Frankfurt School of Finance",
    ],
    tuitionRange: "€0 – €3,000 / yr (Public) • €10,500+ (Private)",
    intakes: ["October (Winter)", "April (Summer)"],
    ieltsRequirement: "IELTS 6.5 / TOEFL 90 (English-taught tracks)",
    postStudyWork: "18 Months Job Seeker Residence Permit",
    processingWeeks: "6 – 9 Weeks incl. Uni-Assist & Blocked Account",
    successRate: "98.2%",
    highlights: [
      "Zero or minimal tuition at German public universities",
      "Complete Uni-Assist & Expatrio blocked account setup",
      "High demand for Mechanical, Data Science & AI graduates",
    ],
  },
  {
    id: "study-au",
    country: "Australia",
    title: "Australia — Group of Eight & Regional Advantage",
    topUniversities: [
      "University of Melbourne",
      "RMIT Melbourne",
      "Deakin University",
      "University of Adelaide",
    ],
    tuitionRange: "$21,000 – $34,000 / yr (USD equiv.)",
    intakes: ["February", "July", "November"],
    ieltsRequirement: "IELTS 6.5 Overall / PTE 58+",
    postStudyWork: "2 – 4 Years Subclass 485 Post-Study Work",
    processingWeeks: "4 – 7 Weeks Subclass 500",
    successRate: "97.9%",
    highlights: [
      "48 hours/fortnight part-time work authorization",
      "Extended PSW duration in regional growth cities",
      "Genuine Student (GS) statement crafted by specialists",
    ],
  },
  {
    id: "study-ie",
    country: "Ireland",
    title: "Ireland — European Tech & Biopharma Hub",
    topUniversities: [
      "Trinity College Dublin",
      "University College Dublin",
      "University of Galway",
      "Dublin City University",
    ],
    tuitionRange: "€14,500 – €24,000 / yr (EUR)",
    intakes: ["September", "January"],
    ieltsRequirement: "IELTS 6.5 / Duolingo 115+",
    postStudyWork: "2 Years Stamp 1G Stay Back Permission",
    processingWeeks: "4 – 6 Weeks Visa Processing",
    successRate: "98.9%",
    highlights: [
      "European headquarters for Google, Meta, Apple & Pfizer",
      "High Critical Skills Employment Permit conversion",
      "English-speaking Eurozone career gateway",
    ],
  },
];

const SEED_VISIT_PACKAGES: VisitVisaPackage[] = [
  {
    id: "visit-usa",
    country: "USA",
    title: "USA B1/B2 Business & Visitor Visa Advisory",
    category: "Business",
    validity: "Up to 10 Years Multiple Entry",
    processingDays: "DS-160 & Priority Slot Monitoring",
    consultationFee: "$195 + $185 MRV Fee",
    embassyNote:
      "1-on-1 mock consular interview coaching & DS-160 filing for global consulates",
    checklist: [
      "Valid passport + DS-160 electronic confirmation page",
      "US business conference invitation or host family letter",
      "Financial strength evidence (tax filings, bank statements, assets)",
      "Home-country ties documentation (employment, business, residence)",
    ],
    highlights: [
      "Error-free DS-160 profile preparation & review",
      "Automated earliest consular appointment slot tracking",
      "Realistic mock interviews with former consular advisors",
    ],
  },
  {
    id: "visit-schengen",
    country: "Schengen",
    title: "Schengen 29-Country Tourist & Business Visa",
    category: "Tourist",
    validity: "Up to 90 Days (Single / Multi-Entry)",
    processingDays: "12 – 15 Working Days",
    consultationFee: "$160 + Embassy / VFS Fee",
    embassyNote:
      "Priority biometric appointment scheduling across North America, UK & APAC centers",
    checklist: [
      "Original passport valid 6+ months beyond return date",
      "3–6 months stamped bank statements with required daily subsistence",
      "Employment verification letter, pay stubs, or corporate registration",
      "Confirmed return flight itinerary, hotel bookings & €30,000 travel insurance",
    ],
    highlights: [
      "France, Germany, Italy, Switzerland & Spain specialists",
      "Day-by-day Schengen cover letter & itinerary drafting",
      "Transparent fixed-fee advisory with zero surprises",
    ],
  },
  {
    id: "visit-uk",
    country: "UK",
    title: "UK Standard Visitor & Family Visit Visa",
    category: "Family Visit",
    validity: "6 Months / 2 Years Multi-Entry",
    processingDays: "15 Working Days (5-Day Priority)",
    consultationFee: "$175 + UKVI Fee",
    embassyNote:
      "Includes sponsorship declaration review & UK ETA / Standard Visitor eligibility",
    checklist: [
      "Valid passport + prior international travel history",
      "UK host invitation letter, eVisa/passport copy & tenancy proof",
      "Applicant 6 months bank statements & savings proof",
      "Employment confirmation, tax returns, or retirement proof",
    ],
    highlights: [
      "High approval for family graduations & executive travel",
      "Complete UKVI portal submission & biometric upload",
      "Refusal re-application & administrative review support",
    ],
  },
  {
    id: "visit-canada",
    country: "Canada",
    title: "Canada Visitor Visa (TRV) & Super Visa",
    category: "Family Visit",
    validity: "Up to Passport Expiry (Max 10 Years)",
    processingDays: "18 – 30 Working Days",
    consultationFee: "$165 + IRCC Fee",
    embassyNote:
      "Includes eTA screening and Parents & Grandparents Super Visa medical coverage guidance",
    checklist: [
      "Passport bio & international travel stamp pages",
      "Host PR/Citizenship card, Notice of Assessment (NOA) & paystubs",
      "Applicant bank statements, proof of assets & home ties letter",
      "Detailed purpose of travel letter & flight itinerary",
    ],
    highlights: [
      "IRCC portal filing & biometrics instruction letter booking",
      "Super Visa 5-year continuous stay eligibility review",
      "Tailored invitation & explanation letters",
    ],
  },
  {
    id: "visit-japan",
    country: "Japan",
    title: "Japan Business, Conference & Tourism Visa",
    category: "Business",
    validity: "90 Days Single / Up to 5 Years Multi",
    processingDays: "5 – 8 Working Days",
    consultationFee: "$145 + Consular Fee",
    embassyNote:
      "Covers Japan eVISA & traditional multi-entry business consular filings",
    checklist: [
      "Valid passport + digital biometric photograph",
      "Japanese host company guarantee letter & itinerary (for Business)",
      "Confirmed flight reservations & hotel accommodation",
      "Bank statements & proof of current employment",
    ],
    highlights: [
      "Fast 5-day turnaround for corporate & executive travelers",
      "Multi-entry business eligibility screening",
      "Bilingual itinerary formatting for consular compliance",
    ],
  },
  {
    id: "visit-singapore",
    country: "Singapore",
    title: "Singapore Authorized Tourist & Corporate E-Visa",
    category: "Tourist",
    validity: "30 Days to 2 Years Multi-Entry",
    processingDays: "3 – 5 Working Days",
    consultationFee: "$125 (Inclusive of ICA Filing)",
    embassyNote:
      "Processed via authorized global channel with SG Arrival Card filing included",
    checklist: [
      "Passport valid at least 6 months from entry date",
      "Form 14A signed + digital white-background photo",
      "Recent bank statement & employment verification letter",
      "Confirmed round-trip flight & hotel booking",
    ],
    highlights: [
      "Rapid 4-day turnaround for corporate & leisure travelers",
      "Complimentary SG Arrival Card submission prior to flight",
      "End-to-end document pre-check before ICA submission",
    ],
  },
];

const SEED_APPLICATIONS: JobApplication[] = [
  {
    id: "app-seed-1",
    referenceId: "CLM-APP-2026-1041",
    jobId: "job-usa-cloud-01",
    jobTitle: "Principal Cloud Platform Architect (H-1B / O-1)",
    country: "USA",
    fullName: "Elena Vance",
    email: "elena.vance@example.com",
    phone: "+1 (415) 555-0148",
    passportNumber: "P8492014",
    experienceYears: "7 Years",
    currentLocation: "Toronto, Canada",
    coverNote:
      "7 years AWS & multi-region Kubernetes architecture, led platform scaling at FinTech Series C.",
    status: "Interview Scheduled",
    advisorNote:
      "Technical panel video interview confirmed with Apex Meridian Cloud Corp. for Thursday at 11:00 AM EST.",
    createdAt: "2026-11-19T09:30:00Z",
  },
  {
    id: "app-seed-2",
    referenceId: "CLM-APP-2026-1042",
    jobId: "job-uk-nurse-02",
    jobTitle: "Registered Acute Care Nurse (NHS Health & Care Visa)",
    country: "UK",
    fullName: "Hannah O'Connor",
    email: "hannah.oconnor@example.com",
    phone: "+44 20 7946 0821",
    passportNumber: "G5193042",
    experienceYears: "4 Years",
    currentLocation: "Dublin, Ireland",
    coverNote:
      "OET Grade B completed, 4 years acute ward & emergency triage experience.",
    status: "Shortlisted by Employer",
    advisorNote:
      "Credentials approved by Thames Valley NHS Trust; CoS sponsorship allocation in progress.",
    createdAt: "2026-11-21T11:15:00Z",
  },
  {
    id: "app-seed-3",
    referenceId: "CLM-APP-2026-1043",
    jobId: "job-ch-pharma-03",
    jobTitle: "Biopharma Process Validation Engineer",
    country: "Switzerland",
    fullName: "Marcus Weber",
    email: "marcus.weber@example.com",
    phone: "+1 (617) 555-0182",
    passportNumber: "C2094811",
    experienceYears: "5 Years",
    currentLocation: "Boston, MA",
    coverNote:
      "M.Sc. Chemical Engineering + 5 years FDA/EMA biologics validation experience.",
    status: "Under Verification",
    advisorNote:
      "Credential apostille and Basel cantonal Permit B pre-check currently under review.",
    createdAt: "2026-11-24T14:20:00Z",
  },
];

const SEED_INQUIRIES: VisaInquiry[] = [
  {
    id: "inq-seed-1",
    referenceId: "CLM-INQ-2026-3012",
    serviceType: "Study Visa",
    fullName: "Daniel Park",
    phone: "+1 (312) 555-0167",
    email: "daniel.park@example.com",
    targetCountry: "USA",
    message:
      "Seeking Fall 2027 MSc Artificial Intelligence admission & F-1 / STEM OPT guidance.",
    status: "Document Review",
    advisorNote:
      "Transcripts & GRE waiver shortlist shared; counselor reviewing NYU & Northeastern merit scholarships.",
    createdAt: "2026-11-20T10:05:00Z",
  },
  {
    id: "inq-seed-2",
    referenceId: "CLM-INQ-2026-3013",
    serviceType: "Visit Visa",
    fullName: "Claire Beaumont",
    phone: "+65 6555 0192",
    email: "claire.beaumont@example.com",
    targetCountry: "USA",
    message:
      "US B1/B2 executive business visa advisory for New York Tech Summit attendance.",
    status: "Consultation Scheduled",
    advisorNote:
      "DS-160 reviewed; 1-on-1 mock consular briefing scheduled with New York HQ advisor.",
    createdAt: "2026-11-23T15:40:00Z",
  },
];

function buildSeedStore(): ConnectLnStoreData {
  return {
    jobs: SEED_JOBS,
    studyPrograms: SEED_STUDY_PROGRAMS,
    visitPackages: SEED_VISIT_PACKAGES,
    applications: SEED_APPLICATIONS,
    inquiries: SEED_INQUIRIES,
  };
}

let activeStoreFile: string | null = null;

async function resolveStoreFile(): Promise<string> {
  if (activeStoreFile) {
    return activeStoreFile;
  }

  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    await fs.access(PRIMARY_DATA_DIR);
    activeStoreFile = PRIMARY_DATA_FILE;
    return activeStoreFile;
  } catch {
    activeStoreFile = FALLBACK_DATA_FILE;
    return activeStoreFile;
  }
}

export async function readStore(): Promise<ConnectLnStoreData> {
  const filePath = await resolveStoreFile();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnStoreData>;
    const seed = buildSeedStore();
    return {
      jobs: Array.isArray(parsed.jobs) && parsed.jobs.length > 0 ? parsed.jobs : seed.jobs,
      studyPrograms:
        Array.isArray(parsed.studyPrograms) && parsed.studyPrograms.length > 0
          ? parsed.studyPrograms
          : seed.studyPrograms,
      visitPackages:
        Array.isArray(parsed.visitPackages) && parsed.visitPackages.length > 0
          ? parsed.visitPackages
          : seed.visitPackages,
      applications: Array.isArray(parsed.applications)
        ? parsed.applications
        : seed.applications,
      inquiries: Array.isArray(parsed.inquiries)
        ? parsed.inquiries
        : seed.inquiries,
    };
  } catch {
    const seed = buildSeedStore();
    await writeStore(seed);
    return seed;
  }
}

export async function writeStore(data: ConnectLnStoreData): Promise<void> {
  const filePath = await resolveStoreFile();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    activeStoreFile = FALLBACK_DATA_FILE;
    await fs.writeFile(FALLBACK_DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  }
}

export function generateReferenceId(prefix: "APP" | "INQ" | "JOB"): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `CLM-${prefix}-2026-${randomDigits}`;
}

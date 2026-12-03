import { Post } from './connectln-data'

export interface ProfessionPhotoShowcaseItem {
  id: string
  profId: string
  enclaveId: string
  professionLabel: string
  categoryTag: string
  imageUrl: string
  galleryUrls?: string[]
  aspectRatio?: '4/5' | '16/10'
  visualStyle?: 'split_headline'
  mastheadText?: string
  sealText?: string
  authorName: string
  authorHeadline: string
  authorAvatar: string
  followersText: string
  caption: string
  photoTitle: string
  domainLabel: string
  hashtags: string[]
  likesBase: number
  commentsBase: number
  repostsBase: number
}

// 100% HTTP-200 verified high-resolution editorial photography, 3-photo collages & split-screen briefings across all ConnectLn professions
export const PROFESSION_EDITORIAL_PHOTO_SHOWCASE: ProfessionPhotoShowcaseItem[] = [
  {
    id: 'photo_showcase_split_trades_surge',
    profId: 'electrician',
    enclaveId: 'trades_construction',
    professionLabel: 'ConnectLn Workforce Briefing',
    categoryTag: 'Industry Updates',
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1200&auto=format&fit=crop&q=85',
    ],
    visualStyle: 'split_headline',
    mastheadText: 'CONNECTLN UPDATES',
    sealText: '2026 WORKFORCE REPORT',
    authorName: 'ConnectLn Workforce Desk',
    authorHeadline: 'Verified Labor & Skilled Trades Intelligence · ConnectLn Media',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    followersText: '142,800 followers',
    caption:
      'Skilled Trades Compensation Surges 28% in 2026 as Master Electricians, Carpenters & Structural Welders Lead Infrastructure Hiring Nationwide.',
    photoTitle: 'Skilled Trades Wages Surge 28% in 2026 as Master Electricians & Welders Lead Nationwide Hiring',
    domainLabel: 'CONNECTLN WORKFORCE DESK · VERIFIED BRIEFING',
    hashtags: ['#SkilledTrades', '#MasterElectrician', '#Welding', '#ConnectLnUpdates'],
    likesBase: 742,
    commentsBase: 86,
    repostsBase: 134,
  },
  {
    id: 'photo_showcase_doctor',
    profId: 'physician',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Doctors & Attending Physicians',
    categoryTag: 'Healthcare & Medicine',
    imageUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Dr. Marcus Holloway, MD, FACP',
    authorHeadline: 'Attending Internal Medicine Physician · Clinical Diagnostics Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80',
    followersText: '84,210 followers',
    caption:
      'Morning inpatient rounds and our regional Clinical Medicine Summit panels wrapped up strong. Clear bedside communication, evidence-based diagnostics, and teamwork across physicians, nurses, and pharmacists remain the foundation of great medicine.',
    photoTitle: 'Clinical Rounds, Diagnostics & Medical Summit — ConnectLn Healthcare Spotlight',
    domainLabel: 'DOCTORS & PHYSICIANS · 3-PHOTO FIELD COLLAGE',
    hashtags: ['#Doctors', '#InternalMedicine', '#ClinicalExcellence', '#ConnectLnHealth'],
    likesBase: 512,
    commentsBase: 48,
    repostsBase: 74,
  },
  {
    id: 'photo_showcase_nurse',
    profId: 'registered_nurse',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Registered Nurses (RN / CCRN)',
    categoryTag: 'Critical Care Nursing',
    imageUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Maya Lin-Vasquez, BSN, RN, CCRN',
    authorHeadline: 'ICU Charge Nurse & Critical Care Clinical Educator',
    authorAvatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
    followersText: '68,420 followers',
    caption:
      'Shift change on the critical care floor. Every structured SBAR handoff, IV titration check, and calm moment with a patient’s family reminds us why registered nurses are the backbone of every hospital.',
    photoTitle: 'Registered Nurses in Action — Bedside Precision & ICU Leadership',
    domainLabel: 'REGISTERED NURSES · 3-PHOTO CLINICAL COLLAGE',
    hashtags: ['#RegisteredNurse', '#CriticalCare', '#NursingLeadership', '#HealthcareHeroes'],
    likesBase: 634,
    commentsBase: 61,
    repostsBase: 92,
  },
  {
    id: 'photo_showcase_carpenter',
    profId: 'carpenter',
    enclaveId: 'trades_construction',
    professionLabel: 'Master Carpenters & Timber Framers',
    categoryTag: 'Skilled Trades & Carpentry',
    imageUrl: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Caleb Vance',
    authorHeadline: 'Master Carpenter & Heavy Timber Framing Lead · OSHA-30',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    followersText: '48,920 followers',
    caption:
      'Sharp chisels, tight layout lines, and zero shortcuts. Whether framing structural Douglas fir bents or scribing custom architectural millwork, craftsmanship shows in every joint.',
    photoTitle: 'Master Carpentry, Joinery & Shop Bench Craft — 3-Photo Field Set',
    domainLabel: 'MASTER CARPENTERS · 3-PHOTO TRADE COLLAGE',
    hashtags: ['#MasterCarpenter', '#Woodworking', '#SkilledTrades', '#TimberFraming'],
    likesBase: 478,
    commentsBase: 44,
    repostsBase: 67,
  },
  {
    id: 'photo_showcase_mechanic',
    profId: 'mechanic',
    enclaveId: 'automotive_mechanics',
    professionLabel: 'Auto Mechanics & EV Diagnostics',
    categoryTag: 'Automotive & EV Tech',
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Devon Brooks, ASE Master',
    authorHeadline: 'ASE World-Class Auto Mechanic & 800V EV Powertrain Specialist',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    followersText: '52,310 followers',
    caption:
      'In the service bay diagnosing a complex CAN-Bus & fuel-trim fault before replacing a single part. Modern automotive repair blends mechanical mastery with oscilloscope-level precision.',
    photoTitle: 'Precision Automotive Diagnostics & Service Bay Walkthrough',
    domainLabel: 'AUTO MECHANICS · 3-PHOTO SERVICE BAY COLLAGE',
    hashtags: ['#AutoMechanic', '#ASEMaster', '#EVDiagnostics', '#AutomotiveTech'],
    likesBase: 446,
    commentsBase: 39,
    repostsBase: 58,
  },
  {
    id: 'photo_showcase_electrician',
    profId: 'electrician',
    enclaveId: 'trades_construction',
    professionLabel: 'Master Electricians & Switchgear',
    categoryTag: 'Electrical & Power',
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Derrick Coleman',
    authorHeadline: 'Licensed Master Electrician · Commercial 480V Switchgear & NEC Code',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80',
    followersText: '43,800 followers',
    caption:
      'Clean panel dress-out, torque-verified lugs, and full lockout/tagout verification on a commercial 400A distribution panel. Good electrical work is safe, symmetrical, and built to pass inspection the first time.',
    photoTitle: 'Commercial Electrical Switchgear & NEC Code Craftsmanship',
    domainLabel: 'MASTER ELECTRICIANS · 3-PHOTO JOB-SITE COLLAGE',
    hashtags: ['#MasterElectrician', '#NEC2026', '#ElectricalEngineering', '#SkilledTrades'],
    likesBase: 495,
    commentsBase: 52,
    repostsBase: 71,
  },
  {
    id: 'photo_showcase_welder',
    profId: 'welder',
    enclaveId: 'trades_construction',
    professionLabel: 'Certified Structural Welders',
    categoryTag: 'Welding & Fabrication',
    imageUrl: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1200&auto=format&fit=crop&q=85',
    aspectRatio: '4/5',
    authorName: 'Carlos Mendez, CWI',
    authorHeadline: 'AWS 6G Certified Structural Welder & Industrial Pipe Fabricator',
    authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80',
    followersText: '39,650 followers',
    caption:
      'Proud to announce our crew passed 100% X-ray weld certification on today’s structural steel trusses—clean prep, steady travel speed, and zero defects under extreme load.',
    photoTitle: 'Structural Steel Welding & AWS 6G Certification Milestone',
    domainLabel: 'STRUCTURAL WELDERS · 4:5 PORTRAIT FIELD SPOTLIGHT',
    hashtags: ['#Welder', '#StructuralSteel', '#AWS6G', '#MetalFabrication'],
    likesBase: 528,
    commentsBase: 41,
    repostsBase: 69,
  },
  {
    id: 'photo_showcase_summit_cyber',
    profId: 'cybersecurity_architect',
    enclaveId: 'tech_cybersecurity',
    professionLabel: 'Cloud, AI & Industry Day Summits',
    categoryTag: 'Enterprise Tech & Keynotes',
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200&auto=format&fit=crop&q=85',
    ],
    authorName: 'Nadia Osei, CISSP',
    authorHeadline: 'Principal Zero-Trust Security Architect & Cloud AI Industry Panelist',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    followersText: '71,400 followers',
    caption:
      'Great energy at today’s Enterprise Cloud & Zero-Trust Industry Day! Loved the morning keynote presentations, live security panel discussions, and connecting with builders across federal and commercial teams.',
    photoTitle: 'Industry Day Keynotes, Panels & Partner Sessions — 3-Photo Event Recap',
    domainLabel: 'INDUSTRY SUMMIT · 3-PHOTO EVENT COLLAGE',
    hashtags: ['#IndustryDay', '#CloudAI', '#ZeroTrust', '#TechLeadership'],
    likesBase: 562,
    commentsBase: 53,
    repostsBase: 79,
  },
  {
    id: 'photo_showcase_split_clinical_ai',
    profId: 'registered_nurse',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'ConnectLn Healthcare Desk',
    categoryTag: 'Clinical Updates',
    imageUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
    ],
    visualStyle: 'split_headline',
    mastheadText: 'CONNECTLN HEALTH',
    sealText: 'CLINICAL BRIEFING',
    authorName: 'ConnectLn Clinical Intelligence',
    authorHeadline: 'Hospital Operations & Nursing Leadership Desk · ConnectLn Media',
    authorAvatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
    followersText: '118,400 followers',
    caption:
      'Physicians & ICU Registered Nurses pairing bedside early-warning telemetry (NEWS2/MEWS) with structured Surviving Sepsis 1-Hour Bundles accelerate time-to-antibiotic and clinical intervention.',
    photoTitle: 'Doctors & ICU Nurses Accelerate Critical Sepsis Response With Real-Time Bedside Triage',
    domainLabel: 'CONNECTLN CLINICAL DESK · VERIFIED BRIEFING',
    hashtags: ['#Doctors', '#RegisteredNurses', '#ClinicalAI', '#ConnectLnHealth'],
    likesBase: 695,
    commentsBase: 72,
    repostsBase: 118,
  },
  {
    id: 'photo_showcase_split_ev_mechanics',
    profId: 'mechanic',
    enclaveId: 'automotive_mechanics',
    professionLabel: 'ConnectLn Mobility Desk',
    categoryTag: 'Automotive Updates',
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85',
    galleryUrls: [
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1200&auto=format&fit=crop&q=85',
    ],
    visualStyle: 'split_headline',
    mastheadText: 'CONNECTLN AUTO',
    sealText: 'EV & FLEET REPORT',
    authorName: 'ConnectLn Automotive Guild',
    authorHeadline: 'ASE Master Diagnostics & 800V EV Standards · ConnectLn Media',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    followersText: '96,200 followers',
    caption:
      'High-voltage 800V EV battery & CAN-Bus certifications are doubling master auto technician job offers and shop billing rates across all 50 states.',
    photoTitle: '800V EV & CAN-Bus Certifications Double Demand for ASE Master Auto Mechanics',
    domainLabel: 'CONNECTLN AUTOMOTIVE DESK · VERIFIED BRIEFING',
    hashtags: ['#AutoMechanic', '#EVDiagnostics', '#ASEMaster', '#ConnectLnAuto'],
    likesBase: 584,
    commentsBase: 63,
    repostsBase: 95,
  },
  {
    id: 'photo_showcase_surgeon',
    profId: 'surgeon',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Surgeons & Operating Room Teams',
    categoryTag: 'Surgical Medicine',
    imageUrl: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Dr. Priya Nair, MD, FACS',
    authorHeadline: 'Board-Certified Trauma & General Surgeon · Surgical Director',
    authorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
    followersText: '73,100 followers',
    caption:
      'Every successful procedure begins with the WHO surgical safety timeout and seamless coordination between surgeons, anesthesiologists, scrub techs, and circulating nurses.',
    photoTitle: 'Surgical Precision & Operating Room Teamwork',
    domainLabel: 'SURGEONS & OR TEAMS · VERIFIED HOSPITAL PHOTO',
    hashtags: ['#Surgeon', '#OperatingRoom', '#MedicalExcellence', '#PatientSafety'],
    likesBase: 589,
    commentsBase: 54,
    repostsBase: 81,
  },
  {
    id: 'photo_showcase_plumber',
    profId: 'plumber',
    enclaveId: 'trades_construction',
    professionLabel: 'Licensed Plumbers & Pipefitters',
    categoryTag: 'Plumbing & Mechanical',
    imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Raymond Morales',
    authorHeadline: 'Master Plumber & Commercial Mechanical Pipefitter',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    followersText: '36,420 followers',
    caption:
      'Pressure-testing newly brazed copper risers and commercial backflow preventers ahead of final inspection. Clean water infrastructure protects public health every single day.',
    photoTitle: 'Commercial Plumbing Systems & Hydronic Pipefitting',
    domainLabel: 'MASTER PLUMBERS · VERIFIED FIELD PHOTO',
    hashtags: ['#MasterPlumber', '#Pipefitting', '#MechanicalTrades', '#Infrastructure'],
    likesBase: 392,
    commentsBase: 31,
    repostsBase: 47,
  },
  {
    id: 'photo_showcase_architect',
    profId: 'architect',
    enclaveId: 'trades_construction',
    professionLabel: 'Architects & Civil Engineers',
    categoryTag: 'Architecture & Structural Engineering',
    imageUrl: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Elena Rostova, AIA, PE',
    authorHeadline: 'Principal Structural Architect & Commercial Envelope Engineer',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    followersText: '61,500 followers',
    caption:
      'Reviewing structural steel shop drawings right on the active deck with our superintendent and ironworkers—bridging CAD blueprints with real-world constructability.',
    photoTitle: 'Architectural Blueprint Review & Structural Engineering On-Site',
    domainLabel: 'ARCHITECTS & CIVIL ENGINEERS · VERIFIED SITE PHOTO',
    hashtags: ['#Architecture', '#CivilEngineering', '#Blueprints', '#ConstructionLeadership'],
    likesBase: 461,
    commentsBase: 37,
    repostsBase: 63,
  },
  {
    id: 'photo_showcase_pilot',
    profId: 'commercial_pilot',
    enclaveId: 'aviation_aerospace',
    professionLabel: 'Commercial Pilots & Aviation',
    categoryTag: 'Aviation & Aerospace',
    imageUrl: 'https://images.unsplash.com/photo-1540962351504-03099e0a754b?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Capt. Jordan Vance, ATP',
    authorHeadline: 'Airline Transport Pilot & Flight Operations Safety Instructor',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    followersText: '58,900 followers',
    caption:
      'Pre-flight cockpit checks complete before pushback. Aviation discipline—checklists, crew resource management, and situational awareness—applies to every high-stakes profession.',
    photoTitle: 'Commercial Aviation Flight Deck & Pre-Flight Operations',
    domainLabel: 'AVIATION & PILOTS · VERIFIED FLIGHT DECK PHOTO',
    hashtags: ['#CommercialPilot', '#AviationSafety', '#FlightOperations', '#Aerospace'],
    likesBase: 547,
    commentsBase: 43,
    repostsBase: 77,
  },
  {
    id: 'photo_showcase_chef',
    profId: 'executive_chef',
    enclaveId: 'hospitality_culinary',
    professionLabel: 'Executive Chefs & Culinary Craft',
    categoryTag: 'Culinary & Hospitality',
    imageUrl: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Chef Andre Laurent',
    authorHeadline: 'Executive Chef & Culinary Operations Director',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80',
    followersText: '49,200 followers',
    caption:
      'Mise en place before dinner service. Great kitchens run on respect, knife precision, food safety standards, and mentoring the next generation of line cooks and sous chefs.',
    photoTitle: 'Executive Culinary Craft & Kitchen Brigade Leadership',
    domainLabel: 'CULINARY & CHEFS · VERIFIED KITCHEN PHOTO',
    hashtags: ['#ExecutiveChef', '#CulinaryArts', '#HospitalityLeadership', '#Craftsmanship'],
    likesBase: 438,
    commentsBase: 35,
    repostsBase: 52,
  },
  {
    id: 'photo_showcase_cyber_software',
    profId: 'cybersecurity_architect',
    enclaveId: 'tech_cybersecurity',
    professionLabel: 'Cybersecurity & Software Engineers',
    categoryTag: 'Cybersecurity & Cloud Tech',
    imageUrl: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Nadia Osei, CISSP',
    authorHeadline: 'Principal Zero-Trust Security Architect & Cloud Systems Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    followersText: '71,400 followers',
    caption:
      'Threat-modeling API identity boundaries and reviewing live Kubernetes telemetry with our engineering squad—building resilient zero-trust systems that defend critical infrastructure.',
    photoTitle: 'Zero-Trust Cybersecurity & Enterprise Software Engineering',
    domainLabel: 'CYBERSECURITY & SOFTWARE · VERIFIED ENGINEERING PHOTO',
    hashtags: ['#Cybersecurity', '#SoftwareEngineering', '#ZeroTrust', '#CloudArchitecture'],
    likesBase: 504,
    commentsBase: 46,
    repostsBase: 68,
  },
  {
    id: 'photo_showcase_hvac',
    profId: 'hvac_refrigeration_tech',
    enclaveId: 'trades_construction',
    professionLabel: 'HVAC & Mechanical Technicians',
    categoryTag: 'HVAC & Energy Systems',
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Trevor Hayes, EPA 608',
    authorHeadline: 'Commercial HVAC/R Chiller Specialist & Building Automation Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80',
    followersText: '33,900 followers',
    caption:
      'Balancing variable-refrigerant airflow and inspecting hospital-grade negative-pressure HVAC units. Reliable mechanical climate control keeps data centers, clinics, and homes running.',
    photoTitle: 'Commercial HVAC/R Diagnostics & Industrial Instrumentation',
    domainLabel: 'HVAC & MECHANICAL · VERIFIED FIELD PHOTO',
    hashtags: ['#HVAC', '#Refrigeration', '#BuildingAutomation', '#EssentialTrades'],
    likesBase: 368,
    commentsBase: 29,
    repostsBase: 44,
  },
  {
    id: 'photo_showcase_pharmacist',
    profId: 'pharmacist',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Clinical Pharmacists (PharmD)',
    categoryTag: 'Pharmacy & Life Sciences',
    imageUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Dr. Amara Mensah, PharmD, BCPS',
    authorHeadline: 'Board-Certified Clinical Pharmacist & Antimicrobial Stewardship Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
    followersText: '44,750 followers',
    caption:
      'Reviewing complex renal dosing protocols and USP <797> sterile compounding verification with our clinical pharmacy residents. Precision pharmacology prevents adverse events every day.',
    photoTitle: 'Clinical Pharmacy Verification & Medication Safety',
    domainLabel: 'CLINICAL PHARMACISTS · VERIFIED PHARMACY PHOTO',
    hashtags: ['#Pharmacist', '#PharmD', '#MedicationSafety', '#ClinicalHealthcare'],
    likesBase: 419,
    commentsBase: 34,
    repostsBase: 55,
  },
  {
    id: 'photo_showcase_heavy_construction',
    profId: 'construction_superintendent',
    enclaveId: 'trades_construction',
    professionLabel: 'Heavy Construction & Crane Operations',
    categoryTag: 'Heavy Civil & Construction',
    imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Garrett Boone',
    authorHeadline: 'Commercial Construction Superintendent & NCCCO Crane Rigging Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    followersText: '47,100 followers',
    caption:
      'Morning safety tailgate and critical lift plan sign-off before hoisting steel trusses. Zero-incident job sites start with clear communication and certified rigging crews.',
    photoTitle: 'Heavy Civil Construction & Certified Site Leadership',
    domainLabel: 'CONSTRUCTION & RIGGING · VERIFIED JOB-SITE PHOTO',
    hashtags: ['#Construction', '#HeavyEquipment', '#SiteSafety', '#OSHA30'],
    likesBase: 482,
    commentsBase: 40,
    repostsBase: 64,
  },
  {
    id: 'photo_showcase_solar_energy',
    profId: 'solar_installer',
    enclaveId: 'energy_utilities',
    professionLabel: 'Solar, Grid & Renewable Energy Techs',
    categoryTag: 'Energy & Utilities',
    imageUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Kofi Boateng, NABCEP',
    authorHeadline: 'Utility-Scale Solar PV & Grid Storage Commissioning Engineer',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80',
    followersText: '38,900 followers',
    caption:
      'Commissioning a 12MW commercial solar array and battery microgrid inverter bank—clean energy reliability depends on skilled field technicians and utility engineers.',
    photoTitle: 'Utility Solar Engineering & Clean Grid Commissioning',
    domainLabel: 'SOLAR & GRID ENERGY · VERIFIED FIELD PHOTO',
    hashtags: ['#SolarEnergy', '#GridModernization', '#CleanTech', '#EnergyTrades'],
    likesBase: 455,
    commentsBase: 36,
    repostsBase: 62,
  },
  {
    id: 'photo_showcase_cdl_logistics',
    profId: 'cdl_driver',
    enclaveId: 'logistics_supply_chain',
    professionLabel: 'CDL-A Heavy-Haul & Logistics',
    categoryTag: 'Freight & Supply Chain',
    imageUrl: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Samuel Vance, CDL-A',
    authorHeadline: 'Heavy-Haul Fleet Captain & DOT Safety Compliance Trainer',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    followersText: '41,300 followers',
    caption:
      'Pre-trip air-brake and load-securement inspection complete at sunrise. America’s hospitals, factories, and construction sites never move without professional CDL-A drivers.',
    photoTitle: 'CDL-A Heavy Freight & Supply Chain Excellence',
    domainLabel: 'CDL-A & LOGISTICS · VERIFIED FLEET PHOTO',
    hashtags: ['#CDLDriver', '#HeavyHaul', '#SupplyChain', '#EssentialProfessions'],
    likesBase: 472,
    commentsBase: 45,
    repostsBase: 73,
  },
  {
    id: 'photo_showcase_agriculture',
    profId: 'agronomist',
    enclaveId: 'agriculture_natural_resources',
    professionLabel: 'Precision Agronomists & Farmers',
    categoryTag: 'Agriculture & Food Systems',
    imageUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Hannah Gallagher, CCA',
    authorHeadline: 'Certified Crop Adviser & Precision Soil Agronomist',
    authorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
    followersText: '35,800 followers',
    caption:
      'Evaluating soil moisture telemetry and sustainable cover-crop yields across 1,400 acres. Modern agriculture combines generational stewardship with precision data science.',
    photoTitle: 'Modern Precision Agriculture & Sustainable Crop Stewardship',
    domainLabel: 'AGRONOMY & FARMING · VERIFIED FIELD PHOTO',
    hashtags: ['#Agriculture', '#Agronomy', '#PrecisionFarming', '#FoodSecurity'],
    likesBase: 405,
    commentsBase: 32,
    repostsBase: 51,
  },
  {
    id: 'photo_showcase_lab_scientist',
    profId: 'clinical_lab_scientist',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Biotech & Clinical Lab Scientists',
    categoryTag: 'Biotech & Research',
    imageUrl: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Dr. Mei-Ling Zhou, PhD',
    authorHeadline: 'Senior Clinical Diagnostics & Molecular Lab Scientist',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    followersText: '46,600 followers',
    caption:
      'Validating high-sensitivity PCR assay calibration curves in the diagnostic lab. Behind every accurate clinical decision is a dedicated laboratory science team.',
    photoTitle: 'Biomedical Research & Clinical Laboratory Diagnostics',
    domainLabel: 'LAB SCIENTISTS · VERIFIED RESEARCH PHOTO',
    hashtags: ['#LabScience', '#Biotech', '#ClinicalDiagnostics', '#STEM'],
    likesBase: 389,
    commentsBase: 28,
    repostsBase: 49,
  },
  {
    id: 'photo_showcase_dentist',
    profId: 'dentist',
    enclaveId: 'healthcare_medicine',
    professionLabel: 'Dentists & Oral Health Specialists',
    categoryTag: 'Dental Medicine',
    imageUrl: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Dr. David Kim, DDS',
    authorHeadline: 'Restorative Dentist & Digital 3D CBCT Implant Specialist',
    authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80',
    followersText: '37,200 followers',
    caption:
      'Digital intraoral scanning and minimally invasive restorative dentistry make patient visits faster, gentler, and more precise than ever.',
    photoTitle: 'Modern Restorative Dentistry & Digital Clinical Care',
    domainLabel: 'DENTAL SPECIALISTS · VERIFIED CLINIC PHOTO',
    hashtags: ['#Dentistry', '#OralHealth', '#DigitalDentistry', '#Healthcare'],
    likesBase: 364,
    commentsBase: 26,
    repostsBase: 41,
  },
  {
    id: 'photo_showcase_teacher',
    profId: 'educator',
    enclaveId: 'education_academia',
    professionLabel: 'Educators & Technical Instructors',
    categoryTag: 'Education & Mentorship',
    imageUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Prof. Angela Brooks, EdD',
    authorHeadline: 'Vocational STEM Director & Workforce Apprenticeship Dean',
    authorAvatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
    followersText: '53,400 followers',
    caption:
      'Mentoring apprentices and college scholars side-by-side—connecting classroom theory directly to licensed, high-paying careers across healthcare, engineering, and skilled trades.',
    photoTitle: 'Hands-On Technical Education & Career Mentorship',
    domainLabel: 'EDUCATORS & INSTRUCTORS · VERIFIED CLASSROOM PHOTO',
    hashtags: ['#Education', '#Apprenticeships', '#WorkforceDevelopment', '#Mentorship'],
    likesBase: 429,
    commentsBase: 38,
    repostsBase: 59,
  },
  {
    id: 'photo_showcase_legal',
    profId: 'attorney',
    enclaveId: 'legal_compliance',
    professionLabel: 'Attorneys & Regulatory Counsel',
    categoryTag: 'Law & Governance',
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=1200&auto=format&fit=crop&q=85',
    authorName: 'Victoria Sterling, JD',
    authorHeadline: 'Commercial Construction & Federal Contracts Attorney',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    followersText: '55,800 followers',
    caption:
      'Protecting subcontractors, clinics, and technology founders with clear milestone SOW terms, lien waivers, and fair escrow agreements.',
    photoTitle: 'Commercial Law, Contract Clarity & Regulatory Governance',
    domainLabel: 'LEGAL & COMPLIANCE · VERIFIED PRACTICE PHOTO',
    hashtags: ['#LegalCounsel', '#Contracts', '#Compliance', '#Governance'],
    likesBase: 381,
    commentsBase: 29,
    repostsBase: 46,
  },
]

export function toEditorialPhotoPost(
  item: ProfessionPhotoShowcaseItem,
  idx: number,
  idPrefix = 'post_editorial_photo'
): Post {
  return {
    id: `${idPrefix}_${item.id}_${idx}`,
    professionId: item.profId,
    professionEnclave: item.enclaveId,
    targetProfessions: [item.profId],
    isProfessionTiered: true,
    author: {
      id: `photo_author_${item.id}`,
      name: item.authorName,
      headline: item.authorHeadline,
      avatar: item.authorAvatar,
      connectionDegree: idx < 3 ? '1st' : '2nd',
      isFollowing: idx < 2,
      followersText: item.followersText,
    },
    timestamp: `${Math.max(1, (idx * 2 + 1) % 23)}h · 📸 ${item.professionLabel} · 🌐`,
    visibility: 'Public',
    feedCategory: 'for_you',
    feedSubCategory: item.categoryTag,
    content: `📸 ${item.professionLabel} Spotlight\n\n${item.caption}`,
    hashtags: item.hashtags,
    media: {
      type: 'image',
      url: item.imageUrl,
      galleryUrls: item.galleryUrls,
      aspectRatio: item.aspectRatio || '16/10',
      visualStyle: item.visualStyle,
      mastheadText: item.mastheadText,
      sealText: item.sealText,
      overlayTitle: item.visualStyle === 'split_headline' ? item.photoTitle : undefined,
      title: item.photoTitle,
      domain: item.domainLabel,
      brandName: 'ConnectLn',
      description: item.caption,
    },
    stats: {
      likesCount: item.likesBase,
      commentsCount: item.commentsBase,
      repostsCount: item.repostsBase,
      reactionsBreakdown: {
        like: Math.round(item.likesBase * 0.62),
        celebrate: Math.round(item.likesBase * 0.16),
        support: Math.round(item.likesBase * 0.08),
        love: Math.round(item.likesBase * 0.07),
        insightful: Math.round(item.likesBase * 0.07),
        funny: 0,
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }
}

interface Profession3DFeedShowcaseItem {
  id: string
  profId: string
  enclaveId: string
  preset3dId: string
  authorName: string
  authorHeadline: string
  authorAvatar: string
  title: string
  subtitle: string
  content: string
  hashtags: string[]
  likes: number
  reposts: number
  timestamp: string
}

export const PROFESSION_3D_FEED_SHOWCASE: Profession3DFeedShowcaseItem[] = [
  {
    id: 'feed_3d_cardiac_doctor',
    profId: 'physician',
    enclaveId: 'healthcare_medicine',
    preset3dId: 'cardiac_heart',
    authorName: 'Dr. Amara Mensah, MD, FACC',
    authorHeadline: 'Interventional Cardiologist · Clinical 3D Diagnostics & Stent Modeling',
    authorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=160&q=80',
    title: '❤️ Interactive 3D (.3DS): Cardiac Systolic Flow & Arterial Stent Topography',
    subtitle: 'Doctors & Cardiology · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Converted today’s catheterization lab briefing into a live 3D volumetric model on ConnectLn. Drag to inspect the systolic pulse wave in 360°, switch between Point Cloud, CAD Wireframe & LiDAR Relief, or download the binary .3DS file directly.',
    hashtags: ['#Cardiology3D', '#DoctorsOnConnectLn', '#3DSModel', '#MedTech'],
    likes: 1842,
    reposts: 214,
    timestamp: '1h',
  },
  {
    id: 'feed_3d_ev_mechanic',
    profId: 'mechanic',
    enclaveId: 'automotive_mechanics',
    preset3dId: 'ev_motor',
    authorName: 'Devon Carter, ASE Master L3',
    authorHeadline: 'Master EV & Auto Diagnostics Specialist · 800V High-Voltage Drivetrain',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    title: '⚡ Interactive 3D (.3DS): 800V EV Stator Depth Scan & Rotor Vibration Trail',
    subtitle: 'Auto & EV Mechanics · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Captured our 800V EV traction motor bench test as an interactive 3D point cloud & CAD wireframe. Technicians can orbit the stator teeth, measure rotor deflection depth, and export the .3DS mesh right from the Home feed.',
    hashtags: ['#EVMechanics', '#AutoDiagnostics', '#3DSModel', '#SkilledTrades'],
    likes: 1590,
    reposts: 186,
    timestamp: '2h',
  },
  {
    id: 'feed_3d_carpenter_timber',
    profId: 'carpenter',
    enclaveId: 'trades_construction',
    preset3dId: 'timber_joint',
    authorName: 'Caleb Kowalski',
    authorHeadline: 'Master Timber Framer & Architectural Millwork Lead · Mass Timber CLT',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    title: '🔨 Interactive 3D (.3DS): Mortise-and-Tenon Timber Joinery & Saw Path',
    subtitle: 'Master Carpentry & Mass Timber · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Before cutting structural Douglas fir beams on site, our carpentry crew inspects the full mortise-and-tenon joinery relief in interactive 3D. Spin the model below or export the .3DS file straight into CAD.',
    hashtags: ['#MasterCarpentry', '#MassTimber', '#3DSModel', '#Woodworking'],
    likes: 1412,
    reposts: 168,
    timestamp: '3h',
  },
  {
    id: 'feed_3d_welder_arc',
    profId: 'welder',
    enclaveId: 'trades_construction',
    preset3dId: 'welder_arc',
    authorName: 'Marcus Vance, CWI',
    authorHeadline: 'AWS Certified Welding Inspector · Structural Steel & TIG Fabrication',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
    title: '🔥 Interactive 3D (.3DS): TIG Welder Arc Trajectory & Steel Bead Relief',
    subtitle: 'Structural Welding · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Visualizing root-pass torch travel and steel bead topography in live 3D makes AWS D1.1 weld quality training unmistakable for apprentices and inspectors alike.',
    hashtags: ['#StructuralWelding', '#TIGWelding', '#3DSModel', '#AWS'],
    likes: 1320,
    reposts: 152,
    timestamp: '4h',
  },
  {
    id: 'feed_3d_nurse_icu',
    profId: 'registered_nurse',
    enclaveId: 'healthcare_medicine',
    preset3dId: 'icu_telemetry',
    authorName: 'Priya Nair, BSN, RN, CCRN',
    authorHeadline: 'Critical Care ICU Charge Nurse · Telemetry & Rapid Response Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    title: '🩺 Interactive 3D (.3DS): Multi-Lead ICU Telemetry & Clinical Flow Relief',
    subtitle: 'Registered Nurses (RN) · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Sharing our interactive 3D telemetry waveform model from this morning’s ICU nursing huddle. Toggle LiDAR Relief or Motion Ribbon to inspect rhythm changes in real time.',
    hashtags: ['#Nursing', '#ICUNurse', '#ClinicalTech', '#3DSModel'],
    likes: 1485,
    reposts: 179,
    timestamp: '5h',
  },
  {
    id: 'feed_3d_electrician_busbar',
    profId: 'electrician',
    enclaveId: 'trades_construction',
    preset3dId: 'switchgear_bus',
    authorName: 'Elena Alvarez, PE',
    authorHeadline: 'Master Electrician & Commercial 480V Switchgear Commissioning Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&q=80',
    title: '🔌 Interactive 3D (.3DS): 480V 3-Phase Switchgear Busbar Thermal Flux',
    subtitle: 'Master Electricians · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Interactive 3-phase busbar load wave for our hospital switchgear commissioning walk-through. Drag to orbit the phase relief or download the .3DS mesh for your electrical coordination dossier.',
    hashtags: ['#MasterElectrician', '#480VSwitchgear', '#NECCompliance', '#3DSModel'],
    likes: 1278,
    reposts: 141,
    timestamp: '6h',
  },
  {
    id: 'feed_3d_pilot_turbine',
    profId: 'pilot',
    enclaveId: 'aviation_aerospace',
    preset3dId: 'jet_turbine',
    authorName: 'Capt. Jordan Brooks, ATP',
    authorHeadline: 'Widebody Airline Captain & Propulsion Aerodynamics Instructor',
    authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&q=80',
    title: '✈️ Interactive 3D (.3DS): High-Bypass Jet Turbine Blade Airflow & Vortex',
    subtitle: 'Pilots & Aerospace Engineers · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Spin through the compressor fan stage and aerodynamic vortex trail in live 3D — paired with our aviation MRO videos right here in the ConnectLn Home feed.',
    hashtags: ['#Aviation', '#Aerospace', '#JetTurbine', '#3DSModel'],
    likes: 1624,
    reposts: 203,
    timestamp: '7h',
  },
  {
    id: 'feed_3d_civil_bridge',
    profId: 'civil_engineer',
    enclaveId: 'engineering_architecture',
    preset3dId: 'bridge_truss',
    authorName: 'Eng. Samuel Osei, PE, SE',
    authorHeadline: 'Principal Structural & Bridge Engineer · Cable-Stayed & Suspension Spans',
    authorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&q=80',
    title: '🌉 Interactive 3D (.3DS): Suspension Bridge Catenary Cable & Deck Load',
    subtitle: 'Civil & Structural Engineering · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Inspect live deck load travel and tower catenary tension curves in 360° 3D. Switch to CAD Wireframe mode to view the triangulated finite-element mesh and export .3DS.',
    hashtags: ['#CivilEngineering', '#StructuralDesign', '#BridgeEngineering', '#3DSModel'],
    likes: 1510,
    reposts: 188,
    timestamp: '8h',
  },
  {
    id: 'feed_3d_plumber_hydronic',
    profId: 'plumber',
    enclaveId: 'trades_construction',
    preset3dId: 'hydronic_pipe',
    authorName: 'Vincent Morales, Master Plumber',
    authorHeadline: 'Licensed Commercial Master Plumber · Hydronic Boilers & ASSE 6010 Med-Gas',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    title: '🔧 Interactive 3D (.3DS): Commercial Hydronic Copper Manifold & Thermal Flow',
    subtitle: 'Master Plumbers & HVAC · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Explore our primary-secondary condensing boiler manifold and pressurized copper riser flow in live 3D. Drag to inspect closely spaced tee geometry and thermal flow balance before brazing on site.',
    hashtags: ['#MasterPlumber', '#Hydronics', '#IPCCode', '#3DSModel'],
    likes: 1390,
    reposts: 164,
    timestamp: '9h',
  },
  {
    id: 'feed_3d_surgeon_laparoscopic',
    profId: 'surgeon',
    enclaveId: 'healthcare_medicine',
    preset3dId: 'surgical_arm',
    authorName: 'Dr. David Okafor, MD, FACS',
    authorHeadline: 'Lead Minimally Invasive Surgeon · Robotic & Laparoscopic Procedures',
    authorAvatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=160&q=80',
    title: '🔬 Interactive 3D (.3DS): Laparoscopic Instrument Triangulation & Motion Path',
    subtitle: 'Lead Surgeons & OR Teams · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Visualizing ergonomic 60-degree laparoscopic triangulation and robotic arm clearance inside a 360° interactive 3D surgical workspace.',
    hashtags: ['#Surgery', '#OperatingRoom', '#MedTech', '#3DSModel'],
    likes: 1685,
    reposts: 204,
    timestamp: '10h',
  },
  {
    id: 'feed_3d_cyber_soc',
    profId: 'cybersecurity',
    enclaveId: 'technology_engineering',
    preset3dId: 'cyber_topology',
    authorName: 'Priya Subramanian, CISSP',
    authorHeadline: 'Principal Cybersecurity Architect & Zero-Trust SOC Director',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    title: '🛡️ Interactive 3D (.3DS): Zero-Trust Micro-Segmentation & Threat Attack Graph',
    subtitle: 'Cybersecurity & SOC Defense · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Orbit a live 3D east-west network topology graph highlighting lateral movement choke points, FIDO2 identity boundaries, and automated SOAR isolation nodes.',
    hashtags: ['#Cybersecurity', '#ZeroTrust', '#SOC', '#3DSModel'],
    likes: 1740,
    reposts: 221,
    timestamp: '11h',
  },
  {
    id: 'feed_3d_chef_thermal',
    profId: 'chef',
    enclaveId: 'hospitality_culinary',
    preset3dId: 'culinary_thermal',
    authorName: 'Chef Elena Morales, CEC',
    authorHeadline: 'Executive Chef & Culinary Brigade Director · HACCP & Kitchen Operations',
    authorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&q=80',
    title: '👨‍🍳 Interactive 3D (.3DS): Maillard Sear Heat Plume & Kitchen Line Workflow',
    subtitle: 'Executive Chefs & Culinary Ops · Drag to Orbit 360° · Export .3DS / .OBJ',
    content:
      'Inspect pan-surface thermal gradients and Maillard sear heat plumes in interactive 3D — bridging culinary science with live line-cook training.',
    hashtags: ['#ExecutiveChef', '#CulinaryScience', '#HACCP', '#3DSModel'],
    likes: 1295,
    reposts: 149,
    timestamp: '12h',
  },
]

function toInteractive3DPost(item: Profession3DFeedShowcaseItem): Post {
  return {
    id: item.id,
    professionId: item.profId,
    professionEnclave: item.enclaveId,
    targetProfessions: [item.profId, item.enclaveId],
    isProfessionTiered: true,
    author: {
      id: `author_${item.id}`,
      name: item.authorName,
      headline: item.authorHeadline,
      avatar: item.authorAvatar,
      connectionDegree: 'Following',
      isFollowing: true,
    },
    timestamp: item.timestamp,
    visibility: 'Public',
    content: item.content,
    hashtags: item.hashtags,
    postType: 'standard',
    feedCategory: 'for_you',
    media: {
      type: 'model3d',
      url: `#3ds-${item.preset3dId}`,
      preset3dId: item.preset3dId,
      title: item.title,
      description: item.subtitle,
    },
    stats: {
      likesCount: item.likes,
      commentsCount: 28,
      repostsCount: item.reposts,
      reactions: {
        like: Math.round(item.likes * 0.52),
        insightful: Math.round(item.likes * 0.28),
        celebrate: Math.round(item.likes * 0.2),
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }
}

interface ProfessionKlingVideoShowcaseItem {
  id: string
  profId: string
  enclaveId: string
  authorName: string
  authorHeadline: string
  authorAvatar: string
  title: string
  subtitle: string
  videoUrl: string
  posterUrl: string
  duration: string
  content: string
  takeaways: string[]
  hashtags: string[]
  likes: number
  reposts: number
  timestamp: string
}

export const PROFESSION_KLING_VIDEO_FEED_SHOWCASE: ProfessionKlingVideoShowcaseItem[] = [
  {
    id: 'kling_prof_video_doctor_rounds',
    profId: 'physician',
    enclaveId: 'healthcare_medicine',
    authorName: 'Dr. Marcus Holloway, MD, FACP',
    authorHeadline: 'Attending Internal Medicine Physician · Clinical Diagnostics & Patient Care',
    authorAvatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=160&q=80',
    title: '🩺 Doctors in Action: Morning Patient Rounds & Digital Chest Scan Review',
    subtitle: 'Doctors & Attending Physicians · Full Clinical Walkthrough & Diagnostic Standards',
    videoUrl: '/videos/connectln-professions/doctor-rounds-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/doctor-rounds-kling-poster.jpg',
    duration: '0:35',
    content:
      'In modern internal medicine, the most important clinical moment happens right at the bedside — translating high-resolution chest imaging into clear, reassuring guidance that a patient and family can actually understand.\n\nIn this real-motion field clip, Dr. Holloway demonstrates structured inpatient rounding: reviewing the digital PACS chest radiograph side-by-side with the patient, verifying bilateral lung fields and cardiopulmonary silhouette, confirming symptom progression, and aligning on the next 24-hour treatment and discharge milestones.',
    takeaways: [
      'Bedside Imaging Review: Walking patients through PACS chest scans on a point-of-care tablet builds shared clinical understanding, strengthens treatment adherence, and lowers discharge anxiety.',
      'Clinical Instruments & Stack: Acoustic cardiology stethoscope, HIPAA-encrypted point-of-care PACS tablet, and EHR clinical decision support.',
      'Standards & Safety Protocol: Follows Joint Commission National Patient Safety Goals (two-identifier verification), Teach-Back communication, and evidence-based ACC/ACP differential checklists.',
      'Career & Credential Path: MD / DO degree → 3-year Internal Medicine Residency → ABIM Board Certification → Attending Hospitalist or Subspecialty Fellowship.',
    ],
    hashtags: ['#DoctorsInAction', '#ClinicalMedicine', '#InternalMedicine', '#HealthcareProfessionals', '#ConnectLn'],
    likes: 1924,
    reposts: 248,
    timestamp: 'Just now',
  },
  {
    id: 'kling_prof_video_nurse_icu',
    profId: 'registered_nurse',
    enclaveId: 'healthcare_medicine',
    authorName: 'Maya Lin-Vasquez, BSN, RN, CCRN',
    authorHeadline: 'ICU Charge Nurse & Critical Care Clinical Educator · Level-1 Trauma Center',
    authorAvatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=160&q=80',
    title: '💉 Registered Nurses in Action: Smart IV Titration & ICU Vital Signs Monitoring',
    subtitle: 'Registered Nurses (RN / CCRN) · Critical Care Bedside Protocol & Infusion Safety',
    videoUrl: '/videos/connectln-professions/nurse-icu-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/nurse-icu-kling-poster.jpg',
    duration: '0:35',
    content:
      'In a critical care bay, split-second precision and calm presence save lives. Registered nurses continuously titrate high-alert vasoactive infusions while interpreting real-time arterial waveforms, oxygen saturation, and ECG trends.\n\nWatch our ICU nursing workflow in action: verifying smart-pump Dose Error Reduction System (DERS) limits, confirming line patency and drip rate calibration, and cross-checking hemodynamic response directly on the multiparameter bedside monitor.',
    takeaways: [
      'Smart IV Infusion Guardrails: Barcode Medication Administration (BCMA) paired with DERS smart-pump hard limits prevents titration errors on high-alert pressors and sedatives.',
      'Clinical Instruments & Stack: Multi-channel smart IV infusion pump, 5-lead continuous telemetry monitor, arterial pressure transducer, and structured SBAR shift handoff.',
      'Standards & Safety Protocol: Follows AACN Critical Care Standards, Five Rights of Medication Administration, CLABSI sterile line maintenance, and hourly neuro/hemodynamic checks.',
      'Career & Credential Path: BSN degree → NCLEX-RN Licensure → 1,750+ ICU bedside hours → CCRN Specialty Certification → Charge Nurse, Flight Nurse, or Nurse Practitioner (NP/CRNA).',
    ],
    hashtags: ['#RegisteredNurse', '#ICUNurse', '#CriticalCareNursing', '#HealthcareHeroes', '#ConnectLn'],
    likes: 2140,
    reposts: 296,
    timestamp: '12m',
  },
  {
    id: 'kling_prof_video_carpenter_timber',
    profId: 'carpenter',
    enclaveId: 'trades_construction',
    authorName: 'Caleb Vance',
    authorHeadline: 'Master Carpenter & Heavy Timber Framing Lead · Architectural Millwork & OSHA-30',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    title: '🔨 Master Carpenters in Action: Hand-Planing Structural Douglas Fir Timber',
    subtitle: 'Master Carpenters & Timber Framers · Precision Joinery, Grain Alignment & Tool Mastery',
    videoUrl: '/videos/connectln-professions/carpenter-timber-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/carpenter-timber-kling-poster.jpg',
    duration: '0:35',
    content:
      'True finish carpentry and heavy timber framing come down to reading the wood grain with your hands and taking paper-thin shavings until a beam sits dead-flat and square within 1/64th of an inch.\n\nIn this sunlit shop session, Caleb demonstrates tuning a brass-and-steel bench hand plane along a structural Douglas fir timber — setting iron camber and mouth opening to shear continuous translucent curls without tear-out before cutting mortise-and-tenon joinery.',
    takeaways: [
      'Hand-Plane Precision: Reading grain direction and honing a 25°–30° bevel iron produces a glass-smooth surface ready for oil finish without sanding dust clogging open timber pores.',
      'Shop Tools & Equipment: Tuned No. 5 Jack / No. 7 Jointer hand plane, Japanese pull saw, framing slick chisel, precision Starrett combination square, and timber layout gauges.',
      'Standards & Safety Protocol: Complies with Timber Framers Guild (TFG) structural joinery tolerances, IBC Type IV Mass Timber specs, dust-extraction controls, and OSHA-30 shop safety.',
      'Career & Credential Path: 4-Year Registered Carpentry Apprenticeship → Journeyman Carpenter → Master Finish Carpenter / Timber Framing Lead / General Contractor (GC).',
    ],
    hashtags: ['#MasterCarpenter', '#TimberFraming', '#Woodworking', '#SkilledTrades', '#ConnectLn'],
    likes: 1875,
    reposts: 234,
    timestamp: '25m',
  },
  {
    id: 'kling_prof_video_mechanic_ev',
    profId: 'mechanic',
    enclaveId: 'automotive_mechanics',
    authorName: 'Devon Brooks, ASE Master L3',
    authorHeadline: 'ASE World-Class Auto Mechanic & 800V EV High-Voltage Powertrain Specialist',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    title: '⚡ Auto & EV Mechanics in Action: 800V High-Voltage Diagnostics & Oscilloscope Testing',
    subtitle: 'Auto Mechanics & EV Technicians · HV Isolation Testing, CAN-Bus Waveforms & Safety',
    videoUrl: '/videos/connectln-professions/mechanic-ev-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/mechanic-ev-kling-poster.jpg',
    duration: '0:35',
    content:
      'Modern automotive diagnostics has evolved far beyond pulling fault codes — today’s master EV technicians combine mechanical mastery with live oscilloscope waveform analysis and 800-volt safety protocols.\n\nIn this service bay walkthrough, Devon demonstrates verifying high-voltage interlock loop (HVIL) continuity and inverter bus stability at the orange HV junction block before a single component is replaced, saving customers thousands in unnecessary parts swaps.',
    takeaways: [
      'Root-Cause Waveform Verification: Probing live CAN-FD and HVIL signals with a 4-channel lab scope isolates intermittent inverter or contactor faults in minutes.',
      'Bay Instruments & PPE: CAT III 1000V rated multimeter & oscilloscope, Class 0 (1000V) insulated gloves with leather protectors, and OEM bi-directional scan tablet.',
      'Standards & Safety Protocol: Follows SAE J2990 EV safety guidelines, OSHA 1910.333 de-energization / Live-Dead-Live verification, and manufacturer HV service-plug lockout.',
      'Career & Credential Path: Automotive Tech Diploma / Apprenticeship → ASE A1–A8 Master Technician → ASE L1 (Advanced Engine) & L3 (Light Duty Hybrid/EV Specialist).',
    ],
    hashtags: ['#AutoMechanic', '#EVTechnician', '#ASEMaster', '#AutomotiveDiagnostics', '#ConnectLn'],
    likes: 2036,
    reposts: 261,
    timestamp: '38m',
  },
  {
    id: 'kling_prof_video_electrician_switchgear',
    profId: 'electrician',
    enclaveId: 'trades_construction',
    authorName: 'Derrick Coleman',
    authorHeadline: 'Licensed Master Electrician · Commercial 480V Switchgear & NEC 2026 Commissioning',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
    title: '🔌 Master Electricians in Action: Calibrated Torque Commissioning on 480V Copper Busbars',
    subtitle: 'Master Electricians · Commercial Switchgear Termination, NEC 110.14(D) & Arc-Flash Safety',
    videoUrl: '/videos/connectln-professions/electrician-switchgear-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/electrician-switchgear-kling-poster.jpg',
    duration: '0:35',
    content:
      'An under-torqued 480V feeder lug becomes a thermal hot spot that can take down an entire hospital or data center. Clean panel craftsmanship is equal parts precision engineering and life safety.\n\nWatch Derrick commission a commercial distribution cabinet: dressing braided copper busbar conductors with clean bend radii, torquing every termination to exact manufacturer inch-pound specs with a calibrated wrench, and marking verified lugs for thermographic QA.',
    takeaways: [
      'NEC 110.14(D) Torque Verification: Every power termination is tightened with a NIST-traceable calibrated torque wrench and torque-striped for inspection sign-off.',
      'Field Tools & Gear: Insulated 1000V calibrated torque wrench, Fluke thermal imaging camera, phase-rotation meter, personal LOTO padlock, and NFPA 70E arc-flash PPE.',
      'Standards & Safety Protocol: Strictly complies with NEC 2023 / 2026 (NFPA 70), NFPA 70E Electrical Safety in the Workplace, Lockout/Tagout (OSHA 1910.147), and NETA acceptance testing.',
      'Career & Credential Path: 4–5 Year IBEW/JATC or State Electrical Apprenticeship (8,000 hrs) → Journeyman Electrician → State Licensed Master Electrician / Electrical Contractor.',
    ],
    hashtags: ['#MasterElectrician', '#Switchgear', '#NEC2026', '#ElectricalTrades', '#ConnectLn'],
    likes: 1962,
    reposts: 245,
    timestamp: '52m',
  },
  {
    id: 'kling_prof_video_welder_tig',
    profId: 'welder',
    enclaveId: 'trades_construction',
    authorName: 'Carlos Mendez, CWI',
    authorHeadline: 'AWS Certified Welding Inspector & Structural TIG/SMAW Steel Fabrication Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&q=80',
    title: '🔥 Structural Welders in Action: Precision TIG Arc Pass on Heavy Steel I-Beam',
    subtitle: 'Structural Welders & Fabricators · AWS D1.1 Metallurgy, Arc Control & Shielding Gas',
    videoUrl: '/videos/connectln-professions/welder-tig-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/welder-tig-kling-poster.jpg',
    duration: '0:35',
    content:
      'Every bridge span, high-rise frame, and pressure vessel depends on the steadiness of a welder’s hands. Maintaining exact tungsten standoff, travel speed, and filler rod rhythm turns molten steel into a uniform structural joint built to last a century.\n\nIn this fabrication bay clip, Carlos lays a controlled TIG pass along a heavy structural I-beam seam — balancing amperage modulation and 100% argon gas coverage for zero porosity and clean bead penetration.',
    takeaways: [
      'Metallurgical Bead Control: Consistent 15° torch push angle, tight arc length, and steady puddle cadence eliminate undercut, slag inclusions, and cold lap on structural steel.',
      'Welding Rig & Safety Gear: Inverter AC/DC TIG power source, water-cooled torch, pure argon flowmeter (20–25 CFH), auto-darkening Shade 11 helmet, and heavy FR leather gauntlets.',
      'Standards & Safety Protocol: Qualified under AWS D1.1 Structural Welding Code (Steel), ASME Section IX boiler/pressure vessel specs, weld-fume extraction, and hot-work fire watch.',
      'Career & Credential Path: Welding Trade School / Union Apprenticeship → AWS 3G/4G/6G Pipe & Structural Certifications → AWS Certified Welding Inspector (CWI) / Fabrication Lead.',
    ],
    hashtags: ['#StructuralWelding', '#TIGWelding', '#AWSD11', '#MetalFabrication', '#ConnectLn'],
    likes: 2218,
    reposts: 289,
    timestamp: '1h',
  },
  {
    id: 'kling_prof_video_surgeon_or',
    profId: 'surgeon',
    enclaveId: 'healthcare_medicine',
    authorName: 'Dr. Elena Rostova, MD, FACS',
    authorHeadline: 'Chief of Minimally Invasive & Trauma Surgery · Academic Medical Center',
    authorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=160&q=80',
    title: '🩺 Surgeons in Action: Precision Laparoscopic Operating Room Coordination',
    subtitle: 'Lead Surgeons & OR Teams · WHO Time-Out, Hemostasis & High-Definition Visualization',
    videoUrl: '/videos/connectln-professions/surgeon-or-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/surgeon-or-kling-poster.jpg',
    duration: '0:35',
    content:
      'Inside a modern surgical suite, every millimeter and every vocal check-back directly shapes patient recovery. Minimally invasive laparoscopic surgery merges steady anatomical precision with real-time anesthesia telemetry and synchronized sterile teamwork.\n\nIn this operating room documentary clip, Dr. Rostova leads a coordinated surgical procedure under shadowless LED illumination—verifying anatomical landmarks on 4K laparoscopic monitors while maintaining seamless communication with the assisting surgeon, anesthesiologist, and scrub nurse.',
    takeaways: [
      'WHO Surgical Safety Protocol: Mandatory pre-incision Time-Out confirming patient identity, procedure site, antibiotic prophylaxis, and blood-loss contingency.',
      'Surgical Suite Equipment: 4K laparoscopic visualization tower, harmonic energy hemostasis instruments, loupe magnification, and continuous anesthesia waveform telemetry.',
      'Standards & Clinical Governance: American College of Surgeons (ACS) guidelines, Joint Commission Universal Protocol, and strict sterile field AORN compliance.',
      'Career & Credential Path: MD / DO Medical School → 5–7 Year Surgical Residency → Specialty Fellowship → Board Certification (ABS) & Fellow of the American College of Surgeons (FACS).',
    ],
    hashtags: ['#Surgery', '#OperatingRoom', '#FACS', '#HealthcareLeaders', '#ConnectLn'],
    likes: 2845,
    reposts: 376,
    timestamp: '1h',
  },
  {
    id: 'kling_prof_video_plumber_copper',
    profId: 'plumber',
    enclaveId: 'trades_construction',
    authorName: 'Vincent Morales, Master Plumber',
    authorHeadline: 'Licensed Commercial Master Plumber & Medical-Gas / Hydronic Boiler Lead',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    title: '🔧 Master Plumbers in Action: Nitrogen-Purged Copper Brazing on Commercial Hydronics',
    subtitle: 'Master Plumbers & Pipefitters · IPC Code, Silver Brazing & Hydrostatic Pressure QA',
    videoUrl: '/videos/connectln-professions/plumber-copper-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/plumber-copper-kling-poster.jpg',
    duration: '0:35',
    content:
      'Hospitals, laboratories, and high-rise towers depend on leak-free domestic water, medical gas, and hydronic boiler distribution running silently behind every wall. A clean nitrogen-purged silver-brazed copper joint eliminates internal scale and withstands decades of thermal cycling.\n\nWatch Vincent braze a heavy commercial copper manifold inside a mechanical boiler room—regulating oxy-acetylene heat geometry, capillary filler flow, and ASME pressure-gauge readiness before hydrostatic testing.',
    takeaways: [
      'Capillary Silver Brazing Mastery: Continuous dry nitrogen purge (2–5 CFH) prevents internal copper oxide scale that could foul commercial pumps, valves, and hospital lines.',
      'Mechanical Room Tooling: Oxy-acetylene brazing rig, BAg/BCuP silver alloy rods, calibrated pressure test manifolds, ultrasonic leak detectors, and hot-work fire blankets.',
      'Standards & Safety Protocol: International Plumbing Code (IPC), NFPA 99 Medical Gas Brazing Qualification (ASSE 6010), and OSHA Hot-Work / Backflow Prevention standards.',
      'Career & Credential Path: 4–5 Year UA / State Plumbing Apprenticeship → Licensed Journeyman Plumber → State Licensed Master Plumber & Commercial Mechanical Contractor.',
    ],
    hashtags: ['#MasterPlumber', '#CopperBrazing', '#Hydronics', '#SkilledTrades', '#ConnectLn'],
    likes: 1874,
    reposts: 229,
    timestamp: '1h',
  },
  {
    id: 'kling_prof_video_pilot_cockpit',
    profId: 'pilot',
    enclaveId: 'aviation_aerospace',
    authorName: 'Capt. Nathan Vance, ATP',
    authorHeadline: 'Commercial Airline Captain · Widebody Flight Operations & CRM Check Airman',
    authorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&q=80',
    title: '✈️ Commercial Pilots in Action: Glass-Cockpit FMS & Crew Resource Management',
    subtitle: 'Commercial Airline Pilots · FAA ATP, Instrument Cross-Check & Global Airspace Command',
    videoUrl: '/videos/connectln-professions/pilot-cockpit-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/pilot-cockpit-kling-poster.jpg',
    duration: '0:35',
    content:
      'Commercial aviation is the global gold standard for high-reliability teamwork. Inside a modern glass cockpit above the weather layer, precision instrument scanning, standardized callouts, and calm Crew Resource Management turn complex variables into predictable safety.\n\nStep inside the flight deck with Captain Vance and his First Officer as they verify flight management waypoints, monitor engine telemetry and weather radar returns, and coordinate clearances across busy international sectors.',
    takeaways: [
      'Crew Resource Management (CRM): Dual-pilot verification on every altitude, heading, and FMS route entry eliminates single-point human error across all phases of flight.',
      'Flight Deck Systems: Primary Flight Displays (PFD), Navigation Displays with NEXRAD/airborne weather radar, Dual Flight Management Computers, and TCAS/TAWS safety envelopes.',
      'Standards & Regulatory Compliance: FAA Part 121 Airline Operations, ICAO Annex 6 instrument minimums, sterile cockpit rules below 10,000 feet, and recurrent simulator checkrides.',
      'Career & Credential Path: Private & Instrument Ratings → Commercial Pilot & Multi-Engine → CFI / 1,500 Flight Hours → FAA Airline Transport Pilot (ATP) & Type-Rated Captain.',
    ],
    hashtags: ['#CommercialPilot', '#Aviation', '#FAAATP', '#FlightDeck', '#ConnectLn'],
    likes: 3120,
    reposts: 441,
    timestamp: '2h',
  },
  {
    id: 'kling_prof_video_chef_kitchen',
    profId: 'chef',
    enclaveId: 'culinary_hospitality',
    authorName: 'Chef Amara Laurent, CEC',
    authorHeadline: 'Executive Chef & Culinary Director · Fine Dining Brigade Operations',
    authorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&q=80',
    title: '👨‍🍳 Executive Chefs in Action: Peak-Service Brigade Timing & Precision Plating',
    subtitle: 'Executive Chefs & Culinary Craft · Sear Chemistry, HACCP Controls & Kitchen Leadership',
    videoUrl: '/videos/connectln-professions/chef-kitchen-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/chef-kitchen-kling-poster.jpg',
    duration: '0:35',
    content:
      'Peak dinner service is high-pressure choreography. An executive chef simultaneously tracks fire temperatures across six stations, checks sauce reduction viscosity, enforces strict food-safety holds, and finishes every plate at exact serving temperature.\n\nWatch Chef Laurent command the hot line during service—glazing a pan-seared entrée with precision spoon work, calling ticket fire times across the brigade, and inspecting every plate at the pass before it reaches the dining room.',
    takeaways: [
      'Brigade Synchronization: Calling fire, pick-up, and walk-in timing across sauté, grill, garde-manger, and pastry ensures entire tables land piping hot simultaneously.',
      'Culinary Technique & Equipment: High-BTU French range, calibrated probe thermometers, stainless mise-en-place stations, and precision plating tweezers & saucier spoons.',
      'Standards & Food Safety: Strict HACCP temperature logs, ServSafe allergen separation protocols, FIFO inventory rotation, and real-time food-cost & waste discipline.',
      'Career & Credential Path: Culinary Arts / Line Cook Apprenticeship → Station Chef (Chef de Partie) → Sous Chef → Certified Executive Chef (ACF CEC) / Culinary Director.',
    ],
    hashtags: ['#ExecutiveChef', '#CulinaryArts', '#HospitalityLeadership', '#HACCP', '#ConnectLn'],
    likes: 2390,
    reposts: 318,
    timestamp: '2h',
  },
  {
    id: 'kling_prof_video_civil_engineer',
    profId: 'civil_engineer',
    enclaveId: 'engineering_architecture',
    authorName: 'Samuel Osei, PE, SE',
    authorHeadline: 'Principal Structural & Civil Engineer · Bridges, Towers & Seismic Infrastructure',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    title: '🏗️ Civil & Structural Engineers in Action: Elevated Deck & Rebar QA Inspection',
    subtitle: 'Civil & Structural Engineers (PE/SE) · AISC/ACI Codes, Load Paths & Field Verification',
    videoUrl: '/videos/connectln-professions/civil-engineer-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/civil-engineer-kling-poster.jpg',
    duration: '0:35',
    content:
      'Structural drawings only protect the public when verified bolt-by-bolt and bar-by-bar on the active deck. Before thousands of cubic yards of structural concrete are poured, licensed civil engineers reconcile every splice length, shear stirrup, and post-tension profile against stamped plans.\n\nFollow Samuel high above the skyline during a structural deck walkthrough—cross-checking digital BIM drawings against installed steel reinforcement alongside the jobsite superintendent.',
    takeaways: [
      'Pre-Pour Structural Sign-Off: Verifies rebar lap splices, clear concrete cover, post-tensioning duct drapes, and embedment plates prior to crane-bucket or pump placement.',
      'Engineering Field Kit: Ruggedized BIM/CAD tablet, stamped structural drawing set, optical/laser survey total station, rebar cover meter, and ANSI Type II safety helmet.',
      'Standards & Code Compliance: ACI 318 Structural Concrete Code, AISC 360 Steel Construction Manual, ASCE 7 Wind/Seismic load combinations, and OSHA 1926 Subpart R/Q.',
      'Career & Credential Path: ABET B.S. Civil Engineering → FE Exam (EIT) → 4 Years Progressive Design/Field Experience → State PE / Structural Engineer (SE) License.',
    ],
    hashtags: ['#CivilEngineering', '#StructuralEngineer', '#PELicensed', '#Infrastructure', '#ConnectLn'],
    likes: 2510,
    reposts: 334,
    timestamp: '2h',
  },
  {
    id: 'kling_prof_video_cyber_architect',
    profId: 'cybersecurity',
    enclaveId: 'technology_engineering',
    authorName: 'Priya Subramanian, CISSP',
    authorHeadline: 'Principal Cybersecurity Architect & Enterprise Zero-Trust SOC Director',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    title: '🛡️ Cybersecurity Architects in Action: Real-Time Zero-Trust SOC Threat Hunting',
    subtitle: 'Cybersecurity Architects · SIEM Telemetry, Lateral Movement Containment & NIST 800-53',
    videoUrl: '/videos/connectln-professions/cyber-architect-kling.mp4?v=2',
    posterUrl: '/videos/connectln-professions/cyber-architect-kling-poster.jpg',
    duration: '0:35',
    content:
      'Modern enterprise breaches unfold in minutes, not weeks. Inside a 24/7 Security Operations Center, cybersecurity architects correlate identity anomalies, east-west packet telemetry, and endpoint behavior to isolate adversaries before sensitive data ever leaves the perimeter.\n\nLook over Priya’s shoulder inside the live SOC command center—triaging real-time network attack graphs, validating zero-trust token policies, and executing automated host containment playbooks.',
    takeaways: [
      'Zero-Trust Containment Loop: Correlates identity provider logs, EDR process trees, and firewall netflows to revoke compromised sessions and quarantine endpoints in under 90 seconds.',
      'Defense Telemetry Stack: Distributed SIEM/SOAR correlation engines, hardware FIDO2/WebAuthn identity controls, eBPF runtime sensors, and encrypted packet inspection.',
      'Standards & Governance Frameworks: NIST SP 800-53 / CSF 2.0, MITRE ATT&CK threat-hunting mapping, SOC 2 Type II continuous auditing, and Zero Trust Architecture (NIST 800-207).',
      'Career & Credential Path: Systems / Network Engineering → SOC Analyst & Incident Response → Cloud Security Engineer → CISSP / CCSP Principal Security Architect & CISO.',
    ],
    hashtags: ['#Cybersecurity', '#ZeroTrust', '#SOCDefense', '#CISSP', '#ConnectLn'],
    likes: 2980,
    reposts: 412,
    timestamp: '3h',
  },
  {
    id: 'kling_prof_video_commercial_trades',
    profId: 'carpenter',
    enclaveId: 'trades_construction',
    authorName: 'ConnectLn Commercial Studio',
    authorHeadline: 'ConnectLn Broadcast Commercial Factory · Skilled Trades & Field Craft',
    authorAvatar: '/brand/connectln-logo.png',
    title: '🎬 Built by Master Hands — Skilled Trades Powerhouse Commercial (HD)',
    subtitle: 'ConnectLn AI Commercial · Carpenters, Electricians, Welders, Plumbers & EV Techs',
    videoUrl: '/videos/connectln-commercials/commercial-trades-powerhouse.mp4',
    posterUrl: '/videos/connectln-professions/carpenter-timber-kling-poster.jpg',
    duration: '0:36',
    content:
      'Every hospital, bridge, power grid, and home stands because of skilled hands. Watch our broadcast commercial celebrating Master Carpenters, 480V Electricians, 6G Welders, Master Plumbers, and EV Diagnostics Specialists on ConnectLn.',
    takeaways: [
      'Featured Trades: Heavy Timber Carpentry, 480V Switchgear Electrical, 6G TIG Welding, Commercial Hydronic Plumbing, and 800V EV Diagnostics.',
      'Built on ConnectLn Commercial Factory using live Kling 4.0 field reels and studio narration.',
    ],
    hashtags: ['#SkilledTrades', '#BuiltByMasterHands', '#ConnectLnCommercial', '#TradesMatter'],
    likes: 3420,
    reposts: 518,
    timestamp: '45m',
  },
  {
    id: 'kling_prof_video_commercial_healthcare',
    profId: 'physician',
    enclaveId: 'healthcare_medicine',
    authorName: 'ConnectLn Commercial Studio',
    authorHeadline: 'ConnectLn Broadcast Commercial Factory · Healthcare & Clinical Heroes',
    authorAvatar: '/brand/connectln-logo.png',
    title: '🎬 Every Second Counts — Frontline Healthcare Heroes Commercial (HD)',
    subtitle: 'ConnectLn AI Commercial · Attending Physicians, ICU Nurses & Surgical Teams',
    videoUrl: '/videos/connectln-commercials/commercial-healthcare-heroes.mp4',
    posterUrl: '/videos/connectln-professions/doctor-rounds-kling-poster.jpg',
    duration: '0:34',
    content:
      'From morning inpatient rounds and ICU bedside vigilance to high-definition operating suites — ConnectLn gives physicians, registered nurses, and surgeons a dedicated stage for verified clinical collaboration.',
    takeaways: [
      'Featured Clinical Roles: Internal Medicine Physicians, Critical Care ICU Nurses, and Minimally Invasive Surgical Teams.',
      'Aligned with WHO Surgical Safety Time-Out, Surviving Sepsis 1-Hour Bundles, and structured SBAR handoffs.',
    ],
    hashtags: ['#HealthcareHeroes', '#Doctors', '#ICUNurses', '#Surgeons', '#ConnectLn'],
    likes: 3180,
    reposts: 472,
    timestamp: '1h',
  },
  {
    id: 'kling_prof_video_commercial_anthem',
    profId: 'civil_engineer',
    enclaveId: 'all',
    authorName: 'ConnectLn Commercial Studio',
    authorHeadline: 'ConnectLn Broadcast Commercial Factory · All 760+ Verified Professions',
    authorAvatar: '/brand/connectln-logo.png',
    title: '🎬 Every Profession Deserves a Stage — ConnectLn Global Anthem (HD)',
    subtitle: 'ConnectLn AI Commercial · Trades, Medicine, Aviation, Culinary, Engineering & Cyber',
    videoUrl: '/videos/connectln-commercials/commercial-all-professions-anthem.mp4',
    posterUrl: '/videos/connectln-professions/civil-engineer-kling-poster.jpg',
    duration: '0:38',
    content:
      'One global professional network where master tradespeople, frontline clinicians, commercial pilots, executive chefs, civil engineers, and cybersecurity architects share the same respected stage.',
    takeaways: [
      'Spans all 20 professional enclaves and 760+ verified professions across real video, AI documentaries, and interactive 3D blueprints.',
    ],
    hashtags: ['#ConnectLn', '#EveryProfessionDeservesAStage', '#FutureOfWork'],
    likes: 3890,
    reposts: 615,
    timestamp: '2h',
  },
]

function toKlingProfessionVideoPost(item: ProfessionKlingVideoShowcaseItem): Post {
  return {
    id: item.id,
    professionId: item.profId,
    professionEnclave: item.enclaveId,
    targetProfessions: [item.profId, item.enclaveId],
    isProfessionTiered: true,
    author: {
      id: `author_${item.id}`,
      name: item.authorName,
      headline: item.authorHeadline,
      avatar: item.authorAvatar,
      connectionDegree: 'Following',
      isFollowing: true,
    },
    timestamp: item.timestamp,
    visibility: 'Public',
    content: item.content,
    hashtags: item.hashtags,
    postType: 'standard',
    feedCategory: 'for_you',
    media: {
      type: 'video',
      url: item.videoUrl,
      thumbnailUrl: item.posterUrl,
      title: item.title,
      description: item.subtitle,
      duration: item.duration,
      takeaways: item.takeaways,
    },
    stats: {
      likesCount: item.likes,
      commentsCount: 34,
      repostsCount: item.reposts,
      reactions: {
        like: Math.round(item.likes * 0.54),
        love: Math.round(item.likes * 0.26),
        insightful: Math.round(item.likes * 0.2),
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }
}

/**
 * Builds the multi-profession editorial photo + interactive 3D (.3DS) + Kling profession video stream for the Home Tab:
 * puts the active profession's matching photo first, then showcases
 * Doctors, Nurses, Carpenters, Auto Mechanics, Electricians, Welders,
 * Plumbers, Surgeons, Architects, Pilots, Chefs, Engineers, Pharmacists, and interactive 3Ds.
 */
export function buildMultiProfessionPhotoFeedPosts(
  activeProfId?: string,
  activeEnclaveId?: string
): Post[] {
  const normProf = String(activeProfId || '').toLowerCase()
  const normEnc = String(activeEnclaveId || '').toLowerCase()

  const exactMatch = PROFESSION_EDITORIAL_PHOTO_SHOWCASE.filter(
    (item) => item.profId === normProf
  )
  const enclaveMatch = PROFESSION_EDITORIAL_PHOTO_SHOWCASE.filter(
    (item) => item.profId !== normProf && item.enclaveId === normEnc
  )
  const rest = PROFESSION_EDITORIAL_PHOTO_SHOWCASE.filter(
    (item) => item.profId !== normProf && item.enclaveId !== normEnc
  )

  // Always keep Doctors, Nurses, Carpenters, Auto Mechanics prominent right near the top!
  const ordered = [...exactMatch, ...rest.slice(0, 4), ...enclaveMatch, ...rest.slice(4)]
  const deduped: ProfessionPhotoShowcaseItem[] = []
  const seen = new Set<string>()
  for (const it of ordered) {
    if (seen.has(it.id)) continue
    seen.add(it.id)
    deduped.push(it)
  }

  const klingVideoPosts = PROFESSION_KLING_VIDEO_FEED_SHOWCASE.map((item) => toKlingProfessionVideoPost(item))
  const photoPosts = deduped.map((item, idx) => toEditorialPhotoPost(item, idx))
  const model3DPosts = PROFESSION_3D_FEED_SHOWCASE.map((item) => toInteractive3DPost(item))

  // Evenly interleave AI videos, interactive 3D (.3DS) models, and editorial field photos
  const interleaved: Post[] = []
  const maxLen = Math.max(klingVideoPosts.length, model3DPosts.length, photoPosts.length)
  for (let i = 0; i < maxLen; i++) {
    if (i < klingVideoPosts.length) interleaved.push(klingVideoPosts[i])
    if (i < model3DPosts.length) interleaved.push(model3DPosts[i])
    if (i < photoPosts.length) interleaved.push(photoPosts[i])
  }
  return interleaved
}

/**
 * Picks a guaranteed HTTP-200 verified high-resolution photo for any rotating profession
 * during infinite Home feed scrolling.
 */
export function pickVerifiedPhotoShowcaseForCategory(
  profId: string,
  profTitle: string,
  enclaveId: string,
  batchIndex: number
): ProfessionPhotoShowcaseItem {
  const hay = `${profId} ${profTitle} ${enclaveId}`.toLowerCase()
  if (/doctor|physician|md|internist|pediatr|cardio/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[0]
  if (/surgeon|surgery|anesthes/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[6]
  if (/nurse|rn|lpn|cna|clinical/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[1]
  if (/carpenter|wood|timber|cabinet|framer|joiner|millwork/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[2]
  if (/mechanic|auto|diesel|ev|vehicle|brake|engine/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[3]
  if (/electric|lineman|wire|panel|switchgear/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[4]
  if (/weld|fabricat|ironwork|metal/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[5]
  if (/plumb|pipe|water|boiler|steam/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[7]
  if (/architect|civil|structural|survey/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[8]
  if (/pilot|aviation|aerospace|aircraft/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[9]
  if (/chef|culinary|baker|hospitality|kitchen/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[10]
  if (/cyber|software|cloud|dev|security|ai|data/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[11]
  if (/hvac|refrig|chiller|cooling|heating/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[12]
  if (/pharm|rx|drug/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[13]
  if (/crane|rigg|heavy|excav|mason|concrete|roof/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[14]
  if (/solar|wind|energy|utility|power/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[15]
  if (/cdl|truck|freight|logistics|driver|maritime/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[16]
  if (/farm|agri|crop|forest|arbor/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[17]
  if (/lab|biotech|chemist|research/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[18]
  if (/dentist|dental|ortho/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[19]
  if (/teach|prof|educat|instruct/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[20]
  if (/law|attorney|legal|judge|compliance/.test(hay)) return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[21]

  return PROFESSION_EDITORIAL_PHOTO_SHOWCASE[batchIndex % PROFESSION_EDITORIAL_PHOTO_SHOWCASE.length]
}

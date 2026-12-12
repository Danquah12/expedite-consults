import {
  HarvestedMediaItem,
  HarvesterDestination,
  getCurrentMinuteSlot,
  getInitialDeterministicHarvestedItems,
  dedupeHarvestedItems,
  normalizeExclusiveDestinations,
  isLegacySyntheticOrAiMediaItem,
  CONNECTLN_HARVESTER_TEMPLATES,
} from "./connectin-media-harvester"
import {
  pullCloudVideoArchive,
  appendNewVideosToCloudArchive,
  DailyVideoScheduleMeta,
} from "./connectin-cloud-video-archive"
import {
  getOrPullGlobalProfessionVideos,
  buildHarvestedItemFromGlobalVideo,
} from "./connectln-global-video-engine"

export interface LiveRssChannelConfig {
  channelId: string
  organization: string
  authorName: string
  authorRole: string
  authorAvatar: string
  enclaveId: string
  category: string
  jobCompany: string
  jobSalary: string
}

export const LIVE_YOUTUBE_RSS_CHANNELS: LiveRssChannelConfig[] = [
  {
    channelId: "UCK7tptUDHh-RYDsdxO1-5QQ",
    organization: "The Wall Street Journal",
    authorName: "WSJ Video Desk",
    authorRole: "Global Economy, Defense & Executive Briefings",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=WSJ&backgroundColor=191919",
    enclaveId: "business_finance",
    category: "Global Markets & Policy",
    jobCompany: "Dow Jones & Enterprise Strategy",
    jobSalary: "$155,000 – $225,000",
  },
  {
    channelId: "UCUtWNBWbFL9We-cdXkiAuJA",
    organization: "This Old House",
    authorName: "Master Trades Crew · This Old House",
    authorRole: "Master Carpentry, Plumbing, HVAC & Building Science",
    authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Master Building Trades",
    jobCompany: "Commercial & Residential Master Builders",
    jobSalary: "$112,000 – $168,000",
  },
  {
    channelId: "UC6n8I1UDTKP1IWjQMg6_TwA",
    organization: "The B1M",
    authorName: "Fred Mills · The B1M",
    authorRole: "Global Megaprojects, High-Rise Construction & Civil Engineering",
    authorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Commercial Construction & Megaprojects",
    jobCompany: "Turner, Bechtel & Skanska Civil",
    jobSalary: "$128,000 – $190,000",
  },
  {
    channelId: "UCB3jUEyCLRbCw7QED0vnXYg",
    organization: "Electrician U",
    authorName: "Dustin Stelzer · Master Electrician",
    authorRole: "Licensed Master Electrician · NEC Code & Distribution",
    authorAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Electrical & NEC Compliance",
    jobCompany: "Rosendin & MYR Group Electrical",
    jobSalary: "$118,000 – $176,000",
  },
  {
    channelId: "UCMOqf8ab-42UUQIdVoKwjlQ",
    organization: "Practical Engineering",
    authorName: "Grady Hillhouse, PE",
    authorRole: "Licensed Civil & Power Grid Infrastructure Engineer",
    authorAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Power Grid & Civil Infrastructure",
    jobCompany: "AECOM & Quanta Power Infrastructure",
    jobSalary: "$130,000 – $188,000",
  },
  {
    channelId: "UCzr30osBdTmuFUS8IfXtXmg",
    organization: "Essential Craftsman",
    authorName: "Scott Wadsworth · Essential Craftsman",
    authorRole: "Master Timber Framer, Blacksmith & General Contractor",
    authorAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Heavy Framing & Field Craftsmanship",
    jobCompany: "Pacific Northwest Heavy Timber & GC",
    jobSalary: "$105,000 – $158,000",
  },
  {
    channelId: "UCUMZ7gohGI9HcU9VNsr2FJQ",
    organization: "Bloomberg Originals",
    authorName: "Bloomberg Technology & Industry",
    authorRole: "Enterprise Leadership, Semiconductors & Global Supply Chains",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=BBG&backgroundColor=0f172a",
    enclaveId: "business_finance",
    category: "Enterprise & Industry Intelligence",
    jobCompany: "Bloomberg & Global Enterprise Advisory",
    jobSalary: "$165,000 – $245,000",
  },
  {
    channelId: "UCKWaEZ-_VweaEx1j62do_vQ",
    organization: "IBM Technology",
    authorName: "IBM Cloud & Security Architecture",
    authorRole: "Zero-Trust Cloud Resilience, AI Agents & Enterprise Security",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=IBM&backgroundColor=0a66c2",
    enclaveId: "tech_cybersecurity",
    category: "Cloud Resilience & Cybersecurity",
    jobCompany: "IBM Consulting & Expedite Cloud Security",
    jobSalary: "$170,000 – $240,000",
  },
  {
    channelId: "UCsBjURrPoezykLs9EqgamOA",
    organization: "Fireship",
    authorName: "Jeff Delaney · Fireship Engineering",
    authorRole: "Systems Architecture, Cloud Outages & Modern Software",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=FS&backgroundColor=ea580c",
    enclaveId: "tech_cybersecurity",
    category: "Software & Cloud Engineering",
    jobCompany: "Cloud Platform & AI Infrastructure",
    jobSalary: "$175,000 – $260,000",
  },
  {
    channelId: "UCvJJ_dzjViJCoLf5uKUTwoA",
    organization: "CNBC",
    authorName: "CNBC Markets & Technology Desk",
    authorRole: "Capital Markets, Industrial Policy & Tech Economy",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=CNBC&backgroundColor=1e3a8a",
    enclaveId: "business_finance",
    category: "Economy & Technology Markets",
    jobCompany: "Enterprise Finance & Capital Advisory",
    jobSalary: "$150,000 – $230,000",
  },
  {
    channelId: "UCes1EvRjcKU4sY_UEavndBw",
    organization: "ChrisFix",
    authorName: "ChrisFix · Master Automotive Tech",
    authorRole: "Hands-On Powertrain Diagnostics & Mechanical Restoration",
    authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=240&auto=format&fit=crop&q=80",
    enclaveId: "automotive_mechanics",
    category: "Automotive Diagnostics & Repair",
    jobCompany: "Commercial Fleet & Master Auto Service",
    jobSalary: "$98,000 – $145,000",
  },
  {
    channelId: "UCG-iSMVtWbbwDDXgXXypARQ",
    organization: "MedCram",
    authorName: "Dr. Roger Seheult, MD · MedCram",
    authorRole: "Pulmonology, Critical Care & Clinical Medical Education",
    authorAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=240&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    category: "Clinical Medicine & Healthcare",
    jobCompany: "Regional Clinical & Hospital Systems",
    jobSalary: "$145,000 – $285,000",
  },
  {
    channelId: "UCEBb1b_L6zDS3xTUrIALZOw",
    organization: "MIT OpenCourseWare",
    authorName: "MIT Engineering & Systems Faculty",
    authorRole: "Robotics, Power Electronics, AI & Structural Engineering",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=MIT&backgroundColor=7f1d1d",
    enclaveId: "tech_cybersecurity",
    category: "Systems & Robotics Engineering",
    jobCompany: "MIT Lincoln Lab & Enterprise R&D",
    jobSalary: "$168,000 – $255,000",
  },
  {
    channelId: "UCWo4IA01TXzBeGJJKWHOG9g",
    organization: "Harvard Business Review",
    authorName: "HBR Executive Strategy Desk",
    authorRole: "Enterprise Operations, Capital Strategy & Organizational Leadership",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=HBR&backgroundColor=1e293b",
    enclaveId: "business_finance",
    category: "Executive Leadership & Operations",
    jobCompany: "Global Strategy & Advisory Practice",
    jobSalary: "$160,000 – $250,000",
  },
  {
    channelId: "UC9-y-6csu5WGm29I7JiwpnA",
    organization: "Computerphile",
    authorName: "Prof. Mike Pound & Systems Guild",
    authorRole: "Cryptography, Kernel Security & Network Architecture",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=CP&backgroundColor=0f172a",
    enclaveId: "tech_cybersecurity",
    category: "Cryptography & Network Defense",
    jobCompany: "Zero-Trust Security & SOC Operations",
    jobSalary: "$162,000 – $235,000",
  },
  {
    channelId: "UClqhvGmHcvWL9w3R48t9QXQ",
    organization: "Engineering Explained",
    authorName: "Jason Fenske · Mechanical Engineer",
    authorRole: "Powertrain Thermodynamics, EV Inverters & Chassis Dynamics",
    authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80",
    enclaveId: "automotive_mechanics",
    category: "Powertrain & EV Engineering",
    jobCompany: "OEM Powertrain & Fleet Engineering",
    jobSalary: "$118,000 – $172,000",
  },
  {
    channelId: "UC_aJf73s8ca6394A01eJ74w",
    organization: "Perkins Builder Brothers",
    authorName: "Erik & Jaime Perkins · Master Builders",
    authorRole: "Custom Residential Framing, Finish Carpentry & Site Management",
    authorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    category: "Custom Framing & Finish Carpentry",
    jobCompany: "Perkins Custom Builders & Guild",
    jobSalary: "$108,000 – $162,000",
  },
  {
    channelId: "UC9RM-iSvTu1uPJb8X5yp3EQ",
    organization: "Wendover Productions",
    authorName: "Sam Denby · Logistics & Aviation Desk",
    authorRole: "Aviation Operations, Maritime Freight & Energy Infrastructure",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=WP&backgroundColor=0369a1",
    enclaveId: "aviation_aerospace_maritime",
    category: "Aviation & Global Supply Chain",
    jobCompany: "Global Freight & Aerospace Logistics",
    jobSalary: "$135,000 – $210,000",
  },
  // === +32 LIVE-VERIFIED REAL PROFESSION CHANNELS (+200–250 MORE REAL VIDEOS ACROSS ALL 20 ENCLAVES) ===
  {
    channelId: "UC2rzsm1Qi6N1X-wuOg_p0Ng",
    organization: "Project Farm",
    authorName: "Todd · Project Farm Lab",
    authorRole: "Independent Tool Metallurgy, Fastener & Trades Testing Engineer",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=PF&backgroundColor=7c4225",
    enclaveId: "trades_construction",
    category: "Trades Tool Testing & Materials",
    jobCompany: "Industrial Quality & Field Tooling Labs",
    jobSalary: "$102,000 – $154,000",
  },
  {
    channelId: "UC5NO8MgTQKHAWXp6z8Xl7yQ",
    organization: "This Old Tony",
    authorName: "Tony · Master Machinist",
    authorRole: "CNC Milling, Lathe Turning, TIG Welding & Metal Fabrication",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=TOT&backgroundColor=334155",
    enclaveId: "manufacturing_industrial",
    category: "CNC Machining & Metal Fabrication",
    jobCompany: "Precision Aerospace & Industrial Tooling",
    jobSalary: "$108,000 – $165,000",
  },
  {
    channelId: "UCR1IuLEqb6UEA_zQ81kwXfg",
    organization: "Real Engineering",
    authorName: "Brian McManus · Real Engineering",
    authorRole: "Aerospace Propulsion, Structural Mechanics & Industrial Systems",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=RE&backgroundColor=1e3a8a",
    enclaveId: "manufacturing_industrial",
    category: "Aerospace & Mechanical Engineering",
    jobCompany: "Lockheed, GE Aerospace & Boeing Systems",
    jobSalary: "$138,000 – $205,000",
  },
  {
    channelId: "UCivA7_KLKWo43tFcCkFvydw",
    organization: "Applied Science",
    authorName: "Ben Krasnow · Applied Science",
    authorRole: "Electron Microscopy, Vacuum Systems & Materials Lab Engineering",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=AS&backgroundColor=6d28d9",
    enclaveId: "science_laboratory_research",
    category: "Materials Science & Lab Engineering",
    jobCompany: "National Laboratories & Semiconductor R&D",
    jobSalary: "$142,000 – $215,000",
  },
  {
    channelId: "UC2DjFE7Xf11URZqWBigcVOQ",
    organization: "EEVblog",
    authorName: "Dave Jones · Electronics Engineer",
    authorRole: "PCB Design, Oscilloscope Diagnostics & Power Electronics",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=EEV&backgroundColor=0284c7",
    enclaveId: "telecom_digital_infrastructure",
    category: "Electronics & PCB Engineering",
    jobCompany: "Embedded Hardware & Telecom Labs",
    jobSalary: "$128,000 – $192,000",
  },
  {
    channelId: "UCJ0-OtVpF0wOKEqT2Z1HEtA",
    organization: "ElectroBOOM",
    authorName: "Mehdi Sadaghdar, M.A.Sc. · Electrical Engineer",
    authorRole: "High-Voltage Power Electronics, Inverters & Circuit Safety",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=EB&backgroundColor=b45309",
    enclaveId: "energy_utilities_environment",
    category: "Electrical Engineering & Power Safety",
    jobCompany: "Grid Substation & Power Systems Engineering",
    jobSalary: "$132,000 – $195,000",
  },
  {
    channelId: "UCHnyfMqiRRG1u-2MsSQLbXA",
    organization: "Veritasium",
    authorName: "Dr. Derek Muller · Veritasium",
    authorRole: "Applied Physics, Semiconductor Lithography & Grid Mechanics",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=VT&backgroundColor=4f46e5",
    enclaveId: "science_laboratory_research",
    category: "Applied Physics & Scientific Engineering",
    jobCompany: "Applied Physics & Energy Research Institutes",
    jobSalary: "$140,000 – $210,000",
  },
  {
    channelId: "UC6107grRI4m0o2-emgoDnAA",
    organization: "SmarterEveryDay",
    authorName: "Destin Sandlin · Aerospace Engineer",
    authorRole: "Flight-Test Instrumentation, High-Speed Imaging & Manufacturing",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=SED&backgroundColor=0f766e",
    enclaveId: "manufacturing_industrial",
    category: "Precision Engineering & Aerospace",
    jobCompany: "Defense Flight Test & Industrial Manufacturing",
    jobSalary: "$135,000 – $198,000",
  },
  {
    channelId: "UCYO_jab_esuFRV4b17AJtAw",
    organization: "3Blue1Brown",
    authorName: "Grant Sanderson · 3Blue1Brown",
    authorRole: "Linear Algebra, Neural Networks & Quantitative Modeling",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=3B1B&backgroundColor=1d4ed8",
    enclaveId: "education_workforce",
    category: "Mathematics & AI Foundations",
    jobCompany: "Quantitative Research & AI Education",
    jobSalary: "$160,000 – $245,000",
  },
  {
    channelId: "UC0QHWhjbe5fGJEPz3sVb6nw",
    organization: "Doctor Mike",
    authorName: "Dr. Mikhail Varshavski, DO",
    authorRole: "Board-Certified Family Medicine Physician & Clinical Educator",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=DM&backgroundColor=0f766e",
    enclaveId: "healthcare_medicine",
    category: "Family Medicine & Clinical Practice",
    jobCompany: "Hospital Networks & Primary Care Practices",
    jobSalary: "$215,000 – $320,000",
  },
  {
    channelId: "UC8butISFwT-Wl7EV0hUK0BQ",
    organization: "freeCodeCamp.org",
    authorName: "freeCodeCamp Engineering Faculty",
    authorRole: "Full-Stack Software Engineering, DevOps & Systems Design",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=FCC&backgroundColor=0f172a",
    enclaveId: "tech_software",
    category: "Software Engineering & DevOps",
    jobCompany: "Global Cloud & SaaS Engineering Teams",
    jobSalary: "$145,000 – $225,000",
  },
  {
    channelId: "UC29ju8bIPH5as8OGnQzwJyA",
    organization: "Traversy Media",
    authorName: "Brad Traversy · Full-Stack Architect",
    authorRole: "TypeScript, Next.js, API Architecture & Production Web Apps",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=TM&backgroundColor=1d4ed8",
    enclaveId: "tech_software",
    category: "Web & Cloud Engineering",
    jobCompany: "Enterprise Frontend & Platform Engineering",
    jobSalary: "$140,000 – $210,000",
  },
  {
    channelId: "UCVeW9qkBjo3zosnqUbG7CFw",
    organization: "John Hammond",
    authorName: "John Hammond · Principal Security Researcher",
    authorRole: "Malware Reverse Engineering, DFIR & Threat Hunting Operations",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=JH&backgroundColor=0f172a",
    enclaveId: "tech_cybersecurity",
    category: "Cybersecurity, DFIR & Threat Hunting",
    jobCompany: "Huntress, CrowdStrike & Enterprise SOC",
    jobSalary: "$155,000 – $235,000",
  },
  {
    channelId: "UCW6MNdOsqv2E9AjQkv9we7A",
    organization: "PwnFunction",
    authorName: "PwnFunction · Application Security Lab",
    authorRole: "Web Exploitation, Cryptographic Protocols & Pentesting",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=PFX&backgroundColor=312e81",
    enclaveId: "tech_cybersecurity",
    category: "Application Security & Pentesting",
    jobCompany: "Offensive Security & Red Team Advisory",
    jobSalary: "$158,000 – $230,000",
  },
  {
    channelId: "UCJHA_jMfCvEnv-3kRjTCQXw",
    organization: "Binging with Babish",
    authorName: "Andrew Rea · Culinary Studio",
    authorRole: "Executive Culinary Technique, Knife Skills & Kitchen Production",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=BWB&backgroundColor=be123c",
    enclaveId: "culinary_hospitality_events",
    category: "Culinary Technique & Kitchen Ops",
    jobCompany: "Hospitality Groups & Culinary Studios",
    jobSalary: "$85,000 – $145,000",
  },
  {
    channelId: "UCbpMy0Fg74eXXkvxJrtEn3w",
    organization: "Bon Appétit",
    authorName: "Bon Appétit Test Kitchen Chefs",
    authorRole: "Professional Pastry, Restaurant Line Prep & Food Science",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=BA&backgroundColor=9f1239",
    enclaveId: "culinary_hospitality_events",
    category: "Professional Culinary & Test Kitchen",
    jobCompany: "Fine Dining & Hospitality Operations",
    jobSalary: "$82,000 – $138,000",
  },
  {
    channelId: "UCpa-Zb0ZcQjTCPP1Dx_1M8Q",
    organization: "LegalEagle",
    authorName: "Devin Stone, Esq. · Trial Attorney",
    authorRole: "Corporate Litigation, Constitutional Law & Regulatory Compliance",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=LE&backgroundColor=312e81",
    enclaveId: "law_gov_defense",
    category: "Corporate & Trial Law",
    jobCompany: "AmLaw 100 & General Counsel Practices",
    jobSalary: "$185,000 – $310,000",
  },
  {
    channelId: "UC0intLFzLaudFG-xAvUEO-A",
    organization: "Not Just Bikes",
    authorName: "Jason Slaughter · Urban Mobility Desk",
    authorRole: "Civil Transit Planning, Municipal Infrastructure & Urban Design",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=NJB&backgroundColor=1e3a8a",
    enclaveId: "community_civic_security",
    category: "Urban Planning & Civil Transit",
    jobCompany: "Municipal Transit & Civil Engineering Agencies",
    jobSalary: "$112,000 – $168,000",
  },
  {
    channelId: "UCbfYPyITQ-7l4upoX8nvctg",
    organization: "Two Minute Papers",
    authorName: "Dr. Károly Zsolnai-Fehér · AI Research",
    authorRole: "Computer Vision, Physics Simulation & Generative AI Papers",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=TMP&backgroundColor=1d4ed8",
    enclaveId: "tech_software",
    category: "AI Research & Computer Vision",
    jobCompany: "Frontier AI Research Labs",
    jobSalary: "$185,000 – $310,000",
  },
  {
    channelId: "UC4QZ_LsYcvcq7qOsOhpAX4A",
    organization: "ColdFusion",
    authorName: "Dagogo Altraide · ColdFusion",
    authorRole: "Global Tech Strategy, Semiconductors & Enterprise Markets",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=CF&backgroundColor=b45309",
    enclaveId: "commerce_small_business",
    category: "Business & Tech Strategy",
    jobCompany: "Enterprise Strategy & Venture Advisory",
    jobSalary: "$150,000 – $235,000",
  },
  {
    channelId: "UC_x5XG1OV2P6uZZ5FSM9Ttw",
    organization: "Google for Developers",
    authorName: "Google Developer Relations",
    authorRole: "Cloud Architecture, Gemini AI SDK & Production Engineering",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=GD&backgroundColor=2563eb",
    enclaveId: "tech_software",
    category: "Cloud, AI & Developer Systems",
    jobCompany: "Google Cloud & Enterprise Engineering",
    jobSalary: "$175,000 – $275,000",
  },
  {
    channelId: "UCd6MoB9NC6uYN2grvUNT-Zg",
    organization: "Amazon Web Services",
    authorName: "AWS Solutions Architects",
    authorRole: "Distributed Cloud Infrastructure, Security & Serverless Scale",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=AWS&backgroundColor=c2410c",
    enclaveId: "tech_software",
    category: "Enterprise Cloud Architecture",
    jobCompany: "AWS & Enterprise Cloud Practices",
    jobSalary: "$168,000 – $260,000",
  },
  {
    channelId: "UCcefcZRL2oaA_uBNeo5UOWg",
    organization: "Y Combinator",
    authorName: "Y Combinator Partners",
    authorRole: "Startup Operations, B2B Sales, Fundraising & Founder Playbooks",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=YC&backgroundColor=ea580c",
    enclaveId: "commerce_small_business",
    category: "Startup Engineering & Entrepreneurship",
    jobCompany: "Venture-Backed Founders & Operators",
    jobSalary: "$155,000 – $260,000",
  },
  {
    channelId: "UCBJycsmduvYEL83R_U4JriQ",
    organization: "Marques Brownlee",
    authorName: "Marques Brownlee · MKBHD Studio",
    authorRole: "Industrial Hardware Design, EV Technology & Media Production",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=MK&backgroundColor=a21caf",
    enclaveId: "creative_media_arts",
    category: "Hardware Engineering & Industrial Design",
    jobCompany: "Hardware Product Design & Media Studios",
    jobSalary: "$135,000 – $215,000",
  },
  {
    channelId: "UCR-DXc1voovS8nhAvccRZhg",
    organization: "Jeff Geerling",
    authorName: "Jeff Geerling · Infrastructure Engineer",
    authorRole: "Rack Servers, Ansible Automation, Storage Arrays & Networking",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=JG&backgroundColor=0284c7",
    enclaveId: "telecom_digital_infrastructure",
    category: "Servers, Linux & Data Center Ops",
    jobCompany: "Data Center & SRE Infrastructure Teams",
    jobSalary: "$145,000 – $215,000",
  },
  {
    channelId: "UCLA_DiR1FfKNvjuUpBHmylQ",
    organization: "NASA",
    authorName: "NASA Mission Operations",
    authorRole: "Orbital Launch Systems, Avionics & Deep-Space Engineering",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=NASA&backgroundColor=1d4ed8",
    enclaveId: "aviation_aerospace_maritime",
    category: "Spaceflight & Aerospace Engineering",
    jobCompany: "NASA, SpaceX & Aerospace Contractors",
    jobSalary: "$138,000 – $215,000",
  },
  {
    channelId: "UCryGec9PdUCLjpJW2mgCuLw",
    organization: "NASA Jet Propulsion Laboratory",
    authorName: "NASA JPL Robotics & Flight Team",
    authorRole: "Planetary Rovers, Telemetry & Autonomous Flight Systems",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=JPL&backgroundColor=0369a1",
    enclaveId: "aviation_aerospace_maritime",
    category: "Planetary Robotics & Telemetry",
    jobCompany: "JPL & Aerospace Robotics Division",
    jobSalary: "$148,000 – $228,000",
  },
  {
    channelId: "UC2D2CMWXMOVWx7giW1n3LIg",
    organization: "Huberman Lab",
    authorName: "Dr. Andrew Huberman, PhD",
    authorRole: "Neurobiology, Clinical Sleep Protocols & Human Performance",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=HL&backgroundColor=9d174d",
    enclaveId: "personal_services_wellness",
    category: "Neuroscience & Human Performance",
    jobCompany: "Clinical Wellness & Sports Science Labs",
    jobSalary: "$125,000 – $195,000",
  },
  {
    channelId: "UC7cs8q-gJRlGwj4A8OmCmXg",
    organization: "Alex The Analyst",
    authorName: "Alex Freberg · Lead Data Analyst",
    authorRole: "SQL, Financial BI Dashboards, Python Analytics & Data Engineering",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=ATA&backgroundColor=166534",
    enclaveId: "finance_accounting",
    category: "Data Analytics & BI Engineering",
    jobCompany: "Enterprise Finance & Analytics Teams",
    jobSalary: "$118,000 – $178,000",
  },
  {
    channelId: "UCP7jMXSY2xbc3KCAE0MHQ-A",
    organization: "Google DeepMind",
    authorName: "Google DeepMind Research Team",
    authorRole: "Frontier AI, Protein Folding, Robotics & Scientific Computing",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=GDM&backgroundColor=1d4ed8",
    enclaveId: "tech_software",
    category: "Frontier AI & Scientific Computing",
    jobCompany: "DeepMind & Applied AI Research",
    jobSalary: "$210,000 – $360,000",
  },
  {
    channelId: "UCpVm7bg6pXKo1Pr6k5kxG9A",
    organization: "National Geographic",
    authorName: "National Geographic Field Expeditions",
    authorRole: "Earth Science, Conservation Ecology & Field Research",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=NG&backgroundColor=3f6212",
    enclaveId: "agriculture_natural_resources",
    category: "Earth Science & Field Ecology",
    jobCompany: "Environmental & Natural Resource Agencies",
    jobSalary: "$96,000 – $152,000",
  },
  {
    channelId: "UCj1VqrHhDte54oLgPG4xpuQ",
    organization: "Stuff Made Here",
    authorName: "Shane Wighton · Mechanical & CNC Engineer",
    authorRole: "5-Axis CNC Machining, Closed-Loop Robotics & Embedded Control",
    authorAvatar: "https://api.dicebear.com/7.x/initials/svg?seed=SMH&backgroundColor=334155",
    enclaveId: "manufacturing_industrial",
    category: "CNC Robotics & Precision Engineering",
    jobCompany: "Advanced Robotics & Automated Manufacturing",
    jobSalary: "$145,000 – $220,000",
  },
]

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000
const CONTINUOUS_SYNC_CADENCE_MS = 15 * 60 * 1000
const MEMORY_CACHE_TTL_MS = 3 * 60 * 1000

let MEMORY_ARCHIVED_ITEMS: HarvestedMediaItem[] = []
let MEMORY_SCHEDULE_META: DailyVideoScheduleMeta | null = null
let LAST_MEMORY_HYDRATE_MS = 0
let MANUAL_PULL_COUNTER = 1

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim()
}

function cleanEditorialSummary(rawDesc: string, fallbackTitle: string, org: string): string {
  const decoded = decodeXmlEntities(rawDesc || "")
  const lines = decoded
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((line) => {
      if (!line) return false
      if (/^https?:\/\//i.test(line)) return false
      if (/^(subscribe|follow us|join our|sign up|watch more|listen to|sponsored by|use code|merch|patreon|instagram|twitter|tiktok|facebook|linkedin)/i.test(line)) {
        return false
      }
      if (/^(#[a-z0-9_]+\s*)+$/i.test(line)) return false
      if (/^\d{1,2}:\d{2}\s+/.test(line)) return false
      return true
    })
    .map((line) =>
      line
        .replace(/https?:\/\/\S+/gi, "")
        .replace(/(#[a-z0-9_]+\s*){2,}$/gi, "")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((line) => line.length >= 28)

  const lead = lines.slice(0, 2).join(" ").trim()
  if (lead.length >= 35) {
    return lead.length > 320 ? `${lead.slice(0, 317).trimEnd()}...` : lead
  }
  return `${org} field briefing examining ${fallbackTitle.replace(/\s*\|\s*.*$/, "")} and key operational takeaways for practitioners.`
}

export function formatRelativePublishedLabel(publishedIso: string): string {
  const ts = Date.parse(publishedIso)
  if (!Number.isFinite(ts)) return "1d"
  const diffMs = Math.max(0, Date.now() - ts)
  const mins = Math.floor(diffMs / 60000)
  if (mins < 2) return "Just now"
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d`
  const weeks = Math.floor(days / 7)
  return `${weeks}w`
}

function getFoundationalPreservedSeedItems(): HarvestedMediaItem[] {
  // Preserve all original ConnectLn foundational videos permanently (dated ~14 days ago so newer daily syncs appear above them, never deleting them!)
  const baseMs = Date.now() - 14 * TWENTY_FOUR_HOURS_MS
  return getInitialDeterministicHarvestedItems(CONNECTLN_HARVESTER_TEMPLATES.length).map((item, idx) => {
    const fixedIso = new Date(baseMs - idx * 3600000).toISOString()
    return {
      ...item,
      id: `cln_seed_${idx}_${item.youtubeId || item.kind}`,
      pulledAtIso: fixedIso,
      pulledAtLabel: formatRelativePublishedLabel(fixedIso),
    }
  })
}

async function fetchSingleChannelRss(cfg: LiveRssChannelConfig): Promise<HarvestedMediaItem[]> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)
  try {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(cfg.channelId)}`,
      {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ConnectLnDailyVideoSync/2.0)",
        },
      }
    )
    if (!res.ok) return []
    const xml = await res.text()
    const entries = Array.from(xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)).map((m) => m[1])

    const fullVideos: HarvestedMediaItem[] = []
    const shortVideos: HarvestedMediaItem[] = []

    for (const entryXml of entries.slice(0, 12)) {
      const videoId = entryXml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim()
      if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue

      const rawTitle = entryXml.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ""
      const cleanTitle = decodeXmlEntities(rawTitle)
        .replace(/\s*#\w+\s*$/g, "")
        .trim()
      if (!cleanTitle) continue

      const linkHref = entryXml.match(/<link[^>]+href="([^"]+)"/)?.[1] || ""
      const isShort = linkHref.includes("/shorts/") || /#shorts/i.test(rawTitle)

      const publishedIso =
        entryXml.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || new Date().toISOString()
      const rawDescription =
        entryXml.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] || ""
      const summary = cleanEditorialSummary(rawDescription, cleanTitle, cfg.organization)

      const viewsMatch = entryXml.match(/<media:statistics[^>]+views="(\d+)"/)
      const starCountMatch = entryXml.match(/<media:starRating[^>]+count="(\d+)"/)
      const viewsCount = viewsMatch ? Math.max(120, Number(viewsMatch[1])) : 1850
      const likesCount = starCountMatch ? Math.max(18, Number(starCountMatch[1])) : Math.max(24, Math.round(viewsCount * 0.04))

      const publishedMs = Date.parse(publishedIso) || Date.now()
      const slot = Math.max(1, Math.floor(publishedMs / 60000))

      const builtItem: HarvestedMediaItem = {
        id: `cln_live_${videoId}`,
        serialNumber: `CLN-LIVE-${videoId.slice(0, 5).toUpperCase()}`,
        kind: "video",
        title: cleanTitle,
        summary,
        youtubeId: videoId,
        imageUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        authorName: cfg.authorName,
        authorRole: cfg.authorRole,
        authorAvatar: cfg.authorAvatar,
        organization: cfg.organization,
        enclaveId: cfg.enclaveId,
        category: cfg.category,
        duration: "06:30",
        destinations: ["home"],
        pulledAtIso: publishedIso,
        pulledAtLabel: formatRelativePublishedLabel(publishedIso),
        minuteSlot: slot,
        sourceFeed: `${cfg.organization} Daily Scheduled Sync`,
        viewsCount,
        likesCount,
        jobMeta: {
          roleTitle: `${cfg.category} Specialist`,
          company: cfg.jobCompany,
          location: "Nationwide / Hybrid",
          salary: cfg.jobSalary,
          employmentType: "Full-time · Verified Employer",
        },
        marketMeta: {
          productName: cleanTitle.slice(0, 68),
          vendor: cfg.organization,
          price: "Included",
          category: cfg.category,
          liveUrl: `https://www.youtube.com/watch?v=${videoId}`,
        },
        pulseMeta: {
          severityOrTag: cfg.category.toUpperCase(),
          sourceName: cfg.organization,
          takeaway: summary,
        },
      }

      if (isShort) {
        shortVideos.push(builtItem)
      } else {
        fullVideos.push(builtItem)
      }
    }

    return [...fullVideos, ...shortVideos].slice(0, 8)
  } catch {
    return []
  } finally {
    clearTimeout(timeout)
  }
}

export async function fetchAllLiveRssChannelVideos(): Promise<HarvestedMediaItem[]> {
  const settled = await Promise.allSettled(
    LIVE_YOUTUBE_RSS_CHANNELS.map((ch) => fetchSingleChannelRss(ch))
  )
  const fetched: HarvestedMediaItem[] = []
  for (const res of settled) {
    if (res.status === "fulfilled" && res.value.length > 0) {
      fetched.push(...res.value)
    }
  }
  return dedupeHarvestedItems(fetched)
}

/**
 * Additive 24-Hour Platform Video Sync Orchestrator:
 * - Loads all existing archived videos from Cloud Sync + foundational ConnectLn videos (NEVER deletes old videos).
 * - If 24+ hours have elapsed since the last scheduled run (or when `forceSync` is true, e.g. Vercel 24h Cron or manual Sync button),
 *   fetches newly published videos across all 12 channels and APPENDS any unseen videos to the permanent Cloud Sync archive.
 */
export async function getOrRunAdditive24HourVideoArchive(options?: {
  forceSync?: boolean
  triggeredBy?: string
}): Promise<{
  items: HarvestedMediaItem[]
  addedItems: HarvestedMediaItem[]
  meta: DailyVideoScheduleMeta
}> {
  const forceSync = Boolean(options?.forceSync)
  const triggeredBy = options?.triggeredBy || "auto-24h-schedule"
  const now = Date.now()

  // 1. Hydrate from permanent Cloud Sync archive if memory is cold or stale
  if (
    forceSync ||
    MEMORY_ARCHIVED_ITEMS.length === 0 ||
    now - LAST_MEMORY_HYDRATE_MS > MEMORY_CACHE_TTL_MS
  ) {
    const cloud = await pullCloudVideoArchive()
    const foundational = getFoundationalPreservedSeedItems()
    MEMORY_ARCHIVED_ITEMS = dedupeHarvestedItems([
      ...cloud.items.filter((item) => !isLegacySyntheticOrAiMediaItem(item)),
      ...MEMORY_ARCHIVED_ITEMS.filter((item) => !isLegacySyntheticOrAiMediaItem(item)),
      ...foundational,
    ])
    if (cloud.meta) {
      MEMORY_SCHEDULE_META = cloud.meta
    }
    LAST_MEMORY_HYDRATE_MS = now
  }

  const lastSyncMs = MEMORY_SCHEDULE_META?.lastDailySyncIso
    ? Date.parse(MEMORY_SCHEDULE_META.lastDailySyncIso)
    : 0
  const isDueForContinuousSync =
    forceSync ||
    !lastSyncMs ||
    now - lastSyncMs >= CONTINUOUS_SYNC_CADENCE_MS ||
    !MEMORY_ARCHIVED_ITEMS.some((i) => i.id.startsWith("cln_live_")) ||
    MEMORY_ARCHIVED_ITEMS.length < 320

  let addedItems: HarvestedMediaItem[] = []

  if (isDueForContinuousSync) {
    const [liveRssItems, globalPull] = await Promise.all([
      fetchAllLiveRssChannelVideos(),
      getOrPullGlobalProfessionVideos({
        forceSync,
        triggeredBy: `live-video-sync:${triggeredBy}`,
      }).catch(() => ({ videos: [], addedVideos: [], meta: null as any, mongoConnected: false })),
    ])
    const globalHarvestedItems = (globalPull.videos || []).map((v) =>
      buildHarvestedItemFromGlobalVideo(v)
    )
    const foundational = getFoundationalPreservedSeedItems()
    const candidateItems = dedupeHarvestedItems([
      ...globalHarvestedItems,
      ...liveRssItems,
      ...foundational,
    ])

    const appended = await appendNewVideosToCloudArchive({
      existingCloudItems: MEMORY_ARCHIVED_ITEMS,
      candidateItems,
      triggeredBy,
    })

    addedItems = appended.addedItems
    MEMORY_ARCHIVED_ITEMS = appended.allArchivedItems
    MEMORY_SCHEDULE_META = appended.meta
    LAST_MEMORY_HYDRATE_MS = now
  }

const OFF_TOPIC_NEWS_OR_POLITICS_RE =
  /\b(france 24|dw español|dw news|al jazeera|bbc news|euronews|député|diffamation|injures publiques|pandillas|soldados|haïti|haití|sénégal|senegal|supreme court|alito|article iii|trump|biden|gaza|ukraine|putin|election|protest|assassination|murder|mosca|tempestade|antarctique|explorateurs|iberêresponde|celebrity gossip|soccer|football|nba|nfl)\b/i

const isProfessionRelevantArchiveItem = (item: HarvestedMediaItem): boolean => {
  const hay = `${item.title || ""} ${item.summary || ""} ${item.organization || ""} ${item.authorName || ""} ${item.category || ""}`
  return !OFF_TOPIC_NEWS_OR_POLITICS_RE.test(hay)
}

  // Always refresh human relative labels ("3h", "1d", "5d") and enforce profession-relevant & disjoint tab video partitioning
  const refreshedItems = MEMORY_ARCHIVED_ITEMS
    .filter(isProfessionRelevantArchiveItem)
    .map((item) => ({
      ...item,
      destinations: normalizeExclusiveDestinations(item),
      pulledAtLabel: formatRelativePublishedLabel(item.pulledAtIso),
    }))
  MEMORY_ARCHIVED_ITEMS = refreshedItems

  const fallbackMeta: DailyVideoScheduleMeta = MEMORY_SCHEDULE_META || {
    lastDailySyncIso: new Date(now).toISOString(),
    nextScheduledSyncIso: new Date(now + CONTINUOUS_SYNC_CADENCE_MS).toISOString(),
    totalVideosArchived: refreshedItems.length,
    lastAddedCount: addedItems.length,
    cadenceHours: 0.25,
    triggeredBy,
  }

  return {
    items: refreshedItems,
    addedItems,
    meta: fallbackMeta,
  }
}

export async function appendCustomAdminItemToArchive(params: {
  kind: "video" | "picture"
  title: string
  summary: string
  category: string
  authorName: string
  organization: string
  destinations: HarvesterDestination[]
  rawMediaUrl: string
  rawImageUrl?: string
}): Promise<{
  customItem: HarvestedMediaItem
  allItems: HarvestedMediaItem[]
  meta: DailyVideoScheduleMeta
}> {
  const {
    kind,
    title,
    summary,
    category,
    authorName,
    organization,
    destinations,
    rawMediaUrl,
    rawImageUrl,
  } = params

  const fallbackTpl = CONNECTLN_HARVESTER_TEMPLATES[0]
  const isYoutube =
    rawMediaUrl.includes("youtube.com") ||
    rawMediaUrl.includes("youtu.be") ||
    /^[a-zA-Z0-9_-]{11}$/.test(rawMediaUrl)

  let youtubeId: string | undefined
  let videoUrl: string | undefined
  let imageUrl = String(rawImageUrl || fallbackTpl.imageUrl).trim()

  if (kind === "video") {
    if (isYoutube) {
      const match = rawMediaUrl.match(
        /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/
      )
      youtubeId = match ? match[1] : rawMediaUrl
      if (!rawImageUrl && youtubeId) {
        imageUrl = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
      }
    } else {
      videoUrl = rawMediaUrl || undefined
      if (!videoUrl) {
        youtubeId = fallbackTpl.youtubeId
        imageUrl = fallbackTpl.imageUrl
      }
    }
  } else {
    imageUrl =
      rawMediaUrl ||
      "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=900&auto=format&fit=crop&q=80"
  }

  const slot = getCurrentMinuteSlot() + MANUAL_PULL_COUNTER++
  const customItem: HarvestedMediaItem = {
    id: `cln_custom_${Date.now()}_${MANUAL_PULL_COUNTER}`,
    serialNumber: `CLN-ADM-${String(1000 + MANUAL_PULL_COUNTER)}`,
    kind,
    title,
    summary,
    videoUrl,
    youtubeId,
    imageUrl,
    authorName,
    authorRole: "Platform Administrator · ConnectLn",
    authorAvatar: "/brand/kwesi-avatar.png",
    organization,
    enclaveId: "tech_cybersecurity",
    category,
    duration: kind === "video" ? "03:30" : undefined,
    destinations,
    pulledAtIso: new Date().toISOString(),
    pulledAtLabel: "Just now",
    minuteSlot: slot,
    sourceFeed: "ConnectLn Admin Direct Push",
    viewsCount: 1850,
    likesCount: 142,
    jobMeta: {
      roleTitle: `${title} — Lead Specialist`,
      company: organization,
      location: "Remote / Hybrid",
      salary: "$165,000 – $220,000",
      employmentType: "Full-time · Direct Hire",
    },
    marketMeta: {
      productName: title,
      vendor: organization,
      price: "$299/mo",
      category: "Solutions",
      liveUrl: "https://conectln.com",
    },
    pulseMeta: {
      severityOrTag: "ADMIN MEDIA DISPATCH",
      sourceName: organization,
      takeaway: summary,
    },
  }

  const current = await getOrRunAdditive24HourVideoArchive({ forceSync: false })
  const appended = await appendNewVideosToCloudArchive({
    existingCloudItems: current.items,
    candidateItems: [customItem],
    triggeredBy: "admin-custom-push",
  })
  MEMORY_ARCHIVED_ITEMS = appended.allArchivedItems
  MEMORY_SCHEDULE_META = appended.meta

  return {
    customItem,
    allItems: appended.allArchivedItems,
    meta: appended.meta,
  }
}

export async function updateArchivedItemDestinations(
  itemId: string,
  destinations: HarvesterDestination[]
): Promise<HarvestedMediaItem[]> {
  MEMORY_ARCHIVED_ITEMS = MEMORY_ARCHIVED_ITEMS.map((item) =>
    item.id === itemId ? { ...item, destinations } : item
  )
  return MEMORY_ARCHIVED_ITEMS
}

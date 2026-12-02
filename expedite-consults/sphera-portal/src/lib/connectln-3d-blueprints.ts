export type BlueprintCategory =
  | "All"
  | "Buildings & MEP"
  | "Healthcare & Labs"
  | "Energy & Data Centers"
  | "Trades, Auto & Timber"
  | "Aerospace & Infrastructure"

export type BlueprintShellType =
  | "stacked_floors"
  | "supertall_tower"
  | "clinical_wing"
  | "data_hall"
  | "microgrid_array"
  | "cleanroom_fab"
  | "auto_service_bay"
  | "hangar_vault"
  | "metro_tunnel"
  | "timber_residence"

export interface BlueprintAgentConfig {
  id: string
  code: string
  tag: string
  label: string
  agentName: string
  color: string
  glow: string
  baseParts: number
  codeStandard: string
  pathD: string
  cursorPath: Array<{ x: number; y: number }>
}

export interface BlueprintChatTemplate {
  agentId: string
  agentLabel: string
  color: string
  targetTag: string
  text: string
}

export interface ConnectLn3DBlueprint {
  id: string
  category: Exclude<BlueprintCategory, "All">
  professionTag: string
  shortName: string
  locationTitle: string
  floorsSubtitle: string
  shellType: BlueprintShellType
  accentColor: string
  bgGlowColor: string
  basePartsTotal: number
  initialIssues: number
  agents: BlueprintAgentConfig[]
  messages: BlueprintChatTemplate[]
}

export const BLUEPRINT_CATEGORIES: BlueprintCategory[] = [
  "All",
  "Buildings & MEP",
  "Healthcare & Labs",
  "Energy & Data Centers",
  "Trades, Auto & Timber",
  "Aerospace & Infrastructure",
]

function makeStandardMepAgents(
  multiplier: number,
  overrides?: Partial<
    Record<
      number,
      Partial<Pick<BlueprintAgentConfig, "code" | "tag" | "label" | "agentName" | "color" | "glow" | "codeStandard" | "pathD" | "cursorPath">>
    >
  >
): BlueprintAgentConfig[] {
  const base: BlueprintAgentConfig[] = [
    {
      id: "sys_0",
      code: "X",
      tag: "@EXH",
      label: "EXHAUST",
      agentName: "EXHAUST AGENT",
      color: "#E2E8F0",
      glow: "rgba(226,232,240,0.45)",
      baseParts: Math.round(18 * multiplier),
      codeStandard: "IMC 506 · Grease Duct Shaft",
      pathD: "M 426 60 L 426 392 L 352 434 L 274 392 L 274 345",
      cursorPath: [
        { x: 426, y: 245 },
        { x: 400, y: 392 },
        { x: 352, y: 434 },
        { x: 300, y: 405 },
      ],
    },
    {
      id: "sys_1",
      code: "A",
      tag: "@AIR",
      label: "AIR",
      agentName: "AIR AGENT",
      color: "#3B82F6",
      glow: "rgba(59,130,246,0.55)",
      baseParts: Math.round(14 * multiplier),
      codeStandard: "ASHRAE 62.1 · MUA & Supply",
      pathD: "M 500 50 L 500 410 L 430 448 L 315 384 L 250 420 L 205 395",
      cursorPath: [
        { x: 468, y: 315 },
        { x: 438, y: 365 },
        { x: 382, y: 422 },
        { x: 486, y: 270 },
      ],
    },
    {
      id: "sys_2",
      code: "G",
      tag: "@GAS",
      label: "GAS",
      agentName: "GAS AGENT",
      color: "#EAB308",
      glow: "rgba(234,179,8,0.5)",
      baseParts: Math.round(18 * multiplier),
      codeStandard: "NYC FGC · 2.5in MUA Riser",
      pathD: "M 455 82 L 455 426 L 388 462 L 222 374 L 165 408 L 280 472",
      cursorPath: [
        { x: 455, y: 350 },
        { x: 388, y: 462 },
        { x: 265, y: 410 },
        { x: 225, y: 445 },
      ],
    },
    {
      id: "sys_3",
      code: "W",
      tag: "@WTR",
      label: "WATER",
      agentName: "WATER AGENT",
      color: "#06B6D4",
      glow: "rgba(6,182,212,0.55)",
      baseParts: Math.round(68 * multiplier),
      codeStandard: "IPC 604 · Domestic Booster",
      pathD: "M 476 110 L 476 418 L 548 456 L 615 418 L 492 350 L 420 390 L 185 520",
      cursorPath: [
        { x: 465, y: 365 },
        { x: 525, y: 442 },
        { x: 492, y: 382 },
        { x: 445, y: 392 },
      ],
    },
    {
      id: "sys_4",
      code: "D",
      tag: "@DRN",
      label: "DRAIN",
      agentName: "DRAIN AGENT",
      color: "#F97316",
      glow: "rgba(249,115,22,0.55)",
      baseParts: Math.round(18 * multiplier),
      codeStandard: "IPC 704 · 1/4in/ft Slope",
      pathD: "M 690 385 L 748 418 L 520 550 L 340 652 L 210 578",
      cursorPath: [
        { x: 705, y: 405 },
        { x: 640, y: 478 },
        { x: 520, y: 550 },
        { x: 682, y: 432 },
      ],
    },
    {
      id: "sys_5",
      code: "P",
      tag: "@PWR",
      label: "POWER",
      agentName: "POWER AGENT",
      color: "#A855F7",
      glow: "rgba(168,85,247,0.55)",
      baseParts: Math.round(41 * multiplier),
      codeStandard: "NEC 110.26 · 480V Busway",
      pathD: "M 322 285 L 322 396 L 448 468 L 568 400 L 568 355 M 322 396 L 175 478",
      cursorPath: [
        { x: 325, y: 355 },
        { x: 385, y: 432 },
        { x: 448, y: 468 },
        { x: 280, y: 415 },
      ],
    },
    {
      id: "sys_6",
      code: "F",
      tag: "@FIRE",
      label: "FIRE",
      agentName: "FIRE AGENT",
      color: "#EF4444",
      glow: "rgba(239,68,68,0.55)",
      baseParts: Math.round(266 * multiplier),
      codeStandard: "NFPA-13 · Wet Sprinkler Grid",
      pathD:
        "M 272 608 L 272 456 L 468 346 L 690 468 M 332 422 L 562 548 M 398 385 L 626 510 M 272 456 L 160 520 L 380 644",
      cursorPath: [
        { x: 375, y: 532 },
        { x: 445, y: 486 },
        { x: 332, y: 475 },
        { x: 495, y: 515 },
      ],
    },
  ]

  return base.map((agent, idx) => ({
    ...agent,
    ...(overrides?.[idx] || {}),
  }))
}

export const CONNECTLN_3D_BLUEPRINTS: ConnectLn3DBlueprint[] = [
  // =========================================================================
  // CATEGORY 1: BUILDINGS & MEP (4 Blueprints)
  // =========================================================================
  {
    id: "nyc_restaurant",
    category: "Buildings & MEP",
    professionTag: "MEP Engineering · Hospitality",
    shortName: "NYC Flagship Restaurant",
    locationTitle: "NEW YORK, NY · RESTAURANT",
    floorsSubtitle: "CELLAR + GROUND + MEZZANINE · 5 FLOORS ABOVE",
    shellType: "stacked_floors",
    accentColor: "#38BDF8",
    bgGlowColor: "#121E34",
    basePartsTotal: 440,
    initialIssues: 287,
    agents: makeStandardMepAgents(1.0),
    messages: [
      {
        agentId: "sys_2",
        agentLabel: "GAS",
        color: "#EAB308",
        targetTag: "@PWR",
        text: "ok, you keep MS-1 SE corner; my 2.5in MUA gas riser moves to MS-1 x22.1 z52.9 (NE corner).",
      },
      {
        agentId: "sys_0",
        agentLabel: "EXHAUST",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "roof intakes verified 10 ft clear from both kitchen exhaust fans (IMC 501.3.1).",
      },
      {
        agentId: "sys_1",
        agentLabel: "AIR",
        color: "#3B82F6",
        targetTag: "@DRN",
        text: "fixed on my side: nothing of mine over your vent stack x20.2 z53.4.",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE",
        color: "#EF4444",
        targetTag: "@AIR",
        text: "shifted 4in wet standpipe main +6in north in Mezzanine bay B3 to clear supply duct.",
      },
      {
        agentId: "sys_5",
        agentLabel: "POWER",
        color: "#A855F7",
        targetTag: "@WTR",
        text: "NEC 110.26 36in dedicated working space verified clear around 480V Panel MDP-1.",
      },
    ],
  },
  {
    id: "manhattan_supertall",
    category: "Buildings & MEP",
    professionTag: "High-Rise Structural & MEP",
    shortName: "62-Story Supertall Tower",
    locationTitle: "MANHATTAN, NY · 62-STORY SUPERTALL",
    floorsSubtitle: "TRIPLE-ZONE SKY LOBBY · DUAL CORE RISERS · TMD ROOF",
    shellType: "supertall_tower",
    accentColor: "#60A5FA",
    bgGlowColor: "#0F1D3A",
    basePartsTotal: 924,
    initialIssues: 312,
    agents: makeStandardMepAgents(2.1, {
      0: {
        label: "PRESSUR",
        agentName: "STAIR PRESSUR AGENT",
        codeStandard: "IBC 909 · Smoke Control Shaft",
        pathD: "M 412 40 L 412 530 L 348 564 L 285 530",
        cursorPath: [{ x: 412, y: 185 }, { x: 412, y: 360 }, { x: 350, y: 558 }, { x: 412, y: 260 }],
      },
      1: {
        label: "DOAS",
        agentName: "DOAS HVAC AGENT",
        codeStandard: "ASHRAE 90.1 · Sky-Lobby AHU",
        pathD: "M 498 42 L 498 525 L 575 562 L 642 522",
        cursorPath: [{ x: 498, y: 140 }, { x: 498, y: 325 }, { x: 560, y: 545 }, { x: 498, y: 230 }],
      },
      5: {
        label: "BUSWAY",
        agentName: "4000A BUSWAY AGENT",
        codeStandard: "NEC 368 · Vertical Riser",
        pathD: "M 455 58 L 455 545 L 392 580 L 245 496",
        cursorPath: [{ x: 455, y: 210 }, { x: 455, y: 410 }, { x: 392, y: 575 }, { x: 310, y: 530 }],
      },
    }),
    messages: [
      {
        agentId: "sys_5",
        agentLabel: "BUSWAY",
        color: "#A855F7",
        targetTag: "@WTR",
        text: "4000A vertical busway isolated inside 2-hr rated riser shaft W-2 away from PRV station.",
      },
      {
        agentId: "sys_0",
        agentLabel: "PRESSUR",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "stairwell pressurization fan injection points balanced at floors 18, 36, and 54 (0.15 in.wc).",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE",
        color: "#EF4444",
        targetTag: "@WTR",
        text: "high-zone 1500 GPM electric fire pump tied to Floor 32 intermediate break tank.",
      },
      {
        agentId: "sys_1",
        agentLabel: "DOAS",
        color: "#3B82F6",
        targetTag: "@PWR",
        text: "floor 31 mechanical penthouse transfer ductwork cleared structural outrigger truss by 8in.",
      },
    ],
  },
  {
    id: "miami_hotel_resort",
    category: "Buildings & MEP",
    professionTag: "Hospitality & Coastal HVAC",
    shortName: "Miami Coastal Resort Tower",
    locationTitle: "MIAMI, FL · OCEANFRONT RESORT",
    floorsSubtitle: "18 GUEST FLOORS · BALLROOM PODIUM · ROOF CHILLER PLANT",
    shellType: "stacked_floors",
    accentColor: "#2DD4BF",
    bgGlowColor: "#0D242E",
    basePartsTotal: 672,
    initialIssues: 204,
    agents: makeStandardMepAgents(1.52, {
      1: {
        label: "DEHUMID",
        agentName: "DEHUMID AGENT",
        codeStandard: "ASHRAE 62.1 · Salt-Air DOAS",
      },
      3: {
        label: "CHW-LOOP",
        agentName: "CHILLED WTR AGENT",
        codeStandard: "ASHRAE 90.1 · Mag-Bearing Chillers",
      },
    }),
    messages: [
      {
        agentId: "sys_1",
        agentLabel: "DEHUMID",
        color: "#3B82F6",
        targetTag: "@WTR",
        text: "corridor makeup-air enthalpy wheels tuned to 48°F dewpoint to prevent coastal mold.",
      },
      {
        agentId: "sys_3",
        agentLabel: "CHW-LOOP",
        color: "#06B6D4",
        targetTag: "@PWR",
        text: "rooftop 600-ton magnetic-bearing chillers shifted 4ft inboard from HVHZ wind screen.",
      },
      {
        agentId: "sys_4",
        agentLabel: "DRAIN",
        color: "#F97316",
        targetTag: "@FIRE",
        text: "balcony storm overflow scuppers routed clear of Level 3 ballroom sprinkler main.",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE",
        color: "#EF4444",
        targetTag: "@AIR",
        text: "sidewall extended-coverage residential heads aligned in 240 ocean-view suites.",
      },
    ],
  },
  {
    id: "boston_science_hall",
    category: "Buildings & MEP",
    professionTag: "University Lab & Robotics",
    shortName: "University Robotics Hall",
    locationTitle: "BOSTON, MA · ROBOTICS & SCIENCE HALL",
    floorsSubtitle: "4 LAB FLOORS · ATRIUM DISPLACEMENT · 36 FUME HOODS",
    shellType: "clinical_wing",
    accentColor: "#818CF8",
    bgGlowColor: "#141836",
    basePartsTotal: 590,
    initialIssues: 176,
    agents: makeStandardMepAgents(1.34, {
      0: {
        label: "FUME-EXH",
        agentName: "FUME EXHAUST AGENT",
        codeStandard: "ANSI Z9.5 · High-Plume Stacks",
      },
      2: {
        label: "LAB-GAS",
        agentName: "LAB GAS AGENT",
        codeStandard: "NFPA 55 · N2 / Ar / He Manifold",
      },
    }),
    messages: [
      {
        agentId: "sys_0",
        agentLabel: "FUME-EXH",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "stainless-steel fume manifold maintains 3,000 FPM discharge velocity on roof plume fans.",
      },
      {
        agentId: "sys_2",
        agentLabel: "LAB-GAS",
        color: "#EAB308",
        targetTag: "@PWR",
        text: "orbital-welded nitrogen & argon headers separated 18in from robotics 480V bus drops.",
      },
      {
        agentId: "sys_3",
        agentLabel: "WATER",
        color: "#06B6D4",
        targetTag: "@DRN",
        text: "RO/DI lab water loop and acid-neutralization pH tank verified in Basement Mechanical.",
      },
      {
        agentId: "sys_5",
        agentLabel: "POWER",
        color: "#A855F7",
        targetTag: "@FIRE",
        text: "overhead cord-reel grid provisioned with EPO shunt-trip tied to lab fire alarm.",
      },
    ],
  },

  // =========================================================================
  // CATEGORY 2: HEALTHCARE & LABS (3 Blueprints)
  // =========================================================================
  {
    id: "hospital_icu",
    category: "Healthcare & Labs",
    professionTag: "Doctors · Clinical Healthcare",
    shortName: "Level-1 Trauma & ICU Wing",
    locationTitle: "BALTIMORE, MD · LEVEL-1 ICU WING",
    floorsSubtitle: "BASEMENT MEP + ER + 6 CLINICAL FLOORS · MED-GAS",
    shellType: "clinical_wing",
    accentColor: "#22D3EE",
    bgGlowColor: "#0C2133",
    basePartsTotal: 618,
    initialIssues: 194,
    agents: makeStandardMepAgents(1.38, {
      0: {
        label: "NEG-ISO",
        agentName: "ISOLATION EXH AGENT",
        codeStandard: "ASHRAE 170 · 12 ACH Airborne",
      },
      1: {
        label: "HEPA-AIR",
        agentName: "HEPA AIR AGENT",
        codeStandard: "ASHRAE 170 · 99.97% Terminal",
      },
      2: {
        label: "MED-GAS",
        agentName: "MED-GAS O2 AGENT",
        codeStandard: "NFPA 99 · O2 / N2O / Med-Air",
      },
      5: {
        label: "LIFE-PWR",
        agentName: "LIFE-SAFETY PWR",
        codeStandard: "NEC 517 · 10s Essential ATS",
      },
    }),
    messages: [
      {
        agentId: "sys_2",
        agentLabel: "MED-GAS",
        color: "#EAB308",
        targetTag: "@PWR",
        text: "NFPA 99 Zone Valve Box ZVB-4B positioned outside ICU pods 401–412 with 100% visibility.",
      },
      {
        agentId: "sys_0",
        agentLabel: "NEG-ISO",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "negative-pressure isolation rooms locked at -0.02 in.wc differential across anterooms.",
      },
      {
        agentId: "sys_5",
        agentLabel: "LIFE-PWR",
        color: "#A855F7",
        targetTag: "@FIRE",
        text: "Life Safety, Critical, and Equipment branches segregated in dedicated 2-hr risers (NEC 517).",
      },
      {
        agentId: "sys_3",
        agentLabel: "WATER",
        color: "#06B6D4",
        targetTag: "@DRN",
        text: "Legionella-safe 140°F recirculation loop + point-of-use thermostatic mixing valves verified.",
      },
    ],
  },
  {
    id: "surgical_suite",
    category: "Healthcare & Labs",
    professionTag: "Surgeons · Hybrid OR & MRI",
    shortName: "Hybrid Cardiac Surgical Suite",
    locationTitle: "CLEVELAND, OH · HYBRID CARDIAC OR SUITE",
    floorsSubtitle: "4 LAMINAR-FLOW ORs · SHIELDED 3T MRI · STERILE CORE",
    shellType: "clinical_wing",
    accentColor: "#34D399",
    bgGlowColor: "#0B2427",
    basePartsTotal: 548,
    initialIssues: 162,
    agents: makeStandardMepAgents(1.25, {
      0: {
        label: "WAGD-VAC",
        agentName: "ANESTHESIA VAC",
        codeStandard: "NFPA 99 · WAGD Scavenger",
      },
      1: {
        label: "LAMINAR",
        agentName: "LAMINAR DIFFUSER",
        codeStandard: "ASHRAE 170 · 20 ACH Class C",
      },
      2: {
        label: "O2-N2O",
        agentName: "SURGICAL GAS",
        codeStandard: "NFPA 99 · Boom Manifold",
      },
      5: {
        label: "ISO-PWR",
        agentName: "ISOLATED PWR",
        codeStandard: "NEC 517.160 · LIM Panel",
      },
    }),
    messages: [
      {
        agentId: "sys_1",
        agentLabel: "LAMINAR",
        color: "#3B82F6",
        targetTag: "@PWR",
        text: "10×10 ft laminar HEPA diffuser array cleared robotic C-arm ceiling boom tracks by 3.5in.",
      },
      {
        agentId: "sys_5",
        agentLabel: "ISO-PWR",
        color: "#A855F7",
        targetTag: "@AIR",
        text: "isolated power panels with Line Isolation Monitors (LIM) positioned outside RF-shielded MRI bay.",
      },
      {
        agentId: "sys_0",
        agentLabel: "WAGD-VAC",
        color: "#E2E8F0",
        targetTag: "@GAS",
        text: "dual-redundant liquid-ring vacuum & WAGD risers routed through Sterile Core chase.",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE",
        color: "#EF4444",
        targetTag: "@PWR",
        text: "non-ferrous copper sprinkler branch + non-magnetic heads installed inside 5-Gauss MRI zone.",
      },
    ],
  },
  {
    id: "biopharma_cleanroom",
    category: "Healthcare & Labs",
    professionTag: "Biopharma & Cleanroom Eng.",
    shortName: "ISO-5 Biopharma Cleanroom",
    locationTitle: "SAN DIEGO, CA · ISO-5 BIOPHARMA LAB",
    floorsSubtitle: "ASEPTIC FILL SUITE · WFI LOOP · WALKABLE CEILING PLENUM",
    shellType: "cleanroom_fab",
    accentColor: "#A78BFA",
    bgGlowColor: "#171331",
    basePartsTotal: 695,
    initialIssues: 148,
    agents: makeStandardMepAgents(1.58, {
      0: {
        label: "BIOSAFE",
        agentName: "HEPA EXH AGENT",
        codeStandard: "ISO 14644 · Bag-In/Bag-Out",
      },
      1: {
        label: "FFU-AIR",
        agentName: "FAN FILTER UNIT",
        codeStandard: "ISO-5 · 60 ACH Unidirectional",
      },
      2: {
        label: "CO2-N2",
        agentName: "PURE GAS AGENT",
        codeStandard: "ASME BPE · 316L Electropolish",
      },
      3: {
        label: "WFI-H2O",
        agentName: "WFI WATER AGENT",
        codeStandard: "USP <1231> · 80°C Sanitized",
      },
    }),
    messages: [
      {
        agentId: "sys_3",
        agentLabel: "WFI-H2O",
        color: "#06B6D4",
        targetTag: "@DRN",
        text: "316L orbital-welded WFI loop verified 0 dead-legs (<1.5D) across all 14 bioreactor drops.",
      },
      {
        agentId: "sys_1",
        agentLabel: "FFU-AIR",
        color: "#3B82F6",
        targetTag: "@EXH",
        text: "ISO-5 → ISO-7 → ISO-8 pressure cascade balanced (+15 Pa per airlock step).",
      },
      {
        agentId: "sys_0",
        agentLabel: "BIOSAFE",
        color: "#E2E8F0",
        targetTag: "@FIRE",
        text: "Bag-In/Bag-Out HEPA housings positioned on walkable ceiling catwalk with 42in clearance.",
      },
      {
        agentId: "sys_5",
        agentLabel: "POWER",
        color: "#A855F7",
        targetTag: "@WTR",
        text: "N+1 rotary UPS feeds all aseptic isolators and continuous particle-counter telemetry.",
      },
    ],
  },

  // =========================================================================
  // CATEGORY 3: ENERGY & DATA CENTERS (3 Blueprints)
  // =========================================================================
  {
    id: "data_center",
    category: "Energy & Data Centers",
    professionTag: "Hyperscale AI Infrastructure",
    shortName: "48MW AI GPU Data Center",
    locationTitle: "ASHBURN, VA · 48MW AI DATA CENTER",
    floorsSubtitle: "CHILLER PLANT + 2 LIQUID-COOLED HALLS + DUAL 480V BUSWAY",
    shellType: "data_hall",
    accentColor: "#38BDF8",
    bgGlowColor: "#0B1B30",
    basePartsTotal: 785,
    initialIssues: 142,
    agents: makeStandardMepAgents(1.78, {
      0: {
        label: "HOT-AISLE",
        agentName: "HOT-AISLE AGENT",
        codeStandard: "ASHRAE TC 9.9 · Containment",
        pathD: "M 220 265 L 690 265 L 690 365 L 220 365",
        cursorPath: [{ x: 310, y: 265 }, { x: 540, y: 265 }, { x: 640, y: 365 }, { x: 370, y: 365 }],
      },
      1: {
        label: "CRAH-AIR",
        agentName: "CRAH AIR AGENT",
        codeStandard: "Tier IV · N+2 Perimeter Cooling",
      },
      2: {
        label: "FIBER",
        agentName: "800G FIBER AGENT",
        codeStandard: "TIA-942 · Overhead Mesh Tray",
        pathD: "M 180 415 L 440 285 L 745 435 L 475 565 Z",
        cursorPath: [{ x: 310, y: 350 }, { x: 580, y: 355 }, { x: 610, y: 500 }, { x: 340, y: 495 }],
      },
      3: {
        label: "LIQ-CDU",
        agentName: "LIQUID COOLING",
        codeStandard: "OCP · Direct-to-Chip PG25",
      },
      5: {
        label: "480V-BUS",
        agentName: "480V BUSWAY A/B",
        codeStandard: "Tier IV · 2N Redundant Power",
      },
      6: {
        label: "VESDA",
        agentName: "VESDA + NOVEC",
        codeStandard: "NFPA 2001 · Clean Agent",
      },
    }),
    messages: [
      {
        agentId: "sys_3",
        agentLabel: "LIQ-CDU",
        color: "#06B6D4",
        targetTag: "@PWR",
        text: "1.4MW Coolant Distribution Units (CDUs) routed under raised floor 24in away from A/B busways.",
      },
      {
        agentId: "sys_5",
        agentLabel: "480V-BUS",
        color: "#A855F7",
        targetTag: "@FIB",
        text: "dual 2N 800A overhead track busways maintained 18in EMI clearance from 800G spine fiber tray.",
      },
      {
        agentId: "sys_6",
        agentLabel: "VESDA",
        color: "#EF4444",
        targetTag: "@AIR",
        text: "VESDA laser aspirating sampling pipes aligned across all 12 GPU pod hot-aisle returns.",
      },
      {
        agentId: "sys_0",
        agentLabel: "HOT-AISLE",
        color: "#E2E8F0",
        targetTag: "@WTR",
        text: "rack-level 120kW heat rejection balanced across 8 closed-loop dry coolers on roof deck.",
      },
    ],
  },
  {
    id: "solar_bess_substation",
    category: "Energy & Data Centers",
    professionTag: "Renewable Energy & Grid Eng.",
    shortName: "120MWh Solar + BESS Microgrid",
    locationTitle: "AUSTIN, TX · 120MWh SOLAR & BESS GRID",
    floorsSubtitle: "PV CARPORT ARRAYS · 24 LFP BATTERY SKIDS · 34.5kV SUBSTATION",
    shellType: "microgrid_array",
    accentColor: "#FACC15",
    bgGlowColor: "#1C1B0E",
    basePartsTotal: 642,
    initialIssues: 118,
    agents: makeStandardMepAgents(1.46, {
      0: {
        label: "THERMAL",
        agentName: "THERMAL VENT",
        codeStandard: "NFPA 855 · Deflagration Vent",
      },
      1: {
        label: "SCADA",
        agentName: "SCADA TELEMETRY",
        codeStandard: "IEEE 1547 · Grid-Forming EMS",
      },
      2: {
        label: "PV-DC",
        agentName: "1500V PV DC",
        codeStandard: "NEC 690 · String Combiners",
      },
      3: {
        label: "GLYCOL",
        agentName: "BESS CHILLER",
        codeStandard: "UL 9540A · Thermal Loop",
      },
      4: {
        label: "GROUND",
        agentName: "GROUNDING GRID",
        codeStandard: "IEEE 80 · Copper Step-Touch",
      },
      5: {
        label: "34.5kV",
        agentName: "34.5kV SWITCH",
        codeStandard: "NESC · MV Underground Duct",
      },
      6: {
        label: "FIRE-855",
        agentName: "NFPA-855 FIRE",
        codeStandard: "NFPA 855 · 10ft Separation",
      },
    }),
    messages: [
      {
        agentId: "sys_5",
        agentLabel: "34.5kV",
        color: "#A855F7",
        targetTag: "@PV",
        text: "concrete-encased 34.5kV MV ductbank maintains 36in burial depth beneath service drive.",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE-855",
        color: "#EF4444",
        targetTag: "@WTR",
        text: "10ft radiant heat separation verified between all 24 LFP battery containers + 2500 GPM hydrant ring.",
      },
      {
        agentId: "sys_2",
        agentLabel: "PV-DC",
        color: "#EAB308",
        targetTag: "@SCADA",
        text: "1500V DC combiner home-runs balanced across 6 grid-forming central inverters.",
      },
      {
        agentId: "sys_4",
        agentLabel: "GROUND",
        color: "#F97316",
        targetTag: "@PWR",
        text: "4/0 bare copper ground mesh bonded to all inverter pads (< 1.2 Ohm measured resistance).",
      },
    ],
  },
  {
    id: "semiconductor_fab",
    category: "Energy & Data Centers",
    professionTag: "Semiconductor Fab & Process",
    shortName: "2nm Semiconductor Sub-Fab",
    locationTitle: "PHOENIX, AZ · 2nm SEMICONDUCTOR FAB",
    floorsSubtitle: "EUV LITHOGRAPHY BAY · WAFFLE DECK · ULTRA-PURE SUB-FAB",
    shellType: "cleanroom_fab",
    accentColor: "#C084FC",
    bgGlowColor: "#1A1130",
    basePartsTotal: 1120,
    initialIssues: 264,
    agents: makeStandardMepAgents(2.54, {
      0: {
        label: "SCRUB-EX",
        agentName: "ACID SCRUBBER",
        codeStandard: "SEMI S2 · FRP Acid Exhaust",
      },
      1: {
        label: "ULPA-AIR",
        agentName: "ISO-3 ULPA AIR",
        codeStandard: "ISO 14644 · 0.1µm ULPA",
      },
      2: {
        label: "SPEC-GAS",
        agentName: "EUV H2 / N2 GAS",
        codeStandard: "SEMI F19 · Double-Contained",
      },
      3: {
        label: "UPW-18M",
        agentName: "18.2MΩ UPW LOOP",
        codeStandard: "ASTM D5127 · PVDF Loop",
      },
      4: {
        label: "SLURRY",
        agentName: "CMP DRAIN AGENT",
        codeStandard: "HF / Slurry Segregated",
      },
      5: {
        label: "CLEAN-HV",
        agentName: "SAG-FREE POWER",
        codeStandard: "SEMI F47 · Flywheel Ride-Thru",
      },
      6: {
        label: "GAS-DET",
        agentName: "TOXIC GAS + FIRE",
        codeStandard: "IFC 2703 · Life Safety",
      },
    }),
    messages: [
      {
        agentId: "sys_3",
        agentLabel: "UPW-18M",
        color: "#06B6D4",
        targetTag: "@DRN",
        text: "18.2 MΩ·cm PVDF ultra-pure water risers routed through waffle slab penetrations W-14 to W-28.",
      },
      {
        agentId: "sys_2",
        agentLabel: "SPEC-GAS",
        color: "#EAB308",
        targetTag: "@FIRE",
        text: "coaxial nitrogen-purged EUV hydrogen supply locked to continuous optical LEL detectors.",
      },
      {
        agentId: "sys_5",
        agentLabel: "CLEAN-HV",
        color: "#A855F7",
        targetTag: "@AIR",
        text: "SEMI F47 voltage-sag ride-through isolated for 4 EUV scanner pedestals.",
      },
      {
        agentId: "sys_0",
        agentLabel: "SCRUB-EX",
        color: "#E2E8F0",
        targetTag: "@SLURRY",
        text: "FRP acid-exhaust mains sloped 1/8in/ft back to wet scrubber knock-out pots.",
      },
    ],
  },

  // =========================================================================
  // CATEGORY 4: TRADES, AUTO & TIMBER (4 Blueprints)
  // =========================================================================
  {
    id: "timber_tower",
    category: "Trades, Auto & Timber",
    professionTag: "Carpenters · Mass Timber",
    shortName: "Mass Timber Mixed-Use Tower",
    locationTitle: "SEATTLE, WA · MASS TIMBER MIXED-USE",
    floorsSubtitle: "PARKING + RETAIL + 8 CROSS-LAMINATED TIMBER FLOORS",
    shellType: "timber_residence",
    accentColor: "#F59E0B",
    bgGlowColor: "#21190F",
    basePartsTotal: 512,
    initialIssues: 219,
    agents: makeStandardMepAgents(1.15, {
      0: {
        label: "CLT-PEN",
        agentName: "TIMBER PENETR",
        codeStandard: "IBC Type IV-B · Char Seal",
      },
      1: {
        label: "ERV-AIR",
        agentName: "ERV VENT AGENT",
        codeStandard: "ASHRAE 62.2 · Low-Profile",
      },
      3: {
        label: "RADIANT",
        agentName: "RADIANT HYDRON",
        codeStandard: "PEX-a Slab · Heat Pump",
      },
    }),
    messages: [
      {
        agentId: "sys_0",
        agentLabel: "CLT-PEN",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "CNC pre-cut glulam beam openings reinforced > 2.5× depth from column bearing seats.",
      },
      {
        agentId: "sys_3",
        agentLabel: "RADIANT",
        color: "#06B6D4",
        targetTag: "@DRN",
        text: "hydronic PEX-a radiant loops routed above acoustic mat in 2in gypsum topping slab.",
      },
      {
        agentId: "sys_6",
        agentLabel: "FIRE",
        color: "#EF4444",
        targetTag: "@CLT",
        text: "intumescent firestop collars assigned to all 148 vertical CLT floor penetrations.",
      },
      {
        agentId: "sys_5",
        agentLabel: "POWER",
        color: "#A855F7",
        targetTag: "@AIR",
        text: "conduit chases consolidated inside gypsum-lined corridor soffits to keep exposed wood clean.",
      },
    ],
  },
  {
    id: "ev_auto_service_bay",
    category: "Trades, Auto & Timber",
    professionTag: "Auto Mechanics · EV Service",
    shortName: "EV & Auto Diagnostics Service Bay",
    locationTitle: "DETROIT, MI · EV & AUTO SERVICE CENTER",
    floorsSubtitle: "12 HYDRAULIC LIFTS · 800V BATTERY LAB · PAINT & EXHAUST",
    shellType: "auto_service_bay",
    accentColor: "#FB923C",
    bgGlowColor: "#22150D",
    basePartsTotal: 468,
    initialIssues: 134,
    agents: makeStandardMepAgents(1.06, {
      0: {
        label: "TAILPIPE",
        agentName: "EXH EXTRACTOR",
        codeStandard: "IMC 502.14 · Reel Extraction",
      },
      1: {
        label: "COMP-AIR",
        agentName: "175PSI AIR LINE",
        codeStandard: "ASME B31.3 · Aluminum Loop",
      },
      2: {
        label: "HYDR-LFT",
        agentName: "HYDRAULIC LIFT",
        codeStandard: "ALI/ALCTV · 12K-lb 2-Post",
      },
      3: {
        label: "OIL-COOL",
        agentName: "FLUID DISPENSE",
        codeStandard: "NFPA 30A · Overhead Reels",
      },
      4: {
        label: "OIL-SEP",
        agentName: "OIL/WATER SEP",
        codeStandard: "IPC 1003 · Trench Intercept",
      },
      5: {
        label: "HV-800V",
        agentName: "800V EV CHARGER",
        codeStandard: "NEC 625 · 150kW DC Fast",
      },
      6: {
        label: "LI-FIRE",
        agentName: "EV THERMAL FIRE",
        codeStandard: "NFPA 88A · Isolation Bay",
      },
    }),
    messages: [
      {
        agentId: "sys_5",
        agentLabel: "HV-800V",
        color: "#A855F7",
        targetTag: "@HYDR",
        text: "insulated 800V battery pack table + dielectric safety zone cleared Bays 9–12 overhead cranes.",
      },
      {
        agentId: "sys_1",
        agentLabel: "COMP-AIR",
        color: "#3B82F6",
        targetTag: "@OIL",
        text: "175 PSI compressed-air ring pitched 1/4in per 10ft with automatic moisture drops at every lift.",
      },
      {
        agentId: "sys_4",
        agentLabel: "OIL-SEP",
        color: "#F97316",
        targetTag: "@FIRE",
        text: "bay trench drains routed to 1,500-gallon oil/sand interceptor before municipal sanitary tie-in.",
      },
      {
        agentId: "sys_0",
        agentLabel: "TAILPIPE",
        color: "#E2E8F0",
        targetTag: "@AIR",
        text: "spring-retractable high-temp exhaust reels synchronized with bay CO/NO2 demand sensors.",
      },
    ],
  },
  {
    id: "custom_smart_residence",
    category: "Trades, Auto & Timber",
    professionTag: "Electricians · Plumbers · Carpenters",
    shortName: "Net-Zero Smart Residence",
    locationTitle: "DENVER, CO · NET-ZERO SMART HOME",
    floorsSubtitle: "CUSTOM TIMBER FRAME · GEOTHERMAL · 200A SOLAR + EV",
    shellType: "timber_residence",
    accentColor: "#10B981",
    bgGlowColor: "#0C221A",
    basePartsTotal: 342,
    initialIssues: 89,
    agents: makeStandardMepAgents(0.78, {
      0: {
        label: "FRAMING",
        agentName: "CARPENTRY AGENT",
        codeStandard: "IRC R602 · Timber Truss",
      },
      1: {
        label: "HEAT-PMP",
        agentName: "GEOTHERMAL HVAC",
        codeStandard: "ACCA Manual J · Ducted HP",
      },
      2: {
        label: "SOLAR-PV",
        agentName: "SOLAR + WALL",
        codeStandard: "NEC 706 · 14kW + 27kWh",
      },
      3: {
        label: "PEX-H2O",
        agentName: "MANIFOLD PLUMB",
        codeStandard: "IPC · Homerun PEX-a",
      },
      4: {
        label: "DWV-VENT",
        agentName: "DWV PLUMBING",
        codeStandard: "IPC 704 · Cast Iron Quiet",
      },
      5: {
        label: "200A-PNL",
        agentName: "SMART 200A PNL",
        codeStandard: "NEC 210 · Span Load Mgmt",
      },
      6: {
        label: "RES-13D",
        agentName: "NFPA-13D FIRE",
        codeStandard: "NFPA 13D · Concealed Heads",
      },
    }),
    messages: [
      {
        agentId: "sys_0",
        agentLabel: "FRAMING",
        color: "#E2E8F0",
        targetTag: "@HVAC",
        text: "open-web floor trusses spaced 19.2in OC leaving full 14in chase for main heat-pump trunk.",
      },
      {
        agentId: "sys_5",
        agentLabel: "200A-PNL",
        color: "#A855F7",
        targetTag: "@PV",
        text: "200A smart breaker panel wired with automated EV load shedding + whole-home battery backup.",
      },
      {
        agentId: "sys_3",
        agentLabel: "PEX-H2O",
        color: "#06B6D4",
        targetTag: "@DWV",
        text: "central brass PEX manifold placed in insulated mechanical closet for 3-second hot water.",
      },
      {
        agentId: "sys_6",
        agentLabel: "RES-13D",
        color: "#EF4444",
        targetTag: "@FRM",
        text: "concealed flat-plate residential sprinklers centered cleanly between vaulted cedar beams.",
      },
    ],
  },
  {
    id: "automated_fulfillment",
    category: "Trades, Auto & Timber",
    professionTag: "Industrial Robotics & Logistics",
    shortName: "Automated Robotics Warehouse",
    locationTitle: "MEMPHIS, TN · ROBOTICS LOGISTICS HUB",
    floorsSubtitle: "45FT CLEAR HEIGHT · 6-TIER AS/RS RACKING · ESFR FIRE",
    shellType: "data_hall",
    accentColor: "#F472B6",
    bgGlowColor: "#241126",
    basePartsTotal: 710,
    initialIssues: 165,
    agents: makeStandardMepAgents(1.62, {
      0: {
        label: "HVLS-FAN",
        agentName: "HVLS AIR AGENT",
        codeStandard: "NFPA 13 · Fan Interlock",
      },
      1: {
        label: "CONVEYOR",
        agentName: "SORTATION AGENT",
        codeStandard: "ASME B20.1 · 4-Level Belt",
      },
      2: {
        label: "AMR-CHRG",
        agentName: "ROBOT CHARGING",
        codeStandard: "NEC 625 · 48V Fleet Docks",
      },
      6: {
        label: "ESFR-K25",
        agentName: "ESFR FIRE AGENT",
        codeStandard: "FM Global 2-0 · K-25.2",
      },
    }),
    messages: [
      {
        agentId: "sys_6",
        agentLabel: "ESFR-K25",
        color: "#EF4444",
        targetTag: "@HVLS",
        text: "K-25.2 ESFR ceiling grid maintains 36in unobstructed deflector clearance above 40ft AS/RS racks.",
      },
      {
        agentId: "sys_0",
        agentLabel: "HVLS-FAN",
        color: "#E2E8F0",
        targetTag: "@FIRE",
        text: "18 HVLS ceiling fans wired to fire-alarm relay for instant shutoff on waterflow switch trip.",
      },
      {
        agentId: "sys_2",
        agentLabel: "AMR-CHRG",
        color: "#EAB308",
        targetTag: "@PWR",
        text: "120 autonomous mobile robot charging bays distributed evenly across 480V sub-panels.",
      },
      {
        agentId: "sys_1",
        agentLabel: "CONVEYOR",
        color: "#3B82F6",
        targetTag: "@DRN",
        text: "mezzanine sortation support columns shifted 18in clear of storm-leader floor cleanouts.",
      },
    ],
  },

  // =========================================================================
  // CATEGORY 5: AEROSPACE & INFRASTRUCTURE (2 Blueprints)
  // =========================================================================
  {
    id: "aviation_mro_hangar",
    category: "Aerospace & Infrastructure",
    professionTag: "Pilots · Aviation MRO Eng.",
    shortName: "Widebody Aircraft MRO Hangar",
    locationTitle: "ATLANTA, GA · WIDEBODY MRO HANGAR",
    floorsSubtitle: "280FT CLEAR-SPAN TRUSS · 400Hz GPU PITS · FOAM SUPPRESS",
    shellType: "hangar_vault",
    accentColor: "#38BDF8",
    bgGlowColor: "#0B1D2E",
    basePartsTotal: 684,
    initialIssues: 158,
    agents: makeStandardMepAgents(1.55, {
      0: {
        label: "HGR-VENT",
        agentName: "PAINT/FUME VENT",
        codeStandard: "NFPA 409 · Lower Exhaust",
      },
      1: {
        label: "BLEED-AIR",
        agentName: "PRE-COND AIR",
        codeStandard: "400Hz PCA · Pit Hose Reel",
      },
      2: {
        label: "CRANE-OH",
        agentName: "BRIDGE CRANE",
        codeStandard: "CMAA 70 · 15-Ton Tele-Platform",
      },
      3: {
        label: "FUEL-SEP",
        agentName: "JET-A INTERCEPT",
        codeStandard: "NFPA 409 · Flame Trap Drain",
      },
      4: {
        label: "TRENCH",
        agentName: "HANGAR TRENCH",
        codeStandard: "IPC · 2000 GPM Spill Pit",
      },
      5: {
        label: "400Hz-GPU",
        agentName: "400Hz GPU PIT",
        codeStandard: "NEC 513 · Class I Div 2",
      },
      6: {
        label: "HI-EX-FM",
        agentName: "HI-EX FOAM FIRE",
        codeStandard: "NFPA 409 · Group I Hangar",
      },
    }),
    messages: [
      {
        agentId: "sys_6",
        agentLabel: "HI-EX-FM",
        color: "#EF4444",
        targetTag: "@CRANE",
        text: "NFPA 409 high-expansion foam generators positioned above 280ft truss clear of tail-dock crane.",
      },
      {
        agentId: "sys_5",
        agentLabel: "400Hz-GPU",
        color: "#A855F7",
        targetTag: "@FUEL",
        text: "all under-wing 400Hz GPU pits sealed Class I Div 2 explosion-proof (NEC 513) within 18in of slab.",
      },
      {
        agentId: "sys_3",
        agentLabel: "FUEL-SEP",
        color: "#06B6D4",
        targetTag: "@TRENCH",
        text: "flame-arresting trench drains routed to 40,000-gallon Jet-A foam containment basin.",
      },
      {
        agentId: "sys_1",
        agentLabel: "BLEED-AIR",
        color: "#3B82F6",
        targetTag: "@VENT",
        text: "aircraft cabin Pre-Conditioned Air (PCA) trenches balanced for dual widebody nose positions.",
      },
    ],
  },
  {
    id: "metro_transit_station",
    category: "Aerospace & Infrastructure",
    professionTag: "Civil · Rail & Tunnel Eng.",
    shortName: "Underground Metro Rail Station",
    locationTitle: "CHICAGO, IL · UNDERGROUND METRO HUB",
    floorsSubtitle: "TWIN BORE TUNNELS · JET FANS · 750V DC TRACTION POWER",
    shellType: "metro_tunnel",
    accentColor: "#22D3EE",
    bgGlowColor: "#0D1B2A",
    basePartsTotal: 836,
    initialIssues: 228,
    agents: makeStandardMepAgents(1.9, {
      0: {
        label: "JET-FAN",
        agentName: "TUNNEL JET FAN",
        codeStandard: "NFPA 130 · Smoke Purge",
      },
      1: {
        label: "CONC-AIR",
        agentName: "PLATFORM HVAC",
        codeStandard: "ASHRAE · Under-Platform Exh",
      },
      2: {
        label: "CBTC-SIG",
        agentName: "CBTC SIGNALING",
        codeStandard: "IEEE 1474 · Dual Fiber",
      },
      3: {
        label: "SUMP-PMP",
        agentName: "TUNNEL DEWATER",
        codeStandard: "Duplex 800 GPM Sump",
      },
      4: {
        label: "SEEP-DRN",
        agentName: "TRACK DRAINAGE",
        codeStandard: "Invert Culvert · 1% Grade",
      },
      5: {
        label: "750V-DC",
        agentName: "750V TRACTION",
        codeStandard: "NFPA 130 · Third-Rail Sub",
      },
      6: {
        label: "DRY-STND",
        agentName: "TUNNEL STANDPIPE",
        codeStandard: "NFPA 130 · 6in Fire Main",
      },
    }),
    messages: [
      {
        agentId: "sys_0",
        agentLabel: "JET-FAN",
        color: "#E2E8F0",
        targetTag: "@SIG",
        text: "12 reversible 1,200 N tunnel jet fans verified above dynamic train envelope (NFPA 130).",
      },
      {
        agentId: "sys_5",
        agentLabel: "750V-DC",
        color: "#A855F7",
        targetTag: "@SUMP",
        text: "750V DC traction feeder cables isolated in fiberglass trough above tunnel flood watermark.",
      },
      {
        agentId: "sys_2",
        agentLabel: "CBTC-SIG",
        color: "#EAB308",
        targetTag: "@PWR",
        text: "redundant A/B wayside CBTC radio & signaling fiber routed on opposite tunnel walls.",
      },
      {
        agentId: "sys_6",
        agentLabel: "DRY-STND",
        color: "#EF4444",
        targetTag: "@DRN",
        text: "6in stainless standpipe outlets spaced every 200ft along emergency egress walkway.",
      },
    ],
  },
]

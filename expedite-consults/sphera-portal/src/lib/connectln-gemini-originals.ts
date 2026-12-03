/**
 * ConnectLn Native Gemini Omni 1.2 Flash HD Originals Registry
 *
 * Replaces flagship third-party YouTube embeds directly with 100% native,
 * broadcast-grade 30-second HD 16:9 ConnectLn MP4 documentaries (with native synced
 * narration + foley audio and matched HD posters) across the Home Feed,
 * The Wheel, ConnectLn Studio Player, Learning, and Noctis Live Translation.
 */

import type { Post } from "./connectln-data"

export interface ConnectLnGeminiOriginal {
  youtubeId: string
  slug: string
  mp4Url: string
  posterUrl: string
  title: string
  speaker: string
  speakerHeadline: string
  speakerAvatar: string
  enclaveId: string
  professionId: string
  durationLabel: string
  modelBadge: string
  narratorScript: string
  takeaways: string[]
  hashtags: string[]
  transcriptSegments: Array<{ timestamp: string; startSec: number; text: string }>
}

export const CONNECTLN_GEMINI_ORIGINALS: ConnectLnGeminiOriginal[] = [
  {
    youtubeId: "s84MJ7b1GNo",
    slug: "carpenter-joinery-gemini",
    mp4Url: "/videos/connectln-gemini/carpenter-joinery-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/carpenter-joinery-gemini-poster.jpg",
    title: "Master Carpenter Joinery & Heavy Timber Framing",
    speaker: "Hank Sterling",
    speakerHeadline: "Master Joiner & Heavy Timber Framing Lead · ConnectLn Studio",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "carpenter",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load. Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners. Once the oak pegs are seated, trimming them flush and checking the shoulder with a framing square verifies exact ninety-degree alignment. Built to carry structural loads for generations, that is true heavy timber craftsmanship.",
    takeaways: [
      "Flat-pared oak tenon cheeks ensure full bearing across heavy mortise shoulders under structural load.",
      "Drawbored tapered oak pegs pull timber joints permanently tight without metal fasteners.",
      "Flush-cut peg finishing preserves wood grain continuity across architectural trusses.",
    ],
    hashtags: ["#Carpentry", "#TimberFraming", "#Woodworking", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Once the oak pegs are seated, trimming them flush and checking the shoulder with a framing square verifies exact ninety-degree alignment.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Built to carry structural loads for generations, that is true heavy timber craftsmanship.",
      },
    ],
  },
  {
    youtubeId: "Tsok2MiPtHY",
    slug: "lineman-highvoltage-gemini",
    mp4Url: "/videos/connectln-gemini/lineman-highvoltage-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/lineman-highvoltage-gemini-poster.jpg",
    title: "Lineman Apprenticeship & High-Voltage Linework",
    speaker: "Travis Callahan, IBEW",
    speakerHeadline: "Journeyman High-Voltage Lineman & Utility Grid Trainer",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "lineman",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses. Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators. After confirming zero stray potential and securing protective line covers, the crew verifies every insulator tie and communicates clearance to ground support. Disciplined safety checks keep power flowing reliably to every home and business on the grid.",
    takeaways: [
      "Pre-climb air-roll inspection of Class 2/3 insulated rubber gloves and NFPA 70E arc-rated FR apparel.",
      "Fiberglass hot-stick isolation maintains minimum approach distance on energized cutout switches.",
      "Elevated bucket inspection of ceramic insulators prevents distribution feeder flashovers.",
    ],
    hashtags: ["#Lineman", "#HighVoltage", "#IBEW", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "After confirming zero stray potential and securing protective line covers, the crew verifies every insulator tie and communicates clearance to ground support.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Disciplined safety checks keep power flowing reliably to every home and business on the grid.",
      },
    ],
  },
  {
    youtubeId: "gDozp7t7A0Y",
    slug: "electrician-panel-upgrade-gemini",
    mp4Url: "/videos/connectln-gemini/electrician-panel-upgrade-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/electrician-panel-upgrade-gemini-poster.jpg",
    title: "200A & 400A Electrical Service Panel Upgrades",
    speaker: "Dustin Stelzer, Master Electrician",
    speakerHeadline: "Licensed Master Electrician · NEC 2026 Service & Grounding Authority",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "electrician",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand. Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel. Confirming calibrated lug torque, solid grounding electrode bonding, and a clear circuit directory prepares the entire installation for first-pass inspection. Clean workmanship and exact torque standards deliver a safe, dependable electrical service for decades.",
    takeaways: [
      "Score-free stripping of 2/0–4/0 AWG copper service feeders preserves full ampacity.",
      "Calibrated torque wrench verification per NEC 110.14(D) eliminates lug thermal hot spots.",
      "Clean conductor routing and grounding electrode bonding ensure first-pass AHJ inspection.",
    ],
    hashtags: ["#Electrician", "#ElectricalPanel", "#NEC2026", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Confirming calibrated lug torque, solid grounding electrode bonding, and a clear circuit directory prepares the entire installation for first-pass inspection.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Clean workmanship and exact torque standards deliver a safe, dependable electrical service for decades.",
      },
    ],
  },
  {
    youtubeId: "8lg5_PEVMso",
    slug: "welder-6g-pipe-gemini",
    mp4Url: "/videos/connectln-gemini/welder-6g-pipe-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/welder-6g-pipe-gemini-poster.jpg",
    title: "Certified 6G Pipe Welding & Non-Destructive Testing",
    speaker: "Elena Morales, CWI",
    speakerHeadline: "AWS Certified 6G Pipe Welder & NDT Inspection Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "pipefitter_welder",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference. Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects. Scanning the finished weld circumference with an ultrasonic gauge confirms complete root fusion, uniform reinforcement, and zero internal voids. Verified to ASME Section Nine standards, every pass holds steady under high-pressure service.",
    takeaways: [
      "45-degree fixed 6G TIG walking-the-cup control achieves uniform root-to-cap fusion.",
      "Argon purge shielding prevents sugaring and oxidation on high-pressure alloy pipe.",
      "Ultrasonic (UT) and dye-penetrant NDT confirm zero subsurface porosity per ASME Section IX.",
    ],
    hashtags: ["#PipeWelding", "#6GTest", "#TIGWelding", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Scanning the finished weld circumference with an ultrasonic gauge confirms complete root fusion, uniform reinforcement, and zero internal voids.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Verified to ASME Section Nine standards, every pass holds steady under high-pressure service.",
      },
    ],
  },
  {
    youtubeId: "DQrtax63_gI",
    slug: "hvac-chiller-diagnostics-gemini",
    mp4Url: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini-poster.jpg",
    title: "Commercial HVAC Blueprint & Chiller Diagnostics",
    speaker: "Bryan Orr, HVAC/R Master",
    speakerHeadline: "Commercial Chiller Plant & MEP Controls Superintendent",
    speakerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "hvac_technician",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications. Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast. Comparing live condenser approach temperatures and subcooling values against manufacturer charts confirms balanced heat transfer and peak chiller efficiency. Systematic blueprint diagnostics prevent costly downtime and keep commercial buildings running efficiently.",
    takeaways: [
      "Blueprint-to-rooftop walkaround spots oil staining, insulation breaches, and valve misalignments.",
      "Live digital manifold saturation, superheat, and subcooling readings isolate charge vs. flow faults.",
      "Compressor acoustic checks catch bearing wear and liquid slugging before catastrophic failure.",
    ],
    hashtags: ["#HVAC", "#ChillerDiagnostics", "#EPA608", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Comparing live condenser approach temperatures and subcooling values against manufacturer charts confirms balanced heat transfer and peak chiller efficiency.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Systematic blueprint diagnostics prevent costly downtime and keep commercial buildings running efficiently.",
      },
    ],
  },
  {
    youtubeId: "gZT9y0Ougao",
    slug: "solar-pv-grid-gemini",
    mp4Url: "/videos/connectln-gemini/solar-pv-grid-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/solar-pv-grid-gemini-poster.jpg",
    title: "Utility-Scale Solar PV Inverter & Grid Interconnection",
    speaker: "Nadia Benali, PE",
    speakerHeadline: "Clean Energy Grid Interconnection & Utility Solar Engineer",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "solar_installer",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid. Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage. With three-phase voltage balanced and anti-islanding protection verified, the inverter synchronizes cleanly to export utility-grade solar energy. Careful interconnection testing ensures clean solar generation integrates safely into the regional power grid.",
    takeaways: [
      "String-by-string DC combiner polarity and insulation resistance checks prior to energization.",
      "Thermal imaging and multimeter busbar verification across central inverter cabinets.",
      "IEEE 1547 anti-islanding relay testing protects utility line crews during grid outages.",
    ],
    hashtags: ["#SolarPV", "#CleanEnergy", "#GridInterconnect", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "With three-phase voltage balanced and anti-islanding protection verified, the inverter synchronizes cleanly to export utility-grade solar energy.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Careful interconnection testing ensures clean solar generation integrates safely into the regional power grid.",
      },
    ],
  },
  {
    youtubeId: "6Ixvw0PpE6s",
    slug: "physician-pocus-gemini",
    mp4Url: "/videos/connectln-gemini/physician-pocus-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/physician-pocus-gemini-poster.jpg",
    title: "Attending Physician Briefing: Bedside POCUS Ultrasound & Sepsis Bundle",
    speaker: "Dr. Marcus Holloway, MD, FACP",
    speakerHeadline: "Board-Certified Attending Physician · ICU & Critical Care Diagnostics",
    speakerAvatar: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "physician",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation. Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle. Reassessing fluid responsiveness alongside trending lactate levels allows the clinical team to tailor resuscitation accurately to each patient. Real-time bedside ultrasound turns immediate physiological insight into safer, faster patient care.",
    takeaways: [
      "Bedside IVC collapsibility and parasternal cardiac windows prevent fluid overload in septic shock.",
      "Hour-1 Surviving Sepsis bundle integrates cultures, broad-spectrum antibiotics, and serial lactate.",
      "Real-time ultrasound rounds align attending physicians, residents, and ICU nurses at the bedside.",
    ],
    hashtags: ["#Physician", "#POCUS", "#SepsisBundle", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Reassessing fluid responsiveness alongside trending lactate levels allows the clinical team to tailor resuscitation accurately to each patient.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Real-time bedside ultrasound turns immediate physiological insight into safer, faster patient care.",
      },
    ],
  },
  {
    youtubeId: "tRCvagjqx3c",
    slug: "cyber-ad-defense-gemini",
    mp4Url: "/videos/connectln-gemini/cyber-ad-defense-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/cyber-ad-defense-gemini-poster.jpg",
    title: "Active Directory Lateral Movement & Kerberos Defense",
    speaker: "Marcus Vance, CISO",
    speakerHeadline: "Principal Red Team & Enterprise Active Directory Architect",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "red_team_operator",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption. Harden service accounts with long random passwords and enforce AES encryption across your domain controllers. Auditing domain controller logs confirms that legacy encryption is disabled and automated alerts catch anomalous service ticket requests in seconds. Layered identity hardening keeps enterprise directories resilient and protects every connected workload.",
    takeaways: [
      "Detect anomalous TGS-REQ spikes targeting RC4-encrypted Service Principal Names (Kerberoasting).",
      "Migrate legacy service accounts to Group Managed Service Accounts (gMSA) with 25+ char secrets.",
      "Enforce AES-256 Kerberos encryption and Protected Users groups across Tier-0 domain controllers.",
    ],
    hashtags: ["#CyberSecurity", "#ActiveDirectory", "#Kerberos", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Harden service accounts with long random passwords and enforce AES encryption across your domain controllers.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Auditing domain controller logs confirms that legacy encryption is disabled and automated alerts catch anomalous service ticket requests in seconds.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Layered identity hardening keeps enterprise directories resilient and protects every connected workload.",
      },
    ],
  },
  // ─── BATCH 2: HEALTHCARE, AVIATION, HIGH-STEEL, EV, CLOUD, CIVIL & FINANCE ───
  {
    youtubeId: "aJKt5o5szVU",
    slug: "nurse-icu-gemini",
    mp4Url: "/videos/connectln-gemini/nurse-icu-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/nurse-icu-gemini-poster.jpg",
    title: "Registered Nurse & ICU Critical Care: Hemodynamic Telemetry & Vasopressors",
    speaker: "Maya Lin-Vasquez, BSN, RN, CCRN",
    speakerHeadline: "Level-1 ICU Charge Nurse & Critical Care Educator",
    speakerAvatar: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "registered_nurse",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stabilize septic shock, continuously track mean arterial pressure on the arterial line waveform while titrating norepinephrine. Confirm pump rate changes in microgram-per-kilogram-per-minute increments and verify distal perfusion with each adjustment. Once mean arterial pressure stabilizes above target, verifying pump dosing accuracy and documenting perfusion checks keeps bedside care seamless. Continuous vigilance and precise titration protect vulnerable patients every minute of the shift.",
    takeaways: [
      "Track real-time arterial line waveforms to maintain MAP ≥ 65 mmHg during norepinephrine titration.",
      "Double-check weight-based mcg/kg/min smart IV pump rates at every adjustment.",
      "Reassess radial pulse and capillary refill after vasopressor changes to protect distal perfusion.",
    ],
    hashtags: ["#RegisteredNurse", "#ICU", "#CriticalCare", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "To stabilize septic shock, continuously track mean arterial pressure on the arterial line waveform while titrating norepinephrine.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Confirm pump rate changes in microgram-per-kilogram-per-minute increments and verify distal perfusion with each adjustment.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Once mean arterial pressure stabilizes above target, verifying pump dosing accuracy and documenting perfusion checks keeps bedside care seamless.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Continuous vigilance and precise titration protect vulnerable patients every minute of the shift.",
      },
    ],
  },
  {
    youtubeId: "xjSg0OIigI0",
    slug: "surgeon-or-gemini",
    mp4Url: "/videos/connectln-gemini/surgeon-or-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/surgeon-or-gemini-poster.jpg",
    title: "Operating Room Sterile Field, Robotic Surgery & Perioperative Standards",
    speaker: "Dr. Claire Sterling, MD, FACS",
    speakerHeadline: "Surgical Services Director · Minimally Invasive & Robotic Surgery",
    speakerAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "surgeon_specialist_md",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before any incision, the surgical team conducts a Safe Surgery Time-Out to verify patient identity, site, and procedure. Maintaining an unbroken sterile field around precision robotic arms ensures strict perioperative safety. Confirming sterile instrument counts and console calibration gives every clinician shared situational awareness from start to finish. Unwavering teamwork and disciplined checklist protocols form the foundation of modern surgical safety.",
    takeaways: [
      "WHO Safe Surgery Time-Out aligns surgeon, anesthesia, and RN on identity, site, and procedure.",
      "Precision robotic arm draping under laminar airflow protects the sterile boundary.",
      "Closed-loop perioperative verification prevents wrong-site errors and surgical infections.",
    ],
    hashtags: ["#Surgery", "#OperatingRoom", "#RoboticSurgery", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before any incision, the surgical team conducts a Safe Surgery Time-Out to verify patient identity, site, and procedure.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Maintaining an unbroken sterile field around precision robotic arms ensures strict perioperative safety.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Confirming sterile instrument counts and console calibration gives every clinician shared situational awareness from start to finish.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Unwavering teamwork and disciplined checklist protocols form the foundation of modern surgical safety.",
      },
    ],
  },
  {
    youtubeId: "D-nOuNU9LcQ",
    slug: "aviation-cockpit-gemini",
    mp4Url: "/videos/connectln-gemini/aviation-cockpit-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/aviation-cockpit-gemini-poster.jpg",
    title: "Commercial Aviation & Flight Deck Operations: IFR Glass Cockpit & Turbine Pre-Flight",
    speaker: "Capt. Nathan Brooks, ATP",
    speakerHeadline: "Commercial Airline Captain · IFR Glass Cockpit & Flight Safety",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "aviation_logistics",
    professionId: "commercial_pilot",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before every departure, flight crews inspect turbine fan blades and intake clearances on the sunlit tarmac. Inside the flight deck, pilots cross-check dual IFR glass cockpit displays to verify complete instrument redundancy. Cross-checking route waypoints, fuel balance, and engine parameters on dual flight displays guarantees full system readiness before pushback. Methodical pre-flight verification ensures every commercial departure begins with precision and confidence.",
    takeaways: [
      "Exterior tarmac walkaround checks titanium turbine fan blades, acoustic liners, and intake clearances.",
      "Dual-crew IFR glass cockpit cross-check validates flight director, FMS routing, and redundancy.",
      "Standardized flight-deck callouts eliminate single-point avionics misconfiguration before pushback.",
    ],
    hashtags: ["#Aviation", "#CommercialPilot", "#GlassCockpit", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before every departure, flight crews inspect turbine fan blades and intake clearances on the sunlit tarmac.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Inside the flight deck, pilots cross-check dual IFR glass cockpit displays to verify complete instrument redundancy.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Cross-checking route waypoints, fuel balance, and engine parameters on dual flight displays guarantees full system readiness before pushback.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Methodical pre-flight verification ensures every commercial departure begins with precision and confidence.",
      },
    ],
  },
  {
    youtubeId: "Nj0D_HVBlrk",
    slug: "ironworker-highsteel-gemini",
    mp4Url: "/videos/connectln-gemini/ironworker-highsteel-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/ironworker-highsteel-gemini-poster.jpg",
    title: "Structural Union Ironworker & High-Steel Crane Erection: Bolt-Up & Alignment",
    speaker: "Marcus Kowalski, Local 40",
    speakerHeadline: "Structural Union Ironworker · High-Steel Crane Erection Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "ironworker",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "As the crane lowers the massive steel I-beam into position, union ironworkers guide the load and drive a spud wrench through the flange to align the bolt holes. Once pinned, high-strength structural bolts are tightened to lock the skeleton of the skyline securely in place. Tensioning each structural bolt to specification and confirming plumb alignment locks the steel bay rigidly into the tower frame. Precision alignment and disciplined rigging turn raw steel girders into lasting urban skylines.",
    takeaways: [
      "100% tie-off fall protection and tag-line load control during high-altitude crane steel picks.",
      "Tapered spud wrench alignment pins flange holes cleanly before releasing crane rigging.",
      "A325/A490 high-strength structural bolt tensioning locks moment frames across the tower core.",
    ],
    hashtags: ["#Ironworker", "#HighSteel", "#StructuralSteel", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "As the crane lowers the massive steel I-beam into position, union ironworkers guide the load and drive a spud wrench through the flange to align the bolt holes.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Once pinned, high-strength structural bolts are tightened to lock the skeleton of the skyline securely in place.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Tensioning each structural bolt to specification and confirming plumb alignment locks the steel bay rigidly into the tower frame.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Precision alignment and disciplined rigging turn raw steel girders into lasting urban skylines.",
      },
    ],
  },
  {
    youtubeId: "t_jDdsC5UBc",
    slug: "ev-battery-800v-gemini",
    mp4Url: "/videos/connectln-gemini/ev-battery-800v-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/ev-battery-800v-gemini-poster.jpg",
    title: "800V EV Battery Pack De-Energization & NFPA 790 Safety",
    speaker: "Callum Reid, ASE L3",
    speakerHeadline: "Master High-Voltage EV Technician · 800V Powertrain Diagnostics",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "ev_technician",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Under NFPA 790 protocols, wear inspected Class 0 insulated gloves with leather protectors to pull the orange service disconnect. Always confirm zero potential across the 800-volt bus using a CAT IV multimeter before touching internal conductors. Logging zero-potential readings, applying lockout tags, and inspecting thermal seals guarantees safe access before any pack repair begins. Following NFPA 790 verification step by step makes high-voltage EV maintenance completely safe and repeatable.",
    takeaways: [
      "Air-tested Class 0 (1,000V) insulated rubber gloves with leather protectors required before HV access.",
      "Lockout-tagout of the orange HV service disconnect isolates main pack contactors.",
      "Live-Dead-Live CAT IV multimeter test verifies zero potential on the 800V DC bus.",
    ],
    hashtags: ["#EVTechnician", "#HighVoltage", "#NFPA790", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Under NFPA 790 protocols, wear inspected Class 0 insulated gloves with leather protectors to pull the orange service disconnect.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Always confirm zero potential across the 800-volt bus using a CAT IV multimeter before touching internal conductors.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Logging zero-potential readings, applying lockout tags, and inspecting thermal seals guarantees safe access before any pack repair begins.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Following NFPA 790 verification step by step makes high-voltage EV maintenance completely safe and repeatable.",
      },
    ],
  },
  {
    youtubeId: "slJP_CS5XcE",
    slug: "cloud-k8s-ebpf-gemini",
    mp4Url: "/videos/connectln-gemini/cloud-k8s-ebpf-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/cloud-k8s-ebpf-gemini-poster.jpg",
    title: "Production Kubernetes Hardening & eBPF Observability",
    speaker: "Priya Natarajan",
    speakerHeadline: "Principal Site Reliability Engineer · Cloud Native & eBPF Security",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "cloud_engineer",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "By attaching eBPF programs directly at the Linux kernel level, we gain instant visibility into every pod network event without sidecar overhead. This lets us enforce zero-trust packet policies and detect anomalous container processes at native kernel speed. Live kernel-level service maps verify namespace isolation and sub-millisecond routing across every microservice without adding container overhead. Kernel-native observability gives platform teams complete production clarity at enterprise scale.",
    takeaways: [
      "Kernel-level eBPF probes observe every Kubernetes pod socket and syscall with zero sidecar bloat.",
      "Identity-aware L3–L7 zero-trust network policies block east-west container lateral movement.",
      "Real-time runtime enforcement detects anomalous container exec calls in microseconds.",
    ],
    hashtags: ["#Kubernetes", "#eBPF", "#CloudSecurity", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "By attaching eBPF programs directly at the Linux kernel level, we gain instant visibility into every pod network event without sidecar overhead.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "This lets us enforce zero-trust packet policies and detect anomalous container processes at native kernel speed.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Live kernel-level service maps verify namespace isolation and sub-millisecond routing across every microservice without adding container overhead.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Kernel-native observability gives platform teams complete production clarity at enterprise scale.",
      },
    ],
  },
  {
    youtubeId: "fqKYSxqJoN8",
    slug: "civil-megaproject-gemini",
    mp4Url: "/videos/connectln-gemini/civil-megaproject-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/civil-megaproject-gemini-poster.jpg",
    title: "On-Site Megaproject Walkthrough: $1.8B Commercial High-Rise Construction",
    speaker: "Suzzan Coldwell, PE",
    speakerHeadline: "Principal Structural Civil Engineer · Commercial High-Rise & Infrastructure",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "civil_engineer",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Continuous post-tensioned concrete pours eliminate weak cold joints while keeping floor slabs remarkably thin. Pair that core strength with unitized glass curtain walls, and a billion-dollar tower rises safely above the skyline. Coordinating cured slab elevation surveys with crane hoisting schedules keeps structural concrete and glass facade installation moving in lockstep. Synchronized structural engineering transforms ambitious blueprints into resilient modern landmarks.",
    takeaways: [
      "Post-tensioned steel tendons maximize clear column spans while reducing slab dead load.",
      "Continuous slip-formed concrete core pours eliminate structural cold joints.",
      "Unitized factory-glazed curtain wall panels accelerate tower enclosure safely at height.",
    ],
    hashtags: ["#CivilEngineering", "#Megaproject", "#HighRise", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Continuous post-tensioned concrete pours eliminate weak cold joints while keeping floor slabs remarkably thin.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Pair that core strength with unitized glass curtain walls, and a billion-dollar tower rises safely above the skyline.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Coordinating cured slab elevation surveys with crane hoisting schedules keeps structural concrete and glass facade installation moving in lockstep.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Synchronized structural engineering transforms ambitious blueprints into resilient modern landmarks.",
      },
    ],
  },
  {
    youtubeId: "zX6pHICiG4Q",
    slug: "finance-datacenter-gemini",
    mp4Url: "/videos/connectln-gemini/finance-datacenter-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/finance-datacenter-gemini-poster.jpg",
    title: "Executive Capital Allocation: Steering Multi-Billion-Dollar AI Data Center & Grid Investments",
    speaker: "Claire Vance, CFA",
    speakerHeadline: "Managing Director · Infrastructure Capital & AI Compute Grid Strategy",
    speakerAvatar: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "finance_business",
    professionId: "financial_analyst",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Disciplined AI capital allocation requires pacing multi-billion-dollar CapEx directly alongside verified gigawatt grid capacity and thermal efficiency. By anchoring compute buildouts to dedicated power infrastructure, executives protect long-term cash flow while scaling resilient AI. Matching compute rack density with confirmed substation megawatts and liquid cooling efficiency safeguards return on capital across every expansion phase. Disciplined infrastructure alignment turns multi-billion-dollar AI investments into durable enterprise value.",
    takeaways: [
      "Align hyperscale AI CapEx deployment schedules directly with contracted substation megawatts.",
      "Liquid-cooled high-density racks improve PUE and lower 10-year total cost of ownership.",
      "Dedicated power purchase agreements hedge energy volatility across multi-billion-dollar buildouts.",
    ],
    hashtags: ["#Finance", "#AIDataCenters", "#CapitalAllocation", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Disciplined AI capital allocation requires pacing multi-billion-dollar CapEx directly alongside verified gigawatt grid capacity and thermal efficiency.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "By anchoring compute buildouts to dedicated power infrastructure, executives protect long-term cash flow while scaling resilient AI.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Matching compute rack density with confirmed substation megawatts and liquid cooling efficiency safeguards return on capital across every expansion phase.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Disciplined infrastructure alignment turns multi-billion-dollar AI investments into durable enterprise value.",
      },
    ],
  },
  // ─── BATCH 3: PHARMACY, DIESEL, OSHA, SEMICONDUCTOR, AEROSPACE, HEAVY RAIL, GLAZING & ELEVATOR ───
  {
    youtubeId: "x4Y_2fpET0U",
    slug: "pharmacist-iv-compounding-gemini",
    mp4Url: "/videos/connectln-gemini/pharmacist-iv-compounding-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/pharmacist-iv-compounding-gemini-poster.jpg",
    title: "Clinical Pharmacist Masterclass: USP <797> IV Compounding & Antimicrobial Stewardship",
    speaker: "Dr. Naomi Osei, PharmD, BCPS",
    speakerHeadline: "Board-Certified Clinical Pharmacist · Sterile Compounding & Stewardship",
    speakerAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "pharmacist",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "In USP <797> compounding, maintaining unbroken first-air flow inside the laminar hood prevents microbial contamination during syringe transfers. Pairing aseptic precision with targeted antimicrobial stewardship ensures patients receive safe, effective IV therapy. Visual clarity inspection, barcode verification, and pharmacist double-checks confirm exact concentration and sterility before the medication leaves the cleanroom. Rigorous USP 797 standards safeguard every sterile dose from the compounding hood to the patient.",
    takeaways: [
      "Unbroken ISO Class 5 laminar first-air flow protects syringe-to-vial aseptic compounding.",
      "70% sterile isopropyl alcohol disinfection of septum surfaces prevents particulate contamination.",
      "Targeted pharmacokinetic dosing aligns IV antimicrobial stewardship with patient renal clearance.",
    ],
    hashtags: ["#Pharmacist", "#USP797", "#ClinicalPharmacy", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "In USP <797> compounding, maintaining unbroken first-air flow inside the laminar hood prevents microbial contamination during syringe transfers.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Pairing aseptic precision with targeted antimicrobial stewardship ensures patients receive safe, effective IV therapy.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Visual clarity inspection, barcode verification, and pharmacist double-checks confirm exact concentration and sterility before the medication leaves the cleanroom.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Rigorous USP 797 standards safeguard every sterile dose from the compounding hood to the patient.",
      },
    ],
  },
  {
    youtubeId: "0A1s-UXMabI",
    slug: "diesel-j1939-diagnostics-gemini",
    mp4Url: "/videos/connectln-gemini/diesel-j1939-diagnostics-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/diesel-j1939-diagnostics-gemini-poster.jpg",
    title: "Heavy-Duty Commercial Diesel Diagnostics & J1939 CAN Bus",
    speaker: "Ray Kowalski, ASE Master Diesel",
    speakerHeadline: "Heavy-Duty Commercial Fleet Master Technician · J1939 & Emissions",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "diesel_mechanic",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "The J1939 data link connects every critical computer across a heavy-duty truck, from the engine ECM to the ABS and transmission modules. Reading its fault descriptions and monitoring bus voltage lets you pinpoint communication breakdowns fast. Confirming sixty-ohm termination resistance across the backbone isolates wiring faults cleanly and restores uninterrupted communication across every vehicle module. Structured J1939 network diagnostics get commercial fleets back on the highway faster and with total confidence.",
    takeaways: [
      "Verify 60-ohm backbone termination resistance across CAN-High and CAN-Low twisted pairs.",
      "Scope live 250k/500k J1939 differential square-wave voltage to spot harness shorts immediately.",
      "Correlate SPN/FMI fault codes across ECM, transmission, and ABS modules before replacing parts.",
    ],
    hashtags: ["#DieselMechanic", "#J1939", "#FleetDiagnostics", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "The J1939 data link connects every critical computer across a heavy-duty truck, from the engine ECM to the ABS and transmission modules.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Reading its fault descriptions and monitoring bus voltage lets you pinpoint communication breakdowns fast.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Confirming sixty-ohm termination resistance across the backbone isolates wiring faults cleanly and restores uninterrupted communication across every vehicle module.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Structured J1939 network diagnostics get commercial fleets back on the highway faster and with total confidence.",
      },
    ],
  },
  {
    youtubeId: "9mwE1Aih9uU",
    slug: "osha30-fall-protection-gemini",
    mp4Url: "/videos/connectln-gemini/osha30-fall-protection-gemini.mp4?v=30s",
    posterUrl: "/videos/connectln-gemini/osha30-fall-protection-gemini-poster.jpg",
    title: "OSHA 30 Jobsite Fall Protection & Subpart M Compliance",
    speaker: "Marcus Bell, CSP",
    speakerHeadline: "Certified Safety Professional · OSHA 30 & Fall Arrest Directorate",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "safety_officer",
    durationLabel: "0:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Under OSHA Subpart M, fall protection is mandatory at six feet or higher on construction sites. Always inspect your harness webbing, dorsal D-ring, and shock-absorbing lanyard before locking into a five-thousand-pound rated steel anchor. Confirming snug harness fit, secure overhead anchor attachment, and unobstructed clearance ensures dependable protection before work begins at height. Consistent pre-shift inspection and certified anchoring bring every tradesperson home safely each day.",
    takeaways: [
      "OSHA 29 CFR 1926 Subpart M requires active fall protection at 6 ft+ on commercial construction decks.",
      "Pre-shift harness check verifies stitch integrity, dorsal D-ring forge marks, and self-locking snap hooks.",
      "Personal fall arrest anchorages must be certified to support 5,000 lbs per attached worker.",
    ],
    hashtags: ["#OSHA30", "#FallProtection", "#JobsiteSafety", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Under OSHA Subpart M, fall protection is mandatory at six feet or higher on construction sites.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Always inspect your harness webbing, dorsal D-ring, and shock-absorbing lanyard before locking into a five-thousand-pound rated steel anchor.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Confirming snug harness fit, secure overhead anchor attachment, and unobstructed clearance ensures dependable protection before work begins at height.",
      },
      {
        timestamp: "00:25",
        startSec: 25,
        text: "Consistent pre-shift inspection and certified anchoring bring every tradesperson home safely each day.",
      },
    ],
  },
  {
    youtubeId: "IYVqarjWO2g",
    slug: "semiconductor-cleanroom-gemini",
    mp4Url: "/videos/connectln-gemini/semiconductor-cleanroom-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/semiconductor-cleanroom-gemini-poster.jpg",
    title: "Inside Semiconductor Wafer Architecture: AI Accelerators & Cleanroom Fab",
    speaker: "Dr. Kenji Takahashi, PhD",
    speakerHeadline: "Principal Lithography & 3D Packaging Engineer · Semiconductor Fab",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "semiconductor_engineer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Every 300-millimeter silicon wafer holds hundreds of AI accelerator dies etched by extreme ultraviolet lithography. Inside the cleanroom fab, controlling wafer flatness and defect density directly governs how compute cores and memory scale together.",
    takeaways: [
      "Extreme ultraviolet (EUV) lithography patterns sub-3nm transistor features across 300mm wafers.",
      "Sub-nanometer wafer flatness and cleanroom particulate control drive AI accelerator yield.",
      "Co-packaged HBM memory interconnects maximize bandwidth directly on silicon interposers.",
    ],
    hashtags: ["#Semiconductors", "#CleanroomFab", "#AIAccelerators", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Every 300-millimeter silicon wafer holds hundreds of AI accelerator dies etched by extreme ultraviolet lithography.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Inside the cleanroom fab, controlling wafer flatness and defect density directly governs how compute cores and memory scale together.",
      },
    ],
  },
  {
    youtubeId: "lcv-M6qBsdA",
    slug: "aerospace-orbital-launch-gemini",
    mp4Url: "/videos/connectln-gemini/aerospace-orbital-launch-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/aerospace-orbital-launch-gemini-poster.jpg",
    title: "Heavy Orbital Launch Complexes, Cryogenic Fuel Infrastructure & Flight Telemetry",
    speaker: "Capt. Priya Patel, PE",
    speakerHeadline: "Aerospace Propulsion & Orbital Launch Ground Systems Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "aviation_logistics",
    professionId: "aerospace_engineer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Heavy orbital launch complexes integrate reinforced flame trenches with insulated cryogenic piping to safely transfer supercooled propellants under extreme pressure. As tanks reach flight readiness, real-time telemetry tracks pressure, valve timing, and structural loads down to ignition.",
    takeaways: [
      "Vacuum-jacketed cryogenic manifolds transfer subcooled LOX and methane safely at high flow rates.",
      "Reinforced water-deluge flame trenches attenuate acoustic energy during heavy-lift ignition.",
      "Sub-millisecond flight telemetry validates tank pressures and valve actuation prior to T-0.",
    ],
    hashtags: ["#Aerospace", "#OrbitalLaunch", "#Cryogenics", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Heavy orbital launch complexes integrate reinforced flame trenches with insulated cryogenic piping to safely transfer supercooled propellants under extreme pressure.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "As tanks reach flight readiness, real-time telemetry tracks pressure, valve timing, and structural loads down to ignition.",
      },
    ],
  },
  {
    youtubeId: "nUwrjuozT5E",
    slug: "heavyrail-viaduct-gemini",
    mp4Url: "/videos/connectln-gemini/heavyrail-viaduct-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/heavyrail-viaduct-gemini-poster.jpg",
    title: "Inside the $13B Heavy Rail Corridor: Geotechnical Engineering & Viaduct Construction",
    speaker: "Fred Mills, PE",
    speakerHeadline: "Principal Rail Infrastructure & Geotechnical Bridge Engineer",
    speakerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "civil_engineer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before a single viaduct pier rises across this valley, geotechnical engineers drill deep into bedrock to stabilize heavy rail foundations. Overhead gantry cranes then lock precast concrete segments into precise alignment for high-speed trackbed stability.",
    takeaways: [
      "Deep bedrock core sampling verifies bearing capacity before pouring massive rail viaduct piers.",
      "Overhead launching gantries position post-tensioned precast concrete spans with millimeter accuracy.",
      "Continuous welded slab track alignment eliminates deflection under 200+ mph trainsets.",
    ],
    hashtags: ["#HeavyRail", "#Geotechnical", "#ViaductEngineering", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before a single viaduct pier rises across this valley, geotechnical engineers drill deep into bedrock to stabilize heavy rail foundations.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Overhead gantry cranes then lock precast concrete segments into precise alignment for high-speed trackbed stability.",
      },
    ],
  },
  {
    youtubeId: "THdNxgJo45A",
    slug: "glazier-curtainwall-gemini",
    mp4Url: "/videos/connectln-gemini/glazier-curtainwall-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/glazier-curtainwall-gemini-poster.jpg",
    title: "High-Rise Architectural Glazier & Curtain Wall Installation: Vacuum Lifter Rigging",
    speaker: "Devon Vance",
    speakerHeadline: "Master Architectural Glazier · High-Rise Curtain Wall & Rigging Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "glazier",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before hoisting a curtain wall panel, inspect every vacuum suction pad seal and confirm balanced rigging tension. Once suspended, guide the glass smoothly into the aluminum mullion pocket for a weather-tight structural lock.",
    takeaways: [
      "Dual-circuit vacuum lifter gauges and rubber pad seal checks prevent mid-air glass release.",
      "Balanced crane rigging and tag lines stabilize multi-hundred-pound insulated units in high wind.",
      "Precision mullion seating and structural silicone glazing guarantee hurricane-rated airtightness.",
    ],
    hashtags: ["#Glazier", "#CurtainWall", "#HighRiseConstruction", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before hoisting a curtain wall panel, inspect every vacuum suction pad seal and confirm balanced rigging tension.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Once suspended, guide the glass smoothly into the aluminum mullion pocket for a weather-tight structural lock.",
      },
    ],
  },
  {
    youtubeId: "Mw_EdvKBEc0",
    slug: "elevator-hoist-commissioning-gemini",
    mp4Url: "/videos/connectln-gemini/elevator-hoist-commissioning-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/elevator-hoist-commissioning-gemini-poster.jpg",
    title: "High-Rise Elevator & Escalator Constructor (NEIEP / QEI): Traction Hoist Commissioning",
    speaker: "Dante Rossi, QEI",
    speakerHeadline: "Qualified Elevator Inspector (QEI) · IUEC Local 1 Traction Systems",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "elevator_constructor",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "During high-rise traction hoist commissioning, verify rope tension and sheave alignment before energizing the drive. Calibrating the regenerative braking torque ensures smooth, code-compliant car stops under full load.",
    takeaways: [
      "Equalize braided steel hoist rope tensions to prevent premature traction sheave groove wear.",
      "Verify ASME A17.1 governor overspeed switches and microprocessor drive safety circuits.",
      "Full-load regenerative braking torque tests confirm smooth, level car stops at every landing.",
    ],
    hashtags: ["#ElevatorConstructor", "#IUEC", "#QEI", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "During high-rise traction hoist commissioning, verify rope tension and sheave alignment before energizing the drive.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Calibrating the regenerative braking torque ensures smooth, code-compliant car stops under full load.",
      },
    ],
  },
  // ─── BATCH 4: CLINICAL SUPPORT, HOSPITAL OPS, SCADA, DISTRIBUTED SYSTEMS, SHEET METAL, CONCRETE, AI AGENTS & NEC ───
  {
    youtubeId: "y_AyWpdXW5o",
    slug: "medical-assistant-ecg-gemini",
    mp4Url: "/videos/connectln-gemini/medical-assistant-ecg-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/medical-assistant-ecg-gemini-poster.jpg",
    title: "Medical Assistants & Nursing Aides (CCMA / CNA): 12-Lead ECG & Vitals Triage",
    speaker: "Elena Ruiz, CCMA, CPT",
    speakerHeadline: "Lead Certified Clinical Medical Assistant · 12-Lead ECG & Triage",
    speakerAvatar: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "medical_assistant_aide",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Begin triage by capturing baseline vitals before positioning precordial leads V1 through V6 across the fourth and fifth intercostal spaces. Confirm minimal baseline artifact and a crisp sinus rhythm on the ECG cart before alerting the clinician.",
    takeaways: [
      "Capture accurate baseline blood pressure, SpO2, and pulse before starting a 12-lead ECG.",
      "Palpate 4th and 5th intercostal landmarks for exact V1–V6 precordial lead placement.",
      "Verify clean isoelectric baseline with zero motion artifact before clinician handoff.",
    ],
    hashtags: ["#MedicalAssistant", "#CCMA", "#12LeadECG", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Begin triage by capturing baseline vitals before positioning precordial leads V1 through V6 across the fourth and fifth intercostal spaces.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Confirm minimal baseline artifact and a crisp sinus rhythm on the ECG cart before alerting the clinician.",
      },
    ],
  },
  {
    youtubeId: "eUr-Mj2qCgI",
    slug: "hospital-admin-command-gemini",
    mp4Url: "/videos/connectln-gemini/hospital-admin-command-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/hospital-admin-command-gemini-poster.jpg",
    title: "Medical & Hospital Administration (MHA / FACHE): Command Center Ops & Patient Flow",
    speaker: "Dr. Samuel Mensah, MHA, FACHE",
    speakerHeadline: "Hospital Chief Operating Officer · Clinical Capacity & Command Center Ops",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "medical_administrator",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Synchronizing emergency bed-flow tiles with live nurse staffing ratios eliminates bottlenecks before surge capacity hits. Coordinating real-time discharge logistics across every unit keeps patient care moving safely.",
    takeaways: [
      "Real-time bed-flow command tiles cut emergency department boarding delays significantly.",
      "Dynamic nurse-to-patient staffing matrices balance acuity across inpatient units.",
      "Proactive morning discharge huddles unlock ICU and med-surg beds before peak admissions.",
    ],
    hashtags: ["#HospitalAdmin", "#FACHE", "#HealthcareOps", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Synchronizing emergency bed-flow tiles with live nurse staffing ratios eliminates bottlenecks before surge capacity hits.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Coordinating real-time discharge logistics across every unit keeps patient care moving safely.",
      },
    ],
  },
  {
    youtubeId: "zs7jjD7vAaQ",
    slug: "scada-ics-security-gemini",
    mp4Url: "/videos/connectln-gemini/scada-ics-security-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/scada-ics-security-gemini-poster.jpg",
    title: "Critical Infrastructure SCADA/ICS Air-Gap Security",
    speaker: "Hannah Boateng, CISSP",
    speakerHeadline: "Principal OT/ICS Cybersecurity Architect · Power Grid & SCADA Defense",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "ics_security_engineer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "True SCADA security isolates field PLC controllers from corporate IT networks using unidirectional optical data diodes. By enforcing strict zone segmentation, engineers stop lateral threats before they reach critical power systems.",
    takeaways: [
      "Hardware unidirectional optical data diodes physically prevent reverse IT-to-OT command injection.",
      "Purdue Model zone segmentation separates Level 0–2 field PLCs from enterprise networks.",
      "Passive OT telemetry monitoring detects unauthorized Modbus/DNP3 writes without interrupting uptime.",
    ],
    hashtags: ["#SCADA", "#ICSSecurity", "#CriticalInfrastructure", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "True SCADA security isolates field PLC controllers from corporate IT networks using unidirectional optical data diodes.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "By enforcing strict zone segmentation, engineers stop lateral threats before they reach critical power systems.",
      },
    ],
  },
  {
    youtubeId: "ZyqAbQkpeUo",
    slug: "distributed-systems-raft-gemini",
    mp4Url: "/videos/connectln-gemini/distributed-systems-raft-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/distributed-systems-raft-gemini-poster.jpg",
    title: "Distributed Consensus, Raft & Event-Driven Microservices",
    speaker: "Dr. Aris Thorne",
    speakerHeadline: "Principal Distributed Systems Architect · High-Availability Cloud",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "software_architect",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "In a Raft cluster, nodes elect a single leader to sequence writes and replicate log entries across every replica. Even when a node fails, quorum consensus keeps event-driven microservices synchronized without losing data.",
    takeaways: [
      "Randomized election timeouts guarantee fast split-vote resolution and single-leader writes.",
      "Majority quorum replication ensures linearizable commits even during partial node outages.",
      "Idempotent event logs decouple microservices cleanly across multi-region failovers.",
    ],
    hashtags: ["#DistributedSystems", "#RaftConsensus", "#Microservices", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "In a Raft cluster, nodes elect a single leader to sequence writes and replicate log entries across every replica.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Even when a node fails, quorum consensus keeps event-driven microservices synchronized without losing data.",
      },
    ],
  },
  {
    youtubeId: "CJehmOQ5GL4",
    slug: "sheetmetal-cnc-duct-gemini",
    mp4Url: "/videos/connectln-gemini/sheetmetal-cnc-duct-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/sheetmetal-cnc-duct-gemini-poster.jpg",
    title: "Commercial HVAC Sheet Metal Fabrication: CNC Plasma Duct Layout & Lock Seams",
    speaker: "Liam O'Connor, Local 28",
    speakerHeadline: "Master Sheet Metal Fabricator · CNC Plasma & Commercial Ductwork",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "sheet_metal_worker",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision HVAC ductwork starts on the CNC plasma table, cutting exact galvanized layouts in seconds. Next, we form crisp Pittsburgh lock seams on the press brake for airtight commercial installation.",
    takeaways: [
      "CAD-to-CNC plasma nesting minimizes galvanized sheet scrap across complex transition fittings.",
      "Press-brake Pittsburgh lock seams lock high-static-pressure commercial trunks airtight.",
      "SMACNA sealing and cross-breaking prevent duct oil-canning and airflow leakage.",
    ],
    hashtags: ["#SheetMetal", "#HVACFabrication", "#CNCPlasma", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Precision HVAC ductwork starts on the CNC plasma table, cutting exact galvanized layouts in seconds.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Next, we form crisp Pittsburgh lock seams on the press brake for airtight commercial installation.",
      },
    ],
  },
  {
    youtubeId: "y2uEMYQQviE",
    slug: "concrete-bridge-deck-gemini",
    mp4Url: "/videos/connectln-gemini/concrete-bridge-deck-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/concrete-bridge-deck-gemini-poster.jpg",
    title: "Heavy Civil Concrete Finisher & Highway Bridge Decking: Laser Screed Leveling",
    speaker: "Joe Castellano, OPCMIA",
    speakerHeadline: "Master Cement Mason · Highway Bridge Decks & Laser Screed Finishing",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "concrete_finisher",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "On heavy civil bridge decks, a laser-guided vibrating truss screed locks onto elevation receivers to strike off concrete to exact grade. Follow immediately with a magnesium bull float to seal surface voids for a durable finish.",
    takeaways: [
      "Laser-guided vibrating truss screeds hold sub-1/8-inch flatness tolerances across wide bridge pours.",
      "Timing magnesium bull-float passes before bleed water rises prevents surface scaling.",
      "Immediate wet-burlap and curing-compound application protects bridge deck hydration strength.",
    ],
    hashtags: ["#ConcreteFinisher", "#BridgeDeck", "#HeavyCivil", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "On heavy civil bridge decks, a laser-guided vibrating truss screed locks onto elevation receivers to strike off concrete to exact grade.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Follow immediately with a magnesium bull float to seal surface voids for a durable finish.",
      },
    ],
  },
  {
    youtubeId: "4LINhsEZEDI",
    slug: "enterprise-ai-agents-gemini",
    mp4Url: "/videos/connectln-gemini/enterprise-ai-agents-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/enterprise-ai-agents-gemini-poster.jpg",
    title: "Enterprise AI Agent Loops: From Human-in-the-Loop to Autonomous Execution",
    speaker: "Dr. Mei-Ling Zhou",
    speakerHeadline: "VP of AI Systems Architecture · Agentic Guardrails & Observability",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "ai_engineer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Enterprise agentic workflows start with human-in-the-loop checkpoints, where operators approve prompts and verify outputs at every turn. By embedding deterministic guardrails and automated reviewer agents, teams safely scale to autonomous event-driven loops that escalate only edge cases.",
    takeaways: [
      "Human-in-the-loop approval gates establish auditable baselines before granting write autonomy.",
      "Deterministic schema & policy guardrails bound every tool call inside production sandboxes.",
      "Automated reviewer agents route high-confidence completions while escalating edge cases cleanly.",
    ],
    hashtags: ["#AIAgents", "#EnterpriseAI", "#AgenticWorkflows", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Enterprise agentic workflows start with human-in-the-loop checkpoints, where operators approve prompts and verify outputs at every turn.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "By embedding deterministic guardrails and automated reviewer agents, teams safely scale to autonomous event-driven loops that escalate only edge cases.",
      },
    ],
  },
  {
    youtubeId: "6bS_TDq7lA8",
    slug: "nec-conduit-nema-gemini",
    mp4Url: "/videos/connectln-gemini/nec-conduit-nema-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/nec-conduit-nema-gemini-poster.jpg",
    title: "NEC Conduit & Enclosure Standards: Field Inspection Guide to IP and NEMA Ratings",
    speaker: "Dustin Stelzer, Master Electrician",
    speakerHeadline: "NEC Code Inspector & Commercial Conduit Enclosure Authority",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "electrician",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "An enclosure's NEMA 4X or IP67 rating only holds up as strong as the weakest fitting in the chain. Always verify continuous neoprene sealing gaskets and proper compression glands on rigid conduit runs to keep moisture and dust completely out.",
    takeaways: [
      "NEMA 4X stainless enclosures require matching rain-tight hubs and neoprene sealing rings.",
      "Unlisted indoor set-screw fittings immediately void an outdoor enclosure's IP67/NEMA 4X rating.",
      "Continuous door gasket compression and proper torque prevent condensation inside wet-location gear.",
    ],
    hashtags: ["#NEC", "#ConduitStandards", "#NEMA4X", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "An enclosure's NEMA 4X or IP67 rating only holds up as strong as the weakest fitting in the chain.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Always verify continuous neoprene sealing gaskets and proper compression glands on rigid conduit runs to keep moisture and dust completely out.",
      },
    ],
  },
]

export function buildGeminiOriginalFeedPosts(): Post[] {
  return CONNECTLN_GEMINI_ORIGINALS.map((item, idx) => ({
    id: `gemini_original_post_${item.slug}`,
    author: {
      id: `cln_gemini_author_${item.slug}`,
      name: item.speaker,
      headline: item.speakerHeadline,
      avatar: item.speakerAvatar,
      connectionDegree: "1st",
      isVerified: true,
    },
    timestamp: `${(idx + 1) * 14}m`,
    visibility: "Public",
    postType: "standard",
    feedCategory: "for_you",
    feedSubCategory: "All",
    professionId: item.professionId,
    professionEnclave: item.enclaveId,
    isProfessionTiered: true,
    content: `${item.narratorScript}`,
    hashtags: item.hashtags,
    media: {
      type: "video",
      url: item.mp4Url,
      youtubeId: item.youtubeId,
      thumbnailUrl: item.posterUrl,
      title: item.title,
      description: `${item.title} · ConnectLn Studio 1080p Original`,
      duration: item.durationLabel,
      serialPlate: `CLN-GM0${idx + 1}`,
      brandName: "ConnectLn",
      takeaways: item.takeaways,
    },
    stats: {
      likesCount: 412 + idx * 37,
      commentsCount: 19 + idx * 3,
      repostsCount: 64 + idx * 9,
      reactionsBreakdown: {
        like: 250 + idx * 20,
        celebrate: 84 + idx * 8,
        support: 32 + idx * 4,
        love: 24 + idx * 3,
        insightful: 22 + idx * 2,
        funny: 0,
      },
    },
    comments: [],
    isSaved: false,
    userReaction: null,
  }))
}

export const GEMINI_ORIGINAL_BY_YOUTUBE_ID: Record<string, ConnectLnGeminiOriginal> =
  Object.fromEntries(CONNECTLN_GEMINI_ORIGINALS.map((item) => [item.youtubeId, item]))

export function resolveGeminiOriginalForYoutubeId(
  youtubeId?: string | null
): ConnectLnGeminiOriginal | null {
  if (!youtubeId) return null
  const clean = youtubeId.trim()
  return GEMINI_ORIGINAL_BY_YOUTUBE_ID[clean] || null
}

export function resolveGeminiOriginalForMedia(opts: {
  youtubeId?: string | null
  url?: string | null
  title?: string | null
}): ConnectLnGeminiOriginal | null {
  if (opts.youtubeId) {
    const direct = resolveGeminiOriginalForYoutubeId(opts.youtubeId)
    if (direct) return direct
  }
  if (opts.url) {
    const m = opts.url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/
    )
    if (m?.[1]) {
      const byUrl = resolveGeminiOriginalForYoutubeId(m[1])
      if (byUrl) return byUrl
    }
    const byMp4 = CONNECTLN_GEMINI_ORIGINALS.find((g) => opts.url?.includes(g.slug))
    if (byMp4) return byMp4
  }
  if (opts.title) {
    const norm = opts.title.trim().toLowerCase()
    const byTitle = CONNECTLN_GEMINI_ORIGINALS.find(
      (g) => g.title.toLowerCase() === norm || norm.includes(g.title.toLowerCase())
    )
    if (byTitle) return byTitle
  }
  return null
}

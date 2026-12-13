/**
 * ConnectLn Native Gemini Omni 1.2 Flash HD Originals Registry
 *
 * Replaces flagship third-party YouTube embeds directly with 100% native,
 * broadcast-grade 2-minute HD 16:9 ConnectLn AI Masterclass documentaries (with native synced
 * narration + foley audio and matched HD posters) across the Home Feed,
 * The Wheel, ConnectLn Studio Player, Learning, and Noctis Live Translation.
 */

import type { Post } from "./connectln-data"
// Wave 1/2/3 imports paused until their stock B-roll is re-rendered to match narration:
// import { CONNECTLN_MASTERCLASSES_WAVE1 } from "./connectln-masterclasses-wave1"
// import { CONNECTLN_MASTERCLASSES_WAVE2 } from "./connectln-masterclasses-wave2"
// import { CONNECTLN_MASTERCLASSES_WAVE3 } from "./connectln-masterclasses-wave3"
import { NOCTIS_FRONTIERS_VIDEOS } from "./noctis-frontiers-videos"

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
    mp4Url: "/videos/connectln-gemini/carpenter-joinery-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/carpenter-joinery-gemini-poster.jpg",
    title: "Master Carpenter Joinery & Heavy Timber Framing",
    speaker: "Hank Sterling",
    speakerHeadline: "Master Joiner & Heavy Timber Framing Lead · ConnectLn Studio",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "carpenter",
    durationLabel: "2:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load. Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners. Once the oak pegs are seated, trimming them flush and checking the shoulder with a framing square verifies exact ninety-degree alignment. Built to carry structural loads for generations, that is true heavy timber craftsmanship. Heavy timber framing is one of the oldest and strongest structural systems in architecture, and its durability comes down to how wood transfers load. Instead of relying on steel bolts that can rust or loosen as wood dries, a properly cut mortise and tenon locks beam to post through direct wood-to-wood bearing. That means the shoulder of the tenon must sit dead flat against the mortise wall so compressive forces travel straight down into the foundation without splitting the grain. Experienced timber framers start by marking reference faces and scribing layout lines with a sharp marking knife rather than a thick pencil. After rough-cutting the tenon cheeks, they pare the wood flat with a wide slick chisel until a steel square reads zero daylight across the shoulder. Next comes drawboring: drilling the peg hole through the tenon slightly closer to the shoulder—about one-sixteenth of an inch offset—so driving a tapered white oak peg pulls the joint tighter than any clamp ever could. Before raising the timber bent, inspect three critical details. First, confirm moisture content is balanced so the pegs season tighter inside the mortise rather than shrinking loose. Second, verify every peg chamfer faces the entry side so it never tears out the back face of the beam. Third, trim the protruding oak flush with a fine pull saw and verify ninety-degree alignment across the entire frame. When layout, paring, and drawboring all come together, you build timber structures capable of carrying heavy loads safely for generations. To explore more carpentry standards, share your own shop builds, and earn verified Proof-of-Work credentials, keep learning with fellow master tradespeople right here on ConnectLn.",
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
        text: "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load. Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners. Once the oak pegs are seated, trimming them flush and checking the shoulder with a framing square verifies exact ninety-degree alignment. Built to carry structural loads for generations, that is true heavy timber craftsmanship.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Heavy timber framing is one of the oldest and strongest structural systems in architecture, and its durability comes down to how wood transfers load. Instead of relying on steel bolts that can rust or loosen as wood dries, a properly cut mortise and tenon locks beam to post through direct wood-to-wood bearing. That means the shoulder of the tenon must sit dead flat against the mortise wall so compressive forces travel straight down into the foundation without splitting the grain.",
      },
      {
        timestamp: "00:58",
        startSec: 58,
        text: "Experienced timber framers start by marking reference faces and scribing layout lines with a sharp marking knife rather than a thick pencil. After rough-cutting the tenon cheeks, they pare the wood flat with a wide slick chisel until a steel square reads zero daylight across the shoulder. Next comes drawboring: drilling the peg hole through the tenon slightly closer to the shoulder—about one-sixteenth of an inch offset—so driving a tapered white oak peg pulls the joint tighter than any clamp ever could.",
      },
      {
        timestamp: "01:27",
        startSec: 87,
        text: "Before raising the timber bent, inspect three critical details. First, confirm moisture content is balanced so the pegs season tighter inside the mortise rather than shrinking loose. Second, verify every peg chamfer faces the entry side so it never tears out the back face of the beam. Third, trim the protruding oak flush with a fine pull saw and verify ninety-degree alignment across the entire frame.",
      },
      {
        timestamp: "01:54",
        startSec: 114,
        text: "When layout, paring, and drawboring all come together, you build timber structures capable of carrying heavy loads safely for generations. To explore more carpentry standards, share your own shop builds, and earn verified Proof-of-Work credentials, keep learning with fellow master tradespeople right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "Tsok2MiPtHY",
    slug: "lineman-highvoltage-gemini",
    mp4Url: "/videos/connectln-gemini/lineman-highvoltage-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/lineman-highvoltage-gemini-poster.jpg",
    title: "Lineman Apprenticeship & High-Voltage Linework",
    speaker: "Travis Callahan, IBEW",
    speakerHeadline: "Journeyman High-Voltage Lineman & Utility Grid Trainer",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "lineman",
    durationLabel: "2:09",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses. Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators. After confirming zero stray potential and securing protective line covers, the crew verifies every insulator tie and communicates clearance to ground support. Disciplined safety checks keep power flowing reliably to every home and business on the grid. Overhead distribution lines carry anywhere from seven thousand to thirty-four thousand volts, leaving zero margin for assumption. Every successful maintenance call starts on the ground long before the bucket truck boom ever rises. Linemen review the feeder diagram, verify circuit switching orders with dispatch, and inspect every piece of personal protective equipment so a hidden pinhole never compromises insulation. Watch how the sequence protects the crew at every step. First, each journeyman performs an air-roll test on Class Two or Class Three rubber insulating gloves, listening and feeling for tiny air leaks before slipping on leather outer protectors. Once elevated, the lineman maintains strict minimum approach distance using a tested fiberglass hot stick to open fused cutouts, place insulating line hoses over energized phases, and inspect ceramic insulators for hairline tracking cracks. Never rush re-energization or work silently in the air. Before clearing the pole, confirm every tie wire is seated firmly in the insulator saddle, verify zero stray voltage with a calibrated detector, and call out each switching step clearly over radio to the ground crew below. Disciplined three-way communication prevents accidental backfeed and keeps every crew member safe. Safe, methodical linework is what keeps hospitals, factories, and entire neighborhoods energized through storms and peak demand. Connect with verified journeyman linemen, apprenticeship mentors, and utility employers across the grid right here on ConnectLn.",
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
        text: "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses. Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators. After confirming zero stray potential and securing protective line covers, the crew verifies every insulator tie and communicates clearance to ground support. Disciplined safety checks keep power flowing reliably to every home and business on the grid.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Overhead distribution lines carry anywhere from seven thousand to thirty-four thousand volts, leaving zero margin for assumption. Every successful maintenance call starts on the ground long before the bucket truck boom ever rises. Linemen review the feeder diagram, verify circuit switching orders with dispatch, and inspect every piece of personal protective equipment so a hidden pinhole never compromises insulation.",
      },
      {
        timestamp: "00:56",
        startSec: 56,
        text: "Watch how the sequence protects the crew at every step. First, each journeyman performs an air-roll test on Class Two or Class Three rubber insulating gloves, listening and feeling for tiny air leaks before slipping on leather outer protectors. Once elevated, the lineman maintains strict minimum approach distance using a tested fiberglass hot stick to open fused cutouts, place insulating line hoses over energized phases, and inspect ceramic insulators for hairline tracking cracks.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "Never rush re-energization or work silently in the air. Before clearing the pole, confirm every tie wire is seated firmly in the insulator saddle, verify zero stray voltage with a calibrated detector, and call out each switching step clearly over radio to the ground crew below. Disciplined three-way communication prevents accidental backfeed and keeps every crew member safe.",
      },
      {
        timestamp: "01:51",
        startSec: 111,
        text: "Safe, methodical linework is what keeps hospitals, factories, and entire neighborhoods energized through storms and peak demand. Connect with verified journeyman linemen, apprenticeship mentors, and utility employers across the grid right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "gDozp7t7A0Y",
    slug: "electrician-panel-upgrade-gemini",
    mp4Url: "/videos/connectln-gemini/electrician-panel-upgrade-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/electrician-panel-upgrade-gemini-poster.jpg",
    title: "200A & 400A Electrical Service Panel Upgrades",
    speaker: "Dustin Stelzer, Master Electrician",
    speakerHeadline: "Licensed Master Electrician · NEC 2026 Service & Grounding Authority",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "electrician",
    durationLabel: "2:16",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand. Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel. Confirming calibrated lug torque, solid grounding electrode bonding, and a clear circuit directory prepares the entire installation for first-pass inspection. Clean workmanship and exact torque standards deliver a safe, dependable electrical service for decades. Modern homes and commercial buildings now run electric vehicle chargers, heat pumps, and high-efficiency appliances that older one-hundred-amp panels were never built to carry. Upgrading to a two-hundred or four-hundred-amp service protects the building from nuisance trips and dangerous conductor overheating. Under the National Electrical Code, every termination, grounding path, and conductor bend must meet exact mechanical and thermal standards. Begin by stripping two-aught or four-aught copper service feeders cleanly without nicking a single copper strand, because scored conductors reduce ampacity and create weak points. Apply anti-oxidant compound when terminating aluminum feeders, seat each conductor fully inside the main lug, and tighten every lug with a calibrated torque wrench to the manufacturer's exact inch-pound specification. Then dress branch circuit neutrals and grounds cleanly into separate busbars with crisp, uniform bends. Before snapping on the dead-front cover, check three things every electrical inspector looks for immediately. Verify continuous bonding to ground rods and cold-water piping, confirm the main bonding jumper is installed only at the first means of disconnect, and label every breaker clearly on the panel directory. A neat, properly torqued panel runs cool under full load and passes inspection on the first visit. Clean panel craftsmanship is equal parts electrical engineering and life safety. Join licensed master electricians, review code updates, and showcase your verified field installations right here on ConnectLn.",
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
        text: "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand. Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel. Confirming calibrated lug torque, solid grounding electrode bonding, and a clear circuit directory prepares the entire installation for first-pass inspection. Clean workmanship and exact torque standards deliver a safe, dependable electrical service for decades.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Modern homes and commercial buildings now run electric vehicle chargers, heat pumps, and high-efficiency appliances that older one-hundred-amp panels were never built to carry. Upgrading to a two-hundred or four-hundred-amp service protects the building from nuisance trips and dangerous conductor overheating. Under the National Electrical Code, every termination, grounding path, and conductor bend must meet exact mechanical and thermal standards.",
      },
      {
        timestamp: "00:58",
        startSec: 58,
        text: "Begin by stripping two-aught or four-aught copper service feeders cleanly without nicking a single copper strand, because scored conductors reduce ampacity and create weak points. Apply anti-oxidant compound when terminating aluminum feeders, seat each conductor fully inside the main lug, and tighten every lug with a calibrated torque wrench to the manufacturer's exact inch-pound specification. Then dress branch circuit neutrals and grounds cleanly into separate busbars with crisp, uniform bends.",
      },
      {
        timestamp: "01:33",
        startSec: 93,
        text: "Before snapping on the dead-front cover, check three things every electrical inspector looks for immediately. Verify continuous bonding to ground rods and cold-water piping, confirm the main bonding jumper is installed only at the first means of disconnect, and label every breaker clearly on the panel directory. A neat, properly torqued panel runs cool under full load and passes inspection on the first visit.",
      },
      {
        timestamp: "02:00",
        startSec: 120,
        text: "Clean panel craftsmanship is equal parts electrical engineering and life safety. Join licensed master electricians, review code updates, and showcase your verified field installations right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "8lg5_PEVMso",
    slug: "welder-6g-pipe-gemini",
    mp4Url: "/videos/connectln-gemini/welder-6g-pipe-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/welder-6g-pipe-gemini-poster.jpg",
    title: "Certified 6G Pipe Welding & Non-Destructive Testing",
    speaker: "Elena Morales, CWI",
    speakerHeadline: "AWS Certified 6G Pipe Welder & NDT Inspection Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "pipefitter_welder",
    durationLabel: "2:11",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference. Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects. Scanning the finished weld circumference with an ultrasonic gauge confirms complete root fusion, uniform reinforcement, and zero internal voids. Verified to ASME Section Nine standards, every pass holds steady under high-pressure service. In power plants, refineries, and high-pressure industrial piping, a single weld defect can shut down an entire facility. That is why the 6G certification test—where a pipe is locked permanently at a forty-five-degree angle—is considered the ultimate test of a welder's skill. Because the pipe cannot be rotated, the welder must transition seamlessly through overhead, vertical, and flat positions in one continuous joint. Before striking an arc on alloy pipe, seal both ends and purge the interior with pure argon gas to prevent oxidation, known in the shop as sugaring, on the inside root. During the TIG root pass, maintain steady travel speed and feed filler rod smoothly into the leading edge of the puddle so penetration stays completely uniform around the bottom of the pipe. For the hot pass, fill, and cap, walking the ceramic cup smoothly produces consistent bead profile with zero undercut. Visual beauty alone never passes code under A-S-M-E Section Nine. Once the joint cools naturally without forced quenching, inspectors perform dye-penetrant checks for surface cracks and scan the full circumference with ultrasonic testing to detect hidden porosity, slag inclusions, or incomplete root fusion. Only a joint with full penetration and clean internal structure earns qualification. Precision pipe welding blends steady hand control with metallurgical discipline. Share your test coupons, connect with certified welding inspectors, and discover high-paying industrial contracts right here on ConnectLn.",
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
        text: "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference. Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects. Scanning the finished weld circumference with an ultrasonic gauge confirms complete root fusion, uniform reinforcement, and zero internal voids. Verified to ASME Section Nine standards, every pass holds steady under high-pressure service.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "In power plants, refineries, and high-pressure industrial piping, a single weld defect can shut down an entire facility. That is why the 6G certification test—where a pipe is locked permanently at a forty-five-degree angle—is considered the ultimate test of a welder's skill. Because the pipe cannot be rotated, the welder must transition seamlessly through overhead, vertical, and flat positions in one continuous joint.",
      },
      {
        timestamp: "00:58",
        startSec: 58,
        text: "Before striking an arc on alloy pipe, seal both ends and purge the interior with pure argon gas to prevent oxidation, known in the shop as sugaring, on the inside root. During the TIG root pass, maintain steady travel speed and feed filler rod smoothly into the leading edge of the puddle so penetration stays completely uniform around the bottom of the pipe. For the hot pass, fill, and cap, walking the ceramic cup smoothly produces consistent bead profile with zero undercut.",
      },
      {
        timestamp: "01:30",
        startSec: 90,
        text: "Visual beauty alone never passes code under A-S-M-E Section Nine. Once the joint cools naturally without forced quenching, inspectors perform dye-penetrant checks for surface cracks and scan the full circumference with ultrasonic testing to detect hidden porosity, slag inclusions, or incomplete root fusion. Only a joint with full penetration and clean internal structure earns qualification.",
      },
      {
        timestamp: "01:56",
        startSec: 116,
        text: "Precision pipe welding blends steady hand control with metallurgical discipline. Share your test coupons, connect with certified welding inspectors, and discover high-paying industrial contracts right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "DQrtax63_gI",
    slug: "hvac-chiller-diagnostics-gemini",
    mp4Url: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini-poster.jpg",
    title: "Commercial HVAC Blueprint & Chiller Diagnostics",
    speaker: "Bryan Orr, HVAC/R Master",
    speakerHeadline: "Commercial Chiller Plant & MEP Controls Superintendent",
    speakerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "hvac_technician",
    durationLabel: "2:09",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications. Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast. Comparing live condenser approach temperatures and subcooling values against manufacturer charts confirms balanced heat transfer and peak chiller efficiency. Systematic blueprint diagnostics prevent costly downtime and keep commercial buildings running efficiently. Commercial chillers are the cooling heart of hospitals, data centers, and office towers, and guessing at repairs can cost tens of thousands of dollars in compressor damage. Great commercial technicians never hook up refrigerant hoses first. Instead, they start with a disciplined visual walkaround against the mechanical blueprint, checking pump pressures, condenser water strainers, oil sight glasses, and active building automation alarms. Once baseline conditions are verified, connect calibrated digital probes to measure evaporator saturation, compressor superheat, and condenser subcooling simultaneously. Pay special attention to condenser approach temperature—the difference between leaving condenser water temperature and saturated condensing temperature. A rising approach temperature immediately reveals fouled condenser tubes or air trapped in the water loop rather than a refrigerant charge issue. Listen closely to compressor acoustics for abnormal bearing rumble or liquid slugging, verify chilled-water delta-T matches design load, and compare live amp draw against nameplate ratings. Documenting these exact numbers in the plant log lets your team spot gradual efficiency drift weeks before an unexpected midsummer outage. Systematic diagnostics save energy, protect million-dollar mechanical plants, and earn immediate trust from facility directors. Explore commercial chiller guides and connect with master HVAC technicians right here on ConnectLn.",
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
        text: "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications. Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast. Comparing live condenser approach temperatures and subcooling values against manufacturer charts confirms balanced heat transfer and peak chiller efficiency. Systematic blueprint diagnostics prevent costly downtime and keep commercial buildings running efficiently.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Commercial chillers are the cooling heart of hospitals, data centers, and office towers, and guessing at repairs can cost tens of thousands of dollars in compressor damage. Great commercial technicians never hook up refrigerant hoses first. Instead, they start with a disciplined visual walkaround against the mechanical blueprint, checking pump pressures, condenser water strainers, oil sight glasses, and active building automation alarms.",
      },
      {
        timestamp: "00:59",
        startSec: 59,
        text: "Once baseline conditions are verified, connect calibrated digital probes to measure evaporator saturation, compressor superheat, and condenser subcooling simultaneously. Pay special attention to condenser approach temperature—the difference between leaving condenser water temperature and saturated condensing temperature. A rising approach temperature immediately reveals fouled condenser tubes or air trapped in the water loop rather than a refrigerant charge issue.",
      },
      {
        timestamp: "01:29",
        startSec: 89,
        text: "Listen closely to compressor acoustics for abnormal bearing rumble or liquid slugging, verify chilled-water delta-T matches design load, and compare live amp draw against nameplate ratings. Documenting these exact numbers in the plant log lets your team spot gradual efficiency drift weeks before an unexpected midsummer outage.",
      },
      {
        timestamp: "01:53",
        startSec: 113,
        text: "Systematic diagnostics save energy, protect million-dollar mechanical plants, and earn immediate trust from facility directors. Explore commercial chiller guides and connect with master HVAC technicians right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "gZT9y0Ougao",
    slug: "solar-pv-grid-gemini",
    mp4Url: "/videos/connectln-gemini/solar-pv-grid-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/solar-pv-grid-gemini-poster.jpg",
    title: "Utility-Scale Solar PV Inverter & Grid Interconnection",
    speaker: "Nadia Benali, PE",
    speakerHeadline: "Clean Energy Grid Interconnection & Utility Solar Engineer",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "solar_installer",
    durationLabel: "2:00",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid. Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage. With three-phase voltage balanced and anti-islanding protection verified, the inverter synchronizes cleanly to export utility-grade solar energy. Careful interconnection testing ensures clean solar generation integrates safely into the regional power grid. Utility-scale solar arrays generate high-voltage direct current the moment sunlight hits the glass, meaning strings remain live even when inverters are turned off. Safe commissioning requires treating every combiner box and DC homerun as an energized hazard until verified isolated. Proper interconnection testing ensures clean solar energy flows smoothly into the utility grid without destabilizing voltage or frequency. Commissioning engineers begin at the DC combiner boxes, verifying open-circuit string voltage, insulation resistance, and exact polarity before closing any DC disconnect. Inside the central inverter, they confirm balanced three-phase AC output, inspect protective relay trip curves, and test automatic synchronization with utility grid frequency so power ramps cleanly without harmonic distortion. One of the most critical code checks under I-E-E-E 1547 is anti-islanding protection. Engineers verify that if the utility feeder drops offline during a storm or maintenance outage, the solar inverter disconnects automatically within fractions of a second so it never backfeeds power onto lines where utility crews are working. Logging every string test and thermal scan completes the commissioning package. Disciplined solar commissioning turns sunlight into dependable, utility-grade megawatts. Connect with renewable energy engineers, electrical crews, and clean-grid projects right here on ConnectLn.",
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
        text: "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid. Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage. With three-phase voltage balanced and anti-islanding protection verified, the inverter synchronizes cleanly to export utility-grade solar energy. Careful interconnection testing ensures clean solar generation integrates safely into the regional power grid.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Utility-scale solar arrays generate high-voltage direct current the moment sunlight hits the glass, meaning strings remain live even when inverters are turned off. Safe commissioning requires treating every combiner box and DC homerun as an energized hazard until verified isolated. Proper interconnection testing ensures clean solar energy flows smoothly into the utility grid without destabilizing voltage or frequency.",
      },
      {
        timestamp: "00:56",
        startSec: 56,
        text: "Commissioning engineers begin at the DC combiner boxes, verifying open-circuit string voltage, insulation resistance, and exact polarity before closing any DC disconnect. Inside the central inverter, they confirm balanced three-phase AC output, inspect protective relay trip curves, and test automatic synchronization with utility grid frequency so power ramps cleanly without harmonic distortion.",
      },
      {
        timestamp: "01:21",
        startSec: 81,
        text: "One of the most critical code checks under I-E-E-E 1547 is anti-islanding protection. Engineers verify that if the utility feeder drops offline during a storm or maintenance outage, the solar inverter disconnects automatically within fractions of a second so it never backfeeds power onto lines where utility crews are working. Logging every string test and thermal scan completes the commissioning package.",
      },
      {
        timestamp: "01:47",
        startSec: 107,
        text: "Disciplined solar commissioning turns sunlight into dependable, utility-grade megawatts. Connect with renewable energy engineers, electrical crews, and clean-grid projects right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "6Ixvw0PpE6s",
    slug: "physician-pocus-gemini",
    mp4Url: "/videos/connectln-gemini/physician-pocus-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/physician-pocus-gemini-poster.jpg",
    title: "Attending Physician Briefing: Bedside POCUS Ultrasound & Sepsis Bundle",
    speaker: "Dr. Marcus Holloway, MD, FACP",
    speakerHeadline: "Board-Certified Attending Physician · ICU & Critical Care Diagnostics",
    speakerAvatar: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "physician",
    durationLabel: "1:59",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation. Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle. Reassessing fluid responsiveness alongside trending lactate levels allows the clinical team to tailor resuscitation accurately to each patient. Real-time bedside ultrasound turns immediate physiological insight into safer, faster patient care. In acute sepsis, every hour counts, and giving either too little or too much intravenous fluid can harm a critically ill patient. Point-of-care ultrasound—known as POCUS—lets attending physicians look directly at heart contractility, lung aeration, and inferior vena cava collapsibility right at the bedside within minutes, guiding resuscitation with real-time physiology instead of guesswork. Using a phased-array probe, the physician first assesses left ventricular squeeze and checks for hidden pericardial effusion or right-heart strain. Next, scanning the inferior vena cava just below the diaphragm shows whether the vessel collapses significantly during inspiration—a practical indicator that the patient is likely to respond positively to targeted crystalloid boluses while lung fields remain clear of B-lines. Ultrasound findings work hand in hand with the full sepsis bundle: draw blood cultures promptly, administer broad-spectrum antibiotics early, trend serial serum lactate levels, and reassess perfusion dynamically after every intervention. Re-scanning the lungs and heart if blood pressure stays low tells the team immediately when to transition from fluids to targeted vasopressor support. Bedside ultrasound bridges immediate anatomical clarity with compassionate, evidence-based medicine. Join attending physicians, residents, and acute-care educators advancing frontline clinical practice right here on ConnectLn.",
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
        text: "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation. Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle. Reassessing fluid responsiveness alongside trending lactate levels allows the clinical team to tailor resuscitation accurately to each patient. Real-time bedside ultrasound turns immediate physiological insight into safer, faster patient care.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "In acute sepsis, every hour counts, and giving either too little or too much intravenous fluid can harm a critically ill patient. Point-of-care ultrasound—known as POCUS—lets attending physicians look directly at heart contractility, lung aeration, and inferior vena cava collapsibility right at the bedside within minutes, guiding resuscitation with real-time physiology instead of guesswork.",
      },
      {
        timestamp: "00:53",
        startSec: 53,
        text: "Using a phased-array probe, the physician first assesses left ventricular squeeze and checks for hidden pericardial effusion or right-heart strain. Next, scanning the inferior vena cava just below the diaphragm shows whether the vessel collapses significantly during inspiration—a practical indicator that the patient is likely to respond positively to targeted crystalloid boluses while lung fields remain clear of B-lines.",
      },
      {
        timestamp: "01:18",
        startSec: 78,
        text: "Ultrasound findings work hand in hand with the full sepsis bundle: draw blood cultures promptly, administer broad-spectrum antibiotics early, trend serial serum lactate levels, and reassess perfusion dynamically after every intervention. Re-scanning the lungs and heart if blood pressure stays low tells the team immediately when to transition from fluids to targeted vasopressor support.",
      },
      {
        timestamp: "01:43",
        startSec: 103,
        text: "Bedside ultrasound bridges immediate anatomical clarity with compassionate, evidence-based medicine. Join attending physicians, residents, and acute-care educators advancing frontline clinical practice right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "tRCvagjqx3c",
    slug: "cyber-ad-defense-gemini",
    mp4Url: "/videos/connectln-gemini/cyber-ad-defense-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/cyber-ad-defense-gemini-poster.jpg",
    title: "Active Directory Lateral Movement & Kerberos Defense",
    speaker: "Marcus Vance, CISO",
    speakerHeadline: "Principal Red Team & Enterprise Active Directory Architect",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "red_team_operator",
    durationLabel: "2:09",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption. Harden service accounts with long random passwords and enforce AES encryption across your domain controllers. Auditing domain controller logs confirms that legacy encryption is disabled and automated alerts catch anomalous service ticket requests in seconds. Layered identity hardening keeps enterprise directories resilient and protects every connected workload. In enterprise cybersecurity incidents, intruders rarely stop at the first compromised laptop—their real goal is escalating privileges inside Active Directory to control the entire domain. One of the most common techniques is Kerberoasting, where an adversary queries Service Principal Names across the directory to harvest service tickets encrypted with weak legacy algorithms and crack them offline. Defenders stay ahead by monitoring domain controller Event ID 4769 logs specifically for sudden spikes in service ticket requests using legacy RC4 encryption. Immediately strengthen service accounts by migrating them to Group Managed Service Accounts with automatic long random password rotation, enforcing strict AES-256 Kerberos encryption, and removing unnecessary domain admin privileges from everyday workstations. Pair encryption hardening with strict administrative tiering so privileged credentials never touch standard user endpoints or internet-facing servers. Run regular automated bloodhound and identity posture reviews to eliminate hidden delegation paths and verify that security operations alerts trigger within seconds of suspicious ticket behavior. Proactive Active Directory hardening shuts down lateral movement before an incident becomes a full-scale breach. Collaborate with security architects, SOC analysts, and cloud defenders right here on ConnectLn.",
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
        text: "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption. Harden service accounts with long random passwords and enforce AES encryption across your domain controllers. Auditing domain controller logs confirms that legacy encryption is disabled and automated alerts catch anomalous service ticket requests in seconds. Layered identity hardening keeps enterprise directories resilient and protects every connected workload.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "In enterprise cybersecurity incidents, intruders rarely stop at the first compromised laptop—their real goal is escalating privileges inside Active Directory to control the entire domain. One of the most common techniques is Kerberoasting, where an adversary queries Service Principal Names across the directory to harvest service tickets encrypted with weak legacy algorithms and crack them offline.",
      },
      {
        timestamp: "00:57",
        startSec: 57,
        text: "Defenders stay ahead by monitoring domain controller Event ID 4769 logs specifically for sudden spikes in service ticket requests using legacy RC4 encryption. Immediately strengthen service accounts by migrating them to Group Managed Service Accounts with automatic long random password rotation, enforcing strict AES-256 Kerberos encryption, and removing unnecessary domain admin privileges from everyday workstations.",
      },
      {
        timestamp: "01:28",
        startSec: 88,
        text: "Pair encryption hardening with strict administrative tiering so privileged credentials never touch standard user endpoints or internet-facing servers. Run regular automated bloodhound and identity posture reviews to eliminate hidden delegation paths and verify that security operations alerts trigger within seconds of suspicious ticket behavior.",
      },
      {
        timestamp: "01:53",
        startSec: 113,
        text: "Proactive Active Directory hardening shuts down lateral movement before an incident becomes a full-scale breach. Collaborate with security architects, SOC analysts, and cloud defenders right here on ConnectLn.",
      },
    ],
  },
  // ─── BATCH 2: HEALTHCARE, AVIATION, HIGH-STEEL, EV, CLOUD, CIVIL & FINANCE ───
  {
    youtubeId: "aJKt5o5szVU",
    slug: "nurse-icu-gemini",
    mp4Url: "/videos/connectln-gemini/nurse-icu-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/nurse-icu-gemini-poster.jpg",
    title: "Registered Nurse & ICU Critical Care: Hemodynamic Telemetry & Vasopressors",
    speaker: "Maya Lin-Vasquez, BSN, RN, CCRN",
    speakerHeadline: "Level-1 ICU Charge Nurse & Critical Care Educator",
    speakerAvatar: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "registered_nurse",
    durationLabel: "1:58",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stabilize septic shock, continuously track mean arterial pressure on the arterial line waveform while titrating norepinephrine. Confirm pump rate changes in microgram-per-kilogram-per-minute increments and verify distal perfusion with each adjustment. Once mean arterial pressure stabilizes above target, verifying pump dosing accuracy and documenting perfusion checks keeps bedside care seamless. Continuous vigilance and precise titration protect vulnerable patients every minute of the shift. When a patient enters septic shock, blood vessels dilate and vital organs struggle to receive oxygen-rich blood flow. Registered nurses in the ICU serve as the continuous clinical guardian at the bedside, interpreting beat-to-beat arterial line waveforms and adjusting vasoactive medications smoothly to protect the brain, kidneys, and heart. Always confirm the arterial transducer is leveled accurately to the phlebostatic axis and square-wave tested before relying on pressure readings. Titrate norepinephrine through a dedicated central line using smart-pump weight-based guardrails in microgram-per-kilogram-per-minute increments, targeting a mean arterial pressure of at least sixty-five millimeters of mercury while avoiding abrupt swings that strain cardiac workload. Numbers on a monitor tell only half the story. After every titration step, check capillary refill, skin warmth, urine output, and mental status to confirm real end-organ perfusion. Document exact dose changes cleanly and communicate trends using structured SBAR handoffs so physicians and incoming shift nurses share a complete clinical picture. Calm clinical judgment and attentive bedside titration save lives every hour in critical care. Share nursing best practices and connect with verified ICU professionals right here on ConnectLn.",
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
        text: "To stabilize septic shock, continuously track mean arterial pressure on the arterial line waveform while titrating norepinephrine. Confirm pump rate changes in microgram-per-kilogram-per-minute increments and verify distal perfusion with each adjustment. Once mean arterial pressure stabilizes above target, verifying pump dosing accuracy and documenting perfusion checks keeps bedside care seamless. Continuous vigilance and precise titration protect vulnerable patients every minute of the shift.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "When a patient enters septic shock, blood vessels dilate and vital organs struggle to receive oxygen-rich blood flow. Registered nurses in the ICU serve as the continuous clinical guardian at the bedside, interpreting beat-to-beat arterial line waveforms and adjusting vasoactive medications smoothly to protect the brain, kidneys, and heart.",
      },
      {
        timestamp: "00:53",
        startSec: 53,
        text: "Always confirm the arterial transducer is leveled accurately to the phlebostatic axis and square-wave tested before relying on pressure readings. Titrate norepinephrine through a dedicated central line using smart-pump weight-based guardrails in microgram-per-kilogram-per-minute increments, targeting a mean arterial pressure of at least sixty-five millimeters of mercury while avoiding abrupt swings that strain cardiac workload.",
      },
      {
        timestamp: "01:18",
        startSec: 78,
        text: "Numbers on a monitor tell only half the story. After every titration step, check capillary refill, skin warmth, urine output, and mental status to confirm real end-organ perfusion. Document exact dose changes cleanly and communicate trends using structured SBAR handoffs so physicians and incoming shift nurses share a complete clinical picture.",
      },
      {
        timestamp: "01:43",
        startSec: 103,
        text: "Calm clinical judgment and attentive bedside titration save lives every hour in critical care. Share nursing best practices and connect with verified ICU professionals right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "xjSg0OIigI0",
    slug: "surgeon-or-gemini",
    mp4Url: "/videos/connectln-gemini/surgeon-or-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/surgeon-or-gemini-poster.jpg",
    title: "Operating Room Sterile Field, Robotic Surgery & Perioperative Standards",
    speaker: "Dr. Claire Sterling, MD, FACS",
    speakerHeadline: "Surgical Services Director · Minimally Invasive & Robotic Surgery",
    speakerAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "surgeon_specialist_md",
    durationLabel: "1:57",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before any incision, the surgical team conducts a Safe Surgery Time-Out to verify patient identity, site, and procedure. Maintaining an unbroken sterile field around precision robotic arms ensures strict perioperative safety. Confirming sterile instrument counts and console calibration gives every clinician shared situational awareness from start to finish. Unwavering teamwork and disciplined checklist protocols form the foundation of modern surgical safety. Modern robotic-assisted surgery delivers millimeter precision through tiny incisions, yet technology is only as safe as the human discipline surrounding it. Before a single instrument touches the patient, the entire operating room pauses for a structured Safe Surgery Time-Out—confirming patient identity, exact surgical site, planned procedure, antibiotic timing, and anticipated critical steps. Throughout docking and operation of robotic arms, every team member guards the sterile boundary from chest height to table level. Scrub technicians pass instruments cleanly, circulating nurses verify sterile indicator strips on every tray, and the surgical team tracks robotic arm clearance carefully so mechanical motion never brushes non-sterile equipment or compromises draping. Before closure, the scrub nurse and circulating nurse perform disciplined audible sponge, needle, and instrument counts while the surgeon confirms hemostasis and reviews high-definition console visuals. Closed-loop communication—repeating back critical requests clearly—ensures zero misunderstandings during high-focus moments. Unwavering sterile technique and respectful teamwork are the true hallmarks of a world-class operating room. Connect with surgeons, perioperative nurses, and surgical technologists right here on ConnectLn.",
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
        text: "Before any incision, the surgical team conducts a Safe Surgery Time-Out to verify patient identity, site, and procedure. Maintaining an unbroken sterile field around precision robotic arms ensures strict perioperative safety. Confirming sterile instrument counts and console calibration gives every clinician shared situational awareness from start to finish. Unwavering teamwork and disciplined checklist protocols form the foundation of modern surgical safety.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Modern robotic-assisted surgery delivers millimeter precision through tiny incisions, yet technology is only as safe as the human discipline surrounding it. Before a single instrument touches the patient, the entire operating room pauses for a structured Safe Surgery Time-Out—confirming patient identity, exact surgical site, planned procedure, antibiotic timing, and anticipated critical steps.",
      },
      {
        timestamp: "00:56",
        startSec: 56,
        text: "Throughout docking and operation of robotic arms, every team member guards the sterile boundary from chest height to table level. Scrub technicians pass instruments cleanly, circulating nurses verify sterile indicator strips on every tray, and the surgical team tracks robotic arm clearance carefully so mechanical motion never brushes non-sterile equipment or compromises draping.",
      },
      {
        timestamp: "01:21",
        startSec: 81,
        text: "Before closure, the scrub nurse and circulating nurse perform disciplined audible sponge, needle, and instrument counts while the surgeon confirms hemostasis and reviews high-definition console visuals. Closed-loop communication—repeating back critical requests clearly—ensures zero misunderstandings during high-focus moments.",
      },
      {
        timestamp: "01:43",
        startSec: 103,
        text: "Unwavering sterile technique and respectful teamwork are the true hallmarks of a world-class operating room. Connect with surgeons, perioperative nurses, and surgical technologists right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "D-nOuNU9LcQ",
    slug: "aviation-cockpit-gemini",
    mp4Url: "/videos/connectln-gemini/aviation-cockpit-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/aviation-cockpit-gemini-poster.jpg",
    title: "Commercial Aviation & Flight Deck Operations: IFR Glass Cockpit & Turbine Pre-Flight",
    speaker: "Capt. Nathan Brooks, ATP",
    speakerHeadline: "Commercial Airline Captain · IFR Glass Cockpit & Flight Safety",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "aviation_logistics",
    professionId: "commercial_pilot",
    durationLabel: "1:49",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before every departure, flight crews inspect turbine fan blades and intake clearances on the sunlit tarmac. Inside the flight deck, pilots cross-check dual IFR glass cockpit displays to verify complete instrument redundancy. Cross-checking route waypoints, fuel balance, and engine parameters on dual flight displays guarantees full system readiness before pushback. Methodical pre-flight verification ensures every commercial departure begins with precision and confidence. Commercial aviation achieves an extraordinary safety record because nothing is left to memory or habit. Every departure follows a two-layer verification cycle: a thorough exterior walkaround inspecting physical airframe and turbine health, followed by structured glass-cockpit cross-checks inside the flight deck. On the tarmac, pilots inspect fan blades for foreign-object nicks, verify pitot tubes and static ports are completely clear, and check landing gear struts and brake wear pins. Inside the flight deck, the captain and first officer independently verify flight-plan waypoints, altimeter barometric settings, fuel balance, and dual primary flight displays so every air-data computer agrees before pushback. Rather than rushing through switches silently, flight crews execute challenge-and-response checklists aloud and brief takeoff speeds, engine-out climb profiles, and weather alternates together. That shared mental model means both pilots know exactly how to respond smoothly if conditions change unexpectedly. Methodical preparation and clear cockpit communication make every flight safe, smooth, and dependable. Network with commercial pilots, aviation mechanics, and flight operations leaders right here on ConnectLn.",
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
        text: "Before every departure, flight crews inspect turbine fan blades and intake clearances on the sunlit tarmac. Inside the flight deck, pilots cross-check dual IFR glass cockpit displays to verify complete instrument redundancy. Cross-checking route waypoints, fuel balance, and engine parameters on dual flight displays guarantees full system readiness before pushback. Methodical pre-flight verification ensures every commercial departure begins with precision and confidence.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Commercial aviation achieves an extraordinary safety record because nothing is left to memory or habit. Every departure follows a two-layer verification cycle: a thorough exterior walkaround inspecting physical airframe and turbine health, followed by structured glass-cockpit cross-checks inside the flight deck.",
      },
      {
        timestamp: "00:50",
        startSec: 50,
        text: "On the tarmac, pilots inspect fan blades for foreign-object nicks, verify pitot tubes and static ports are completely clear, and check landing gear struts and brake wear pins. Inside the flight deck, the captain and first officer independently verify flight-plan waypoints, altimeter barometric settings, fuel balance, and dual primary flight displays so every air-data computer agrees before pushback.",
      },
      {
        timestamp: "01:14",
        startSec: 74,
        text: "Rather than rushing through switches silently, flight crews execute challenge-and-response checklists aloud and brief takeoff speeds, engine-out climb profiles, and weather alternates together. That shared mental model means both pilots know exactly how to respond smoothly if conditions change unexpectedly.",
      },
      {
        timestamp: "01:34",
        startSec: 94,
        text: "Methodical preparation and clear cockpit communication make every flight safe, smooth, and dependable. Network with commercial pilots, aviation mechanics, and flight operations leaders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "Nj0D_HVBlrk",
    slug: "ironworker-highsteel-gemini",
    mp4Url: "/videos/connectln-gemini/ironworker-highsteel-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/ironworker-highsteel-gemini-poster.jpg",
    title: "Structural Union Ironworker & High-Steel Crane Erection: Bolt-Up & Alignment",
    speaker: "Marcus Kowalski, Local 40",
    speakerHeadline: "Structural Union Ironworker · High-Steel Crane Erection Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "ironworker",
    durationLabel: "1:46",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "As the crane lowers the massive steel I-beam into position, union ironworkers guide the load and drive a spud wrench through the flange to align the bolt holes. Once pinned, high-strength structural bolts are tightened to lock the skeleton of the skyline securely in place. Tensioning each structural bolt to specification and confirming plumb alignment locks the steel bay rigidly into the tower frame. Precision alignment and disciplined rigging turn raw steel girders into lasting urban skylines. High-steel erection combines heavy crane logistics with millimeter structural alignment hundreds of feet above city streets. Union ironworkers translate engineering drawings into towering steel bays where every beam-to-column connection carries wind loads, floor weights, and seismic forces across the entire skyscraper. As the tower crane eases a multi-ton wide-flange I-beam into position, connectors guide the load steadily using tag lines and clear hand or radio signals. Driving the tapered handle of a spud wrench through matching flange holes aligns the steel precisely so erection bolts can be inserted immediately, securing the piece before the crane hook is released. Once the bay is pinned, the bolt-up crew follows behind with calibrated tension-control wrenches, verifying proper bolt torque and checking column plumbness with optical survey instruments. Keeping harness tie-offs clipped to rated lifelines at all times ensures zero compromises on elevated safety. Skill, courage, and precision rigging turn raw steel beams into iconic skylines built to stand for a century. Connect with structural ironworkers, crane operators, and project superintendents right here on ConnectLn.",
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
        text: "As the crane lowers the massive steel I-beam into position, union ironworkers guide the load and drive a spud wrench through the flange to align the bolt holes. Once pinned, high-strength structural bolts are tightened to lock the skeleton of the skyline securely in place. Tensioning each structural bolt to specification and confirming plumb alignment locks the steel bay rigidly into the tower frame. Precision alignment and disciplined rigging turn raw steel girders into lasting urban skylines.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "High-steel erection combines heavy crane logistics with millimeter structural alignment hundreds of feet above city streets. Union ironworkers translate engineering drawings into towering steel bays where every beam-to-column connection carries wind loads, floor weights, and seismic forces across the entire skyscraper.",
      },
      {
        timestamp: "00:50",
        startSec: 50,
        text: "As the tower crane eases a multi-ton wide-flange I-beam into position, connectors guide the load steadily using tag lines and clear hand or radio signals. Driving the tapered handle of a spud wrench through matching flange holes aligns the steel precisely so erection bolts can be inserted immediately, securing the piece before the crane hook is released.",
      },
      {
        timestamp: "01:12",
        startSec: 72,
        text: "Once the bay is pinned, the bolt-up crew follows behind with calibrated tension-control wrenches, verifying proper bolt torque and checking column plumbness with optical survey instruments. Keeping harness tie-offs clipped to rated lifelines at all times ensures zero compromises on elevated safety.",
      },
      {
        timestamp: "01:31",
        startSec: 91,
        text: "Skill, courage, and precision rigging turn raw steel beams into iconic skylines built to stand for a century. Connect with structural ironworkers, crane operators, and project superintendents right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "t_jDdsC5UBc",
    slug: "ev-battery-800v-gemini",
    mp4Url: "/videos/connectln-gemini/ev-battery-800v-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/ev-battery-800v-gemini-poster.jpg",
    title: "800V EV Battery Pack De-Energization & NFPA 790 Safety",
    speaker: "Callum Reid, ASE L3",
    speakerHeadline: "Master High-Voltage EV Technician · 800V Powertrain Diagnostics",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "ev_technician",
    durationLabel: "1:58",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Under NFPA 790 protocols, wear inspected Class 0 insulated gloves with leather protectors to pull the orange service disconnect. Always confirm zero potential across the 800-volt bus using a CAT IV multimeter before touching internal conductors. Logging zero-potential readings, applying lockout tags, and inspecting thermal seals guarantees safe access before any pack repair begins. Following NFPA 790 verification step by step makes high-voltage EV maintenance completely safe and repeatable. Next-generation electric vehicles use eight-hundred-volt battery packs to enable ultra-fast charging and high motor efficiency. Unlike traditional twelve-volt automotive systems, high-voltage DC traction packs can deliver severe arc-flash energy if serviced improperly. That is why NFPA 790 and manufacturer high-voltage safety protocols are mandatory before opening any orange-cabled component. Start by isolating the service bay with clear safety cones and verifying your Class Zero insulated rubber gloves with an air test inside protective leather outer gloves. Power down the vehicle, wait the required capacitor discharge period, and remove the orange high-voltage service disconnect plug. Then follow the live-dead-live verification rule using a CAT Four multimeter: test the meter on a known live source, measure zero volts across the vehicle high-voltage bus, and re-test the meter on the known source to prove it never failed. Place the service disconnect plug in a locked box with your personal tag so nobody can re-energize the vehicle while you work. Before reassembly, inspect coolant manifold seals and high-voltage interlock loops carefully so the battery management system clears all diagnostics cleanly. Disciplined high-voltage verification makes electric vehicle repair completely safe, repeatable, and profitable. Connect with master EV technicians and fleet service engineers right here on ConnectLn.",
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
        text: "Under NFPA 790 protocols, wear inspected Class 0 insulated gloves with leather protectors to pull the orange service disconnect. Always confirm zero potential across the 800-volt bus using a CAT IV multimeter before touching internal conductors. Logging zero-potential readings, applying lockout tags, and inspecting thermal seals guarantees safe access before any pack repair begins. Following NFPA 790 verification step by step makes high-voltage EV maintenance completely safe and repeatable.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Next-generation electric vehicles use eight-hundred-volt battery packs to enable ultra-fast charging and high motor efficiency. Unlike traditional twelve-volt automotive systems, high-voltage DC traction packs can deliver severe arc-flash energy if serviced improperly. That is why NFPA 790 and manufacturer high-voltage safety protocols are mandatory before opening any orange-cabled component.",
      },
      {
        timestamp: "00:55",
        startSec: 55,
        text: "Start by isolating the service bay with clear safety cones and verifying your Class Zero insulated rubber gloves with an air test inside protective leather outer gloves. Power down the vehicle, wait the required capacitor discharge period, and remove the orange high-voltage service disconnect plug. Then follow the live-dead-live verification rule using a CAT Four multimeter: test the meter on a known live source, measure zero volts across the vehicle high-voltage bus, and re-test the meter on the known source to prove it never failed.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "Place the service disconnect plug in a locked box with your personal tag so nobody can re-energize the vehicle while you work. Before reassembly, inspect coolant manifold seals and high-voltage interlock loops carefully so the battery management system clears all diagnostics cleanly.",
      },
      {
        timestamp: "01:44",
        startSec: 104,
        text: "Disciplined high-voltage verification makes electric vehicle repair completely safe, repeatable, and profitable. Connect with master EV technicians and fleet service engineers right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "slJP_CS5XcE",
    slug: "cloud-k8s-ebpf-gemini",
    mp4Url: "/videos/connectln-gemini/cloud-k8s-ebpf-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/cloud-k8s-ebpf-gemini-poster.jpg",
    title: "Production Kubernetes Hardening & eBPF Observability",
    speaker: "Priya Natarajan",
    speakerHeadline: "Principal Site Reliability Engineer · Cloud Native & eBPF Security",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "cloud_engineer",
    durationLabel: "1:58",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "By attaching eBPF programs directly at the Linux kernel level, we gain instant visibility into every pod network event without sidecar overhead. This lets us enforce zero-trust packet policies and detect anomalous container processes at native kernel speed. Live kernel-level service maps verify namespace isolation and sub-millisecond routing across every microservice without adding container overhead. Kernel-native observability gives platform teams complete production clarity at enterprise scale. In modern Kubernetes clusters running thousands of short-lived containers, traditional monitoring agents and sidecar proxies consume heavy CPU and memory while still missing low-level kernel events. Extended Berkeley Packet Filter—or eBPF—lets platform engineers run verified, sandboxed programs directly inside the Linux kernel for deep visibility with virtually zero performance penalty. By hooking directly into kernel socket and syscall events, eBPF maps every pod-to-pod connection, DNS lookup, and TLS handshake in real time without modifying application code. Security teams use that identity-aware telemetry to enforce strict Layer Seven network policies and block unexpected container processes or privilege-escalation attempts the instant they appear. To keep production clusters healthy, combine eBPF observability with immutable container images, read-only root filesystems, and automated policy audits in your CI/CD pipeline. Watching sub-millisecond latency histograms alongside drop metrics helps teams pinpoint service bottlenecks in seconds instead of hours. Kernel-native observability gives platform and security teams unified clarity across massive cloud deployments. Exchange architecture blueprints with Kubernetes and SRE engineers right here on ConnectLn.",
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
        text: "By attaching eBPF programs directly at the Linux kernel level, we gain instant visibility into every pod network event without sidecar overhead. This lets us enforce zero-trust packet policies and detect anomalous container processes at native kernel speed. Live kernel-level service maps verify namespace isolation and sub-millisecond routing across every microservice without adding container overhead. Kernel-native observability gives platform teams complete production clarity at enterprise scale.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "In modern Kubernetes clusters running thousands of short-lived containers, traditional monitoring agents and sidecar proxies consume heavy CPU and memory while still missing low-level kernel events. Extended Berkeley Packet Filter—or eBPF—lets platform engineers run verified, sandboxed programs directly inside the Linux kernel for deep visibility with virtually zero performance penalty.",
      },
      {
        timestamp: "00:56",
        startSec: 56,
        text: "By hooking directly into kernel socket and syscall events, eBPF maps every pod-to-pod connection, DNS lookup, and TLS handshake in real time without modifying application code. Security teams use that identity-aware telemetry to enforce strict Layer Seven network policies and block unexpected container processes or privilege-escalation attempts the instant they appear.",
      },
      {
        timestamp: "01:22",
        startSec: 82,
        text: "To keep production clusters healthy, combine eBPF observability with immutable container images, read-only root filesystems, and automated policy audits in your CI/CD pipeline. Watching sub-millisecond latency histograms alongside drop metrics helps teams pinpoint service bottlenecks in seconds instead of hours.",
      },
      {
        timestamp: "01:43",
        startSec: 103,
        text: "Kernel-native observability gives platform and security teams unified clarity across massive cloud deployments. Exchange architecture blueprints with Kubernetes and SRE engineers right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "fqKYSxqJoN8",
    slug: "civil-megaproject-gemini",
    mp4Url: "/videos/connectln-gemini/civil-megaproject-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/civil-megaproject-gemini-poster.jpg",
    title: "On-Site Megaproject Walkthrough: $1.8B Commercial High-Rise Construction",
    speaker: "Suzzan Coldwell, PE",
    speakerHeadline: "Principal Structural Civil Engineer · Commercial High-Rise & Infrastructure",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "civil_engineer",
    durationLabel: "2:03",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Continuous post-tensioned concrete pours eliminate weak cold joints while keeping floor slabs remarkably thin. Pair that core strength with unitized glass curtain walls, and a billion-dollar tower rises safely above the skyline. Coordinating cured slab elevation surveys with crane hoisting schedules keeps structural concrete and glass facade installation moving in lockstep. Synchronized structural engineering transforms ambitious blueprints into resilient modern landmarks. Constructing a commercial high-rise megaproject requires orchestrating structural engineering, concrete chemistry, crane logistics, and facade precision simultaneously. Every floor slab must carry immense gravity and wind loads while staying slim enough to maximize ceiling height and usable interior space across sixty or more stories. Continuous concrete pours eliminate weak cold joints across the structural core and floor decks. High-strength steel post-tensioning tendons embedded inside the slab are stressed with hydraulic jacks once concrete reaches target compressive strength, keeping slabs remarkably thin and crack-resistant. Right behind the structural crews, tower cranes hoist pre-assembled unitized glass curtain-wall panels directly onto floor-edge anchors for rapid weather-tight enclosure. On a megaproject, millimeter survey control keeps elevator shafts plumb from basement to roof while digital BIM coordination ensures electrical risers, chilled-water mains, and fire protection sprinklers never collide. Daily safety briefings and load-path verifications keep hundreds of skilled tradespeople working smoothly together. Megaprojects succeed when structural engineers and field trades operate as one synchronized team. Explore civil engineering case studies and global infrastructure careers right here on ConnectLn.",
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
        text: "Continuous post-tensioned concrete pours eliminate weak cold joints while keeping floor slabs remarkably thin. Pair that core strength with unitized glass curtain walls, and a billion-dollar tower rises safely above the skyline. Coordinating cured slab elevation surveys with crane hoisting schedules keeps structural concrete and glass facade installation moving in lockstep. Synchronized structural engineering transforms ambitious blueprints into resilient modern landmarks.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Constructing a commercial high-rise megaproject requires orchestrating structural engineering, concrete chemistry, crane logistics, and facade precision simultaneously. Every floor slab must carry immense gravity and wind loads while staying slim enough to maximize ceiling height and usable interior space across sixty or more stories.",
      },
      {
        timestamp: "00:54",
        startSec: 54,
        text: "Continuous concrete pours eliminate weak cold joints across the structural core and floor decks. High-strength steel post-tensioning tendons embedded inside the slab are stressed with hydraulic jacks once concrete reaches target compressive strength, keeping slabs remarkably thin and crack-resistant. Right behind the structural crews, tower cranes hoist pre-assembled unitized glass curtain-wall panels directly onto floor-edge anchors for rapid weather-tight enclosure.",
      },
      {
        timestamp: "01:25",
        startSec: 85,
        text: "On a megaproject, millimeter survey control keeps elevator shafts plumb from basement to roof while digital BIM coordination ensures electrical risers, chilled-water mains, and fire protection sprinklers never collide. Daily safety briefings and load-path verifications keep hundreds of skilled tradespeople working smoothly together.",
      },
      {
        timestamp: "01:49",
        startSec: 109,
        text: "Megaprojects succeed when structural engineers and field trades operate as one synchronized team. Explore civil engineering case studies and global infrastructure careers right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "zX6pHICiG4Q",
    slug: "finance-datacenter-gemini",
    mp4Url: "/videos/connectln-gemini/finance-datacenter-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/finance-datacenter-gemini-poster.jpg",
    title: "Executive Capital Allocation: Steering Multi-Billion-Dollar AI Data Center & Grid Investments",
    speaker: "Claire Vance, CFA",
    speakerHeadline: "Managing Director · Infrastructure Capital & AI Compute Grid Strategy",
    speakerAvatar: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "finance_business",
    professionId: "financial_analyst",
    durationLabel: "1:56",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Disciplined AI capital allocation requires pacing multi-billion-dollar CapEx directly alongside verified gigawatt grid capacity and thermal efficiency. By anchoring compute buildouts to dedicated power infrastructure, executives protect long-term cash flow while scaling resilient AI. Matching compute rack density with confirmed substation megawatts and liquid cooling efficiency safeguards return on capital across every expansion phase. Disciplined infrastructure alignment turns multi-billion-dollar AI investments into durable enterprise value. Building hyperscale AI data centers is no longer just a software decision—it is one of the largest physical infrastructure investments in modern finance. Multi-billion-dollar GPU clusters depend completely on dedicated utility substation megawatts, high-density liquid cooling, and resilient fiber backbones. Capital deployed ahead of confirmed power delivery sits idle and erodes return on invested capital. Disciplined chief financial officers and infrastructure executives pace capital tranches directly against utility interconnection milestones and verified Power Usage Effectiveness targets. Investing early in direct-to-chip liquid cooling and high-efficiency switchgear cuts ongoing megawatt operating costs dramatically while enabling denser compute racks inside the same physical footprint. Before approving each expansion phase, leadership stress-tests power-purchase agreements, equipment depreciation curves, and customer utilization commitments. Balancing contracted long-term compute demand with flexible modular construction protects free cash flow through rapid hardware generation cycles. Connecting financial discipline with physical engineering reality is how executives build enduring AI enterprises. Engage with infrastructure investors, CFOs, and data center leaders right here on ConnectLn.",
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
        text: "Disciplined AI capital allocation requires pacing multi-billion-dollar CapEx directly alongside verified gigawatt grid capacity and thermal efficiency. By anchoring compute buildouts to dedicated power infrastructure, executives protect long-term cash flow while scaling resilient AI. Matching compute rack density with confirmed substation megawatts and liquid cooling efficiency safeguards return on capital across every expansion phase. Disciplined infrastructure alignment turns multi-billion-dollar AI investments into durable enterprise value.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Building hyperscale AI data centers is no longer just a software decision—it is one of the largest physical infrastructure investments in modern finance. Multi-billion-dollar GPU clusters depend completely on dedicated utility substation megawatts, high-density liquid cooling, and resilient fiber backbones. Capital deployed ahead of confirmed power delivery sits idle and erodes return on invested capital.",
      },
      {
        timestamp: "00:57",
        startSec: 57,
        text: "Disciplined chief financial officers and infrastructure executives pace capital tranches directly against utility interconnection milestones and verified Power Usage Effectiveness targets. Investing early in direct-to-chip liquid cooling and high-efficiency switchgear cuts ongoing megawatt operating costs dramatically while enabling denser compute racks inside the same physical footprint.",
      },
      {
        timestamp: "01:21",
        startSec: 81,
        text: "Before approving each expansion phase, leadership stress-tests power-purchase agreements, equipment depreciation curves, and customer utilization commitments. Balancing contracted long-term compute demand with flexible modular construction protects free cash flow through rapid hardware generation cycles.",
      },
      {
        timestamp: "01:41",
        startSec: 101,
        text: "Connecting financial discipline with physical engineering reality is how executives build enduring AI enterprises. Engage with infrastructure investors, CFOs, and data center leaders right here on ConnectLn.",
      },
    ],
  },
  // ─── BATCH 3: PHARMACY, DIESEL, OSHA, SEMICONDUCTOR, AEROSPACE, HEAVY RAIL, GLAZING & ELEVATOR ───
  {
    youtubeId: "x4Y_2fpET0U",
    slug: "pharmacist-iv-compounding-gemini",
    mp4Url: "/videos/connectln-gemini/pharmacist-iv-compounding-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/pharmacist-iv-compounding-gemini-poster.jpg",
    title: "Clinical Pharmacist Masterclass: USP <797> IV Compounding & Antimicrobial Stewardship",
    speaker: "Dr. Naomi Osei, PharmD, BCPS",
    speakerHeadline: "Board-Certified Clinical Pharmacist · Sterile Compounding & Stewardship",
    speakerAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "pharmacist",
    durationLabel: "1:53",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "In USP <797> compounding, maintaining unbroken first-air flow inside the laminar hood prevents microbial contamination during syringe transfers. Pairing aseptic precision with targeted antimicrobial stewardship ensures patients receive safe, effective IV therapy. Visual clarity inspection, barcode verification, and pharmacist double-checks confirm exact concentration and sterility before the medication leaves the cleanroom. Rigorous USP 797 standards safeguard every sterile dose from the compounding hood to the patient. When medications are delivered directly into a patient's bloodstream, even microscopic contamination or a tiny concentration error can have life-threatening consequences. That is why clinical pharmacists follow strict U-S-P 797 sterile compounding standards inside ISO-classified cleanrooms engineered with positive pressure and HEPA-filtered airflow. Inside the laminar airflow workbench, the golden rule is protecting unbroken first air—sterile HEPA-filtered air flowing directly over critical needle hubs, vial septums, and syringe ports without hands or packaging ever blocking the stream. Pharmacists disinfect vial stoppers thoroughly with sterile seventy-percent isopropyl alcohol, allow proper contact time, and execute smooth syringe transfers with exact gravimetric or volumetric verification. Before releasing any compounded IV bag, inspect it against both black and white backlit backgrounds for particulate matter, confirm barcode accuracy, and verify clinical appropriateness through antimicrobial stewardship—matching the right drug, exact dose, and optimal duration to the patient's culture and kidney function. Aseptic rigor and clinical stewardship protect vulnerable hospital patients every single day. Connect with hospital pharmacists, pharmacy technicians, and clinical educators right here on ConnectLn.",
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
        text: "In USP <797> compounding, maintaining unbroken first-air flow inside the laminar hood prevents microbial contamination during syringe transfers. Pairing aseptic precision with targeted antimicrobial stewardship ensures patients receive safe, effective IV therapy. Visual clarity inspection, barcode verification, and pharmacist double-checks confirm exact concentration and sterility before the medication leaves the cleanroom. Rigorous USP 797 standards safeguard every sterile dose from the compounding hood to the patient.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "When medications are delivered directly into a patient's bloodstream, even microscopic contamination or a tiny concentration error can have life-threatening consequences. That is why clinical pharmacists follow strict U-S-P 797 sterile compounding standards inside ISO-classified cleanrooms engineered with positive pressure and HEPA-filtered airflow.",
      },
      {
        timestamp: "00:52",
        startSec: 52,
        text: "Inside the laminar airflow workbench, the golden rule is protecting unbroken first air—sterile HEPA-filtered air flowing directly over critical needle hubs, vial septums, and syringe ports without hands or packaging ever blocking the stream. Pharmacists disinfect vial stoppers thoroughly with sterile seventy-percent isopropyl alcohol, allow proper contact time, and execute smooth syringe transfers with exact gravimetric or volumetric verification.",
      },
      {
        timestamp: "01:20",
        startSec: 80,
        text: "Before releasing any compounded IV bag, inspect it against both black and white backlit backgrounds for particulate matter, confirm barcode accuracy, and verify clinical appropriateness through antimicrobial stewardship—matching the right drug, exact dose, and optimal duration to the patient's culture and kidney function.",
      },
      {
        timestamp: "01:39",
        startSec: 99,
        text: "Aseptic rigor and clinical stewardship protect vulnerable hospital patients every single day. Connect with hospital pharmacists, pharmacy technicians, and clinical educators right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "0A1s-UXMabI",
    slug: "diesel-j1939-diagnostics-gemini",
    mp4Url: "/videos/connectln-gemini/diesel-j1939-diagnostics-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/diesel-j1939-diagnostics-gemini-poster.jpg",
    title: "Heavy-Duty Commercial Diesel Diagnostics & J1939 CAN Bus",
    speaker: "Ray Kowalski, ASE Master Diesel",
    speakerHeadline: "Heavy-Duty Commercial Fleet Master Technician · J1939 & Emissions",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "diesel_mechanic",
    durationLabel: "2:03",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "The J1939 data link connects every critical computer across a heavy-duty truck, from the engine ECM to the ABS and transmission modules. Reading its fault descriptions and monitoring bus voltage lets you pinpoint communication breakdowns fast. Confirming sixty-ohm termination resistance across the backbone isolates wiring faults cleanly and restores uninterrupted communication across every vehicle module. Structured J1939 network diagnostics get commercial fleets back on the highway faster and with total confidence. Modern commercial trucks rely on the SAE J1939 controller area network to let the engine ECM, transmission controller, anti-lock brakes, and aftertreatment modules share live sensor data thousands of times per second. When a network fault strikes, swapping expensive sensors blindly wastes time and money—real diagnostics start by testing the data bus itself. Start by powering down the ignition and measuring resistance across CAN High and CAN Low at the nine-pin diagnostic connector. A healthy J1939 backbone uses two one-hundred-twenty-ohm terminating resistors wired in parallel, producing a crisp sixty-ohm reading on your multimeter. Seeing one hundred twenty ohms points straight to an open circuit or missing resistor, while zero ohms flags a shorted twisted-pair harness. With key on, confirm CAN High hovers near two-point-six volts and CAN Low near two-point-four volts, then read suspect parameter numbers and failure mode identifiers on your diagnostic laptop. Repairing corroded connectors with heat-shrink splices and clearing active codes restores dependable communication across every module on the rig. Structured electrical and network diagnostics keep commercial freight moving on schedule across the country. Connect with master diesel mechanics and fleet maintenance leaders right here on ConnectLn.",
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
        text: "The J1939 data link connects every critical computer across a heavy-duty truck, from the engine ECM to the ABS and transmission modules. Reading its fault descriptions and monitoring bus voltage lets you pinpoint communication breakdowns fast. Confirming sixty-ohm termination resistance across the backbone isolates wiring faults cleanly and restores uninterrupted communication across every vehicle module. Structured J1939 network diagnostics get commercial fleets back on the highway faster and with total confidence.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Modern commercial trucks rely on the SAE J1939 controller area network to let the engine ECM, transmission controller, anti-lock brakes, and aftertreatment modules share live sensor data thousands of times per second. When a network fault strikes, swapping expensive sensors blindly wastes time and money—real diagnostics start by testing the data bus itself.",
      },
      {
        timestamp: "00:56",
        startSec: 56,
        text: "Start by powering down the ignition and measuring resistance across CAN High and CAN Low at the nine-pin diagnostic connector. A healthy J1939 backbone uses two one-hundred-twenty-ohm terminating resistors wired in parallel, producing a crisp sixty-ohm reading on your multimeter. Seeing one hundred twenty ohms points straight to an open circuit or missing resistor, while zero ohms flags a shorted twisted-pair harness.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "With key on, confirm CAN High hovers near two-point-six volts and CAN Low near two-point-four volts, then read suspect parameter numbers and failure mode identifiers on your diagnostic laptop. Repairing corroded connectors with heat-shrink splices and clearing active codes restores dependable communication across every module on the rig.",
      },
      {
        timestamp: "01:48",
        startSec: 108,
        text: "Structured electrical and network diagnostics keep commercial freight moving on schedule across the country. Connect with master diesel mechanics and fleet maintenance leaders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "9mwE1Aih9uU",
    slug: "osha30-fall-protection-gemini",
    mp4Url: "/videos/connectln-gemini/osha30-fall-protection-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/osha30-fall-protection-gemini-poster.jpg",
    title: "OSHA 30 Jobsite Fall Protection & Subpart M Compliance",
    speaker: "Marcus Bell, CSP",
    speakerHeadline: "Certified Safety Professional · OSHA 30 & Fall Arrest Directorate",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "safety_officer",
    durationLabel: "2:02",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Under OSHA Subpart M, fall protection is mandatory at six feet or higher on construction sites. Always inspect your harness webbing, dorsal D-ring, and shock-absorbing lanyard before locking into a five-thousand-pound rated steel anchor. Confirming snug harness fit, secure overhead anchor attachment, and unobstructed clearance ensures dependable protection before work begins at height. Consistent pre-shift inspection and certified anchoring bring every tradesperson home safely each day. Falls remain the leading cause of serious injuries in commercial construction, yet virtually every fall incident is preventable with proper planning and equipment discipline. Under OSHA Subpart M, fall protection is mandatory whenever workers operate at six feet or higher above a lower level, whether through guardrails, safety nets, or personal fall arrest systems. Before clipping in each morning, inspect your full-body harness webbing from top to bottom for frayed stitching, chemical burns, or heat damage, and verify the dorsal D-ring and self-locking snap hooks operate smoothly. Adjust leg and chest straps snug so the dorsal D-ring sits squarely between your shoulder blades, and attach your shock-absorbing lanyard or self-retracting lifeline strictly to a certified five-thousand-pound rated anchor point. Never hook to electrical conduit, non-structural pipe, or unrated railings, and always calculate total fall distance—accounting for lanyard length, deceleration pack deployment, harness stretch, and worker height—so you never strike a lower deck. Having a clear rescue plan in place before work begins completes compliant protection. Taking two minutes for thorough harness and anchor checks ensures every tradesperson returns home safely to their family. Share OSHA safety briefings and connect with certified construction leaders right here on ConnectLn.",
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
        text: "Under OSHA Subpart M, fall protection is mandatory at six feet or higher on construction sites. Always inspect your harness webbing, dorsal D-ring, and shock-absorbing lanyard before locking into a five-thousand-pound rated steel anchor. Confirming snug harness fit, secure overhead anchor attachment, and unobstructed clearance ensures dependable protection before work begins at height. Consistent pre-shift inspection and certified anchoring bring every tradesperson home safely each day.",
      },
      {
        timestamp: "00:30",
        startSec: 30,
        text: "Falls remain the leading cause of serious injuries in commercial construction, yet virtually every fall incident is preventable with proper planning and equipment discipline. Under OSHA Subpart M, fall protection is mandatory whenever workers operate at six feet or higher above a lower level, whether through guardrails, safety nets, or personal fall arrest systems.",
      },
      {
        timestamp: "00:54",
        startSec: 54,
        text: "Before clipping in each morning, inspect your full-body harness webbing from top to bottom for frayed stitching, chemical burns, or heat damage, and verify the dorsal D-ring and self-locking snap hooks operate smoothly. Adjust leg and chest straps snug so the dorsal D-ring sits squarely between your shoulder blades, and attach your shock-absorbing lanyard or self-retracting lifeline strictly to a certified five-thousand-pound rated anchor point.",
      },
      {
        timestamp: "01:24",
        startSec: 84,
        text: "Never hook to electrical conduit, non-structural pipe, or unrated railings, and always calculate total fall distance—accounting for lanyard length, deceleration pack deployment, harness stretch, and worker height—so you never strike a lower deck. Having a clear rescue plan in place before work begins completes compliant protection.",
      },
      {
        timestamp: "01:46",
        startSec: 106,
        text: "Taking two minutes for thorough harness and anchor checks ensures every tradesperson returns home safely to their family. Share OSHA safety briefings and connect with certified construction leaders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "IYVqarjWO2g",
    slug: "semiconductor-cleanroom-gemini",
    mp4Url: "/videos/connectln-gemini/semiconductor-cleanroom-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/semiconductor-cleanroom-gemini-poster.jpg",
    title: "Inside Semiconductor Wafer Architecture: AI Accelerators & Cleanroom Fab",
    speaker: "Dr. Kenji Takahashi, PhD",
    speakerHeadline: "Principal Lithography & 3D Packaging Engineer · Semiconductor Fab",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "semiconductor_engineer",
    durationLabel: "1:38",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Every 300-millimeter silicon wafer holds hundreds of AI accelerator dies etched by extreme ultraviolet lithography. Inside the cleanroom fab, controlling wafer flatness and defect density directly governs how compute cores and memory scale together. Every modern AI accelerator and high-performance processor begins as an ultra-pure three-hundred-millimeter single-crystal silicon wafer inside an ISO Class One cleanroom thousands of times cleaner than a hospital operating theater. At leading-edge process nodes, a single speck of dust smaller than a wavelength of light can ruin billions of transistors on a die. To etch features just nanometers wide, extreme ultraviolet lithography systems fire high-energy lasers at microscopic tin droplets to generate thirteen-point-five-nanometer light, bouncing it through ultra-flat Bragg mirrors onto light-sensitive photoresist. Hundreds of successive deposition, etch, and chemical-mechanical planarization cycles then build intricate multi-layer copper interconnects linking compute cores with high-bandwidth memory. Between process steps, automated overhead transport vehicles ferry sealed wafer pods to optical and electron-beam metrology stations that verify overlay accuracy down to fractions of a nanometer. Tight defect control directly determines wafer yield, chip energy efficiency, and global compute supply. Semiconductor manufacturing unites quantum physics, robotics, and extreme manufacturing discipline. Connect with fab engineers, chip architects, and hardware innovators right here on ConnectLn.",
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
        text: "Every 300-millimeter silicon wafer holds hundreds of AI accelerator dies etched by extreme ultraviolet lithography. Inside the cleanroom fab, controlling wafer flatness and defect density directly governs how compute cores and memory scale together.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Every modern AI accelerator and high-performance processor begins as an ultra-pure three-hundred-millimeter single-crystal silicon wafer inside an ISO Class One cleanroom thousands of times cleaner than a hospital operating theater. At leading-edge process nodes, a single speck of dust smaller than a wavelength of light can ruin billions of transistors on a die.",
      },
      {
        timestamp: "00:36",
        startSec: 36,
        text: "To etch features just nanometers wide, extreme ultraviolet lithography systems fire high-energy lasers at microscopic tin droplets to generate thirteen-point-five-nanometer light, bouncing it through ultra-flat Bragg mirrors onto light-sensitive photoresist. Hundreds of successive deposition, etch, and chemical-mechanical planarization cycles then build intricate multi-layer copper interconnects linking compute cores with high-bandwidth memory.",
      },
      {
        timestamp: "01:04",
        startSec: 64,
        text: "Between process steps, automated overhead transport vehicles ferry sealed wafer pods to optical and electron-beam metrology stations that verify overlay accuracy down to fractions of a nanometer. Tight defect control directly determines wafer yield, chip energy efficiency, and global compute supply.",
      },
      {
        timestamp: "01:24",
        startSec: 84,
        text: "Semiconductor manufacturing unites quantum physics, robotics, and extreme manufacturing discipline. Connect with fab engineers, chip architects, and hardware innovators right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "lcv-M6qBsdA",
    slug: "aerospace-orbital-launch-gemini",
    mp4Url: "/videos/connectln-gemini/aerospace-orbital-launch-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/aerospace-orbital-launch-gemini-poster.jpg",
    title: "Heavy Orbital Launch Complexes, Cryogenic Fuel Infrastructure & Flight Telemetry",
    speaker: "Capt. Priya Patel, PE",
    speakerHeadline: "Aerospace Propulsion & Orbital Launch Ground Systems Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "aviation_logistics",
    professionId: "aerospace_engineer",
    durationLabel: "1:40",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Heavy orbital launch complexes integrate reinforced flame trenches with insulated cryogenic piping to safely transfer supercooled propellants under extreme pressure. As tanks reach flight readiness, real-time telemetry tracks pressure, valve timing, and structural loads down to ignition. Rockets capture the headlines, but launching payloads safely to orbit relies equally on the massive ground infrastructure surrounding the launch pad. Heavy orbital complexes integrate steel-and-concrete flame trenches, acoustic water-deluge systems, and vacuum-jacketed cryogenic pipelines engineered to handle extreme pressure and supercooled propellants. Hours before liftoff, launch engineers chill down transfer lines slowly to prevent thermal shock before pumping liquid oxygen and cryogenic fuel into towering vehicle tanks. As supercooled vapor vents cleanly from relief valves, automated ground computers monitor thousands of pressure, temperature, and valve-position sensors every millisecond to verify complete flight readiness. During terminal count, onboard flight computers take control, checking engine chamber pre-chill, hydraulic gimbal authority, and structural loads continuously. If any single parameter drifts outside strict safety limits, automated hold logic pauses the countdown safely—protecting both the vehicle and the ground complex. Every orbital launch is a triumph of systems engineering, test verification, and calm mission discipline. Connect with aerospace engineers, propulsion specialists, and avionics teams right here on ConnectLn.",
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
        text: "Heavy orbital launch complexes integrate reinforced flame trenches with insulated cryogenic piping to safely transfer supercooled propellants under extreme pressure. As tanks reach flight readiness, real-time telemetry tracks pressure, valve timing, and structural loads down to ignition.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Rockets capture the headlines, but launching payloads safely to orbit relies equally on the massive ground infrastructure surrounding the launch pad. Heavy orbital complexes integrate steel-and-concrete flame trenches, acoustic water-deluge systems, and vacuum-jacketed cryogenic pipelines engineered to handle extreme pressure and supercooled propellants.",
      },
      {
        timestamp: "00:39",
        startSec: 39,
        text: "Hours before liftoff, launch engineers chill down transfer lines slowly to prevent thermal shock before pumping liquid oxygen and cryogenic fuel into towering vehicle tanks. As supercooled vapor vents cleanly from relief valves, automated ground computers monitor thousands of pressure, temperature, and valve-position sensors every millisecond to verify complete flight readiness.",
      },
      {
        timestamp: "01:04",
        startSec: 64,
        text: "During terminal count, onboard flight computers take control, checking engine chamber pre-chill, hydraulic gimbal authority, and structural loads continuously. If any single parameter drifts outside strict safety limits, automated hold logic pauses the countdown safely—protecting both the vehicle and the ground complex.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "Every orbital launch is a triumph of systems engineering, test verification, and calm mission discipline. Connect with aerospace engineers, propulsion specialists, and avionics teams right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "nUwrjuozT5E",
    slug: "heavyrail-viaduct-gemini",
    mp4Url: "/videos/connectln-gemini/heavyrail-viaduct-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/heavyrail-viaduct-gemini-poster.jpg",
    title: "Inside the $13B Heavy Rail Corridor: Geotechnical Engineering & Viaduct Construction",
    speaker: "Fred Mills, PE",
    speakerHeadline: "Principal Rail Infrastructure & Geotechnical Bridge Engineer",
    speakerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "civil_engineer",
    durationLabel: "1:35",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before a single viaduct pier rises across this valley, geotechnical engineers drill deep into bedrock to stabilize heavy rail foundations. Overhead gantry cranes then lock precast concrete segments into precise alignment for high-speed trackbed stability. High-speed rail trains place immense dynamic loads on every bridge pier and trackbed across miles of varied terrain. Before a single viaduct span rises above a valley, geotechnical engineers perform deep core drilling and rock-anchor testing to guarantee zero differential settlement across decades of heavy rail service. Rather than casting concrete slowly over active highways or valleys, modern rail corridors fabricate match-cast concrete box-girder segments in controlled yards for consistent strength. Massive overhead launching gantries then hoist each segment into place, apply high-strength epoxy at the joints, and stress steel post-tensioning cables through internal ducts to fuse individual pieces into one rigid continuous bridge. Once the concrete superstructure cures, surveyors use laser total stations to set plinth elevations within millimeter tolerances so ballastless slab tracks deliver smooth, quiet rides at high speed. Rigorous drainage and expansion-joint detailing protect the concrete against freeze-thaw cycles for a century. Geotechnical science and precision heavy-civil construction connect entire regions safely and sustainably. Network with bridge engineers, geotechnical leads, and rail constructors right here on ConnectLn.",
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
        text: "Before a single viaduct pier rises across this valley, geotechnical engineers drill deep into bedrock to stabilize heavy rail foundations. Overhead gantry cranes then lock precast concrete segments into precise alignment for high-speed trackbed stability.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "High-speed rail trains place immense dynamic loads on every bridge pier and trackbed across miles of varied terrain. Before a single viaduct span rises above a valley, geotechnical engineers perform deep core drilling and rock-anchor testing to guarantee zero differential settlement across decades of heavy rail service.",
      },
      {
        timestamp: "00:35",
        startSec: 35,
        text: "Rather than casting concrete slowly over active highways or valleys, modern rail corridors fabricate match-cast concrete box-girder segments in controlled yards for consistent strength. Massive overhead launching gantries then hoist each segment into place, apply high-strength epoxy at the joints, and stress steel post-tensioning cables through internal ducts to fuse individual pieces into one rigid continuous bridge.",
      },
      {
        timestamp: "01:01",
        startSec: 61,
        text: "Once the concrete superstructure cures, surveyors use laser total stations to set plinth elevations within millimeter tolerances so ballastless slab tracks deliver smooth, quiet rides at high speed. Rigorous drainage and expansion-joint detailing protect the concrete against freeze-thaw cycles for a century.",
      },
      {
        timestamp: "01:21",
        startSec: 81,
        text: "Geotechnical science and precision heavy-civil construction connect entire regions safely and sustainably. Network with bridge engineers, geotechnical leads, and rail constructors right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "THdNxgJo45A",
    slug: "glazier-curtainwall-gemini",
    mp4Url: "/videos/connectln-gemini/glazier-curtainwall-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/glazier-curtainwall-gemini-poster.jpg",
    title: "High-Rise Architectural Glazier & Curtain Wall Installation: Vacuum Lifter Rigging",
    speaker: "Devon Vance",
    speakerHeadline: "Master Architectural Glazier · High-Rise Curtain Wall & Rigging Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "glazier",
    durationLabel: "1:30",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before hoisting a curtain wall panel, inspect every vacuum suction pad seal and confirm balanced rigging tension. Once suspended, guide the glass smoothly into the aluminum mullion pocket for a weather-tight structural lock. Architectural curtain walls give modern towers natural daylight while standing as the building's primary shield against hurricane-force winds and driving rain. Installing massive multi-hundred-pound insulated glass units stories above the street requires immaculate rigging discipline and millimeter facade tolerances. Before lifting a single lite of glass, glaziers wipe every rubber suction pad clean, inspect vacuum gauge pressure, verify dual-circuit safety reserves, and confirm balanced spreader-bar rigging. As the crane swings the glass smoothly toward the facade, the crew guides the panel onto engineered setting blocks inside the aluminum mullion pocket so glass weight never contacts bare metal. Next, technicians seat continuous EPDM weather gaskets, torque aluminum pressure plates evenly along the perimeter, and check glass plumbness with a precision level. Field water-spray tests verify a completely airtight, leak-free building envelope before moving up to the next floor. Skilled architectural glazing combines heavy-rigging safety with glass-smooth visual perfection. Connect with union glaziers, facade engineers, and commercial builders right here on ConnectLn.",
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
        text: "Before hoisting a curtain wall panel, inspect every vacuum suction pad seal and confirm balanced rigging tension. Once suspended, guide the glass smoothly into the aluminum mullion pocket for a weather-tight structural lock.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Architectural curtain walls give modern towers natural daylight while standing as the building's primary shield against hurricane-force winds and driving rain. Installing massive multi-hundred-pound insulated glass units stories above the street requires immaculate rigging discipline and millimeter facade tolerances.",
      },
      {
        timestamp: "00:33",
        startSec: 33,
        text: "Before lifting a single lite of glass, glaziers wipe every rubber suction pad clean, inspect vacuum gauge pressure, verify dual-circuit safety reserves, and confirm balanced spreader-bar rigging. As the crane swings the glass smoothly toward the facade, the crew guides the panel onto engineered setting blocks inside the aluminum mullion pocket so glass weight never contacts bare metal.",
      },
      {
        timestamp: "00:57",
        startSec: 57,
        text: "Next, technicians seat continuous EPDM weather gaskets, torque aluminum pressure plates evenly along the perimeter, and check glass plumbness with a precision level. Field water-spray tests verify a completely airtight, leak-free building envelope before moving up to the next floor.",
      },
      {
        timestamp: "01:16",
        startSec: 76,
        text: "Skilled architectural glazing combines heavy-rigging safety with glass-smooth visual perfection. Connect with union glaziers, facade engineers, and commercial builders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "Mw_EdvKBEc0",
    slug: "elevator-hoist-commissioning-gemini",
    mp4Url: "/videos/connectln-gemini/elevator-hoist-commissioning-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/elevator-hoist-commissioning-gemini-poster.jpg",
    title: "High-Rise Elevator & Escalator Constructor (NEIEP / QEI): Traction Hoist Commissioning",
    speaker: "Dante Rossi, QEI",
    speakerHeadline: "Qualified Elevator Inspector (QEI) · IUEC Local 1 Traction Systems",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "elevator_constructor",
    durationLabel: "1:36",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "During high-rise traction hoist commissioning, verify rope tension and sheave alignment before energizing the drive. Calibrating the regenerative braking torque ensures smooth, code-compliant car stops under full load. High-rise elevators transport millions of passengers safely every day, and smooth, silent rides depend on exacting mechanical and electrical commissioning inside the overhead machine room. Under strict ASME A17.1 elevator safety codes, every hoist rope, governor switch, and regenerative brake must be verified under full test weights before public service. Constructors begin by checking traction sheave alignment with a laser and balancing tension equally across every steel hoist rope so no single cable carries excessive load or wears the sheave grooves unevenly. Next, they calibrate digital encoder feedback and fine-tune variable-frequency drive torque curves so the car accelerates smoothly and stops completely flush with every floor sill. During QEI commissioning inspections, engineers verify overspeed governor trips, test full-load emergency stopping distances, and confirm regenerative braking feeds excess energy cleanly back into the building power grid. Detailed load-test records certify safe vertical transit for years to come. Elevator constructors blend heavy mechanical rigging with precision power electronics and unwavering code compliance. Network with NEIEP constructors, QEI inspectors, and building engineers right here on ConnectLn.",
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
        text: "During high-rise traction hoist commissioning, verify rope tension and sheave alignment before energizing the drive. Calibrating the regenerative braking torque ensures smooth, code-compliant car stops under full load.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "High-rise elevators transport millions of passengers safely every day, and smooth, silent rides depend on exacting mechanical and electrical commissioning inside the overhead machine room. Under strict ASME A17.1 elevator safety codes, every hoist rope, governor switch, and regenerative brake must be verified under full test weights before public service.",
      },
      {
        timestamp: "00:39",
        startSec: 39,
        text: "Constructors begin by checking traction sheave alignment with a laser and balancing tension equally across every steel hoist rope so no single cable carries excessive load or wears the sheave grooves unevenly. Next, they calibrate digital encoder feedback and fine-tune variable-frequency drive torque curves so the car accelerates smoothly and stops completely flush with every floor sill.",
      },
      {
        timestamp: "01:01",
        startSec: 61,
        text: "During QEI commissioning inspections, engineers verify overspeed governor trips, test full-load emergency stopping distances, and confirm regenerative braking feeds excess energy cleanly back into the building power grid. Detailed load-test records certify safe vertical transit for years to come.",
      },
      {
        timestamp: "01:20",
        startSec: 80,
        text: "Elevator constructors blend heavy mechanical rigging with precision power electronics and unwavering code compliance. Network with NEIEP constructors, QEI inspectors, and building engineers right here on ConnectLn.",
      },
    ],
  },
  // ─── BATCH 4: CLINICAL SUPPORT, HOSPITAL OPS, SCADA, DISTRIBUTED SYSTEMS, SHEET METAL, CONCRETE, AI AGENTS & NEC ───
  {
    youtubeId: "y_AyWpdXW5o",
    slug: "medical-assistant-ecg-gemini",
    mp4Url: "/videos/connectln-gemini/medical-assistant-ecg-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/medical-assistant-ecg-gemini-poster.jpg",
    title: "Medical Assistants & Nursing Aides (CCMA / CNA): 12-Lead ECG & Vitals Triage",
    speaker: "Elena Ruiz, CCMA, CPT",
    speakerHeadline: "Lead Certified Clinical Medical Assistant · 12-Lead ECG & Triage",
    speakerAvatar: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "medical_assistant_aide",
    durationLabel: "1:46",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Begin triage by capturing baseline vitals before positioning precordial leads V1 through V6 across the fourth and fifth intercostal spaces. Confirm minimal baseline artifact and a crisp sinus rhythm on the ECG cart before alerting the clinician. A twelve-lead electrocardiogram is one of the fastest, most decisive diagnostic tools in outpatient and emergency medicine, capturing the heart's electrical rhythm across twelve distinct angles in seconds. Even slight electrode misplacement can mimic or hide serious cardiac changes, making the medical assistant's precision vital to accurate diagnosis. Start by recording calm baseline vitals—blood pressure, pulse, oxygen saturation, and temperature—and explain the painless test clearly so the patient relaxes their shoulders and breathes normally. Clean skin oils lightly for strong electrode adhesion, then palpate the fourth intercostal space at the right and left sternal borders for leads V1 and V2, placing V4 at the fifth intercostal mid-clavicular line before completing V3, V5, and V6 along the exact anatomical contour. Inspect the printed or digital strip before removing leads. Confirm crisp waveform complexes with minimal muscle tremor or sixty-hertz baseline wander, verify patient identifiers and timestamps, and alert the physician immediately if any acute ST-segment change or arrhythmia appears. Attentive bedside triage and accurate diagnostic capture empower care teams to act quickly when every minute matters. Connect with certified medical assistants, nurses, and clinics right here on ConnectLn.",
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
        text: "Begin triage by capturing baseline vitals before positioning precordial leads V1 through V6 across the fourth and fifth intercostal spaces. Confirm minimal baseline artifact and a crisp sinus rhythm on the ECG cart before alerting the clinician.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "A twelve-lead electrocardiogram is one of the fastest, most decisive diagnostic tools in outpatient and emergency medicine, capturing the heart's electrical rhythm across twelve distinct angles in seconds. Even slight electrode misplacement can mimic or hide serious cardiac changes, making the medical assistant's precision vital to accurate diagnosis.",
      },
      {
        timestamp: "00:38",
        startSec: 38,
        text: "Start by recording calm baseline vitals—blood pressure, pulse, oxygen saturation, and temperature—and explain the painless test clearly so the patient relaxes their shoulders and breathes normally. Clean skin oils lightly for strong electrode adhesion, then palpate the fourth intercostal space at the right and left sternal borders for leads V1 and V2, placing V4 at the fifth intercostal mid-clavicular line before completing V3, V5, and V6 along the exact anatomical contour.",
      },
      {
        timestamp: "01:12",
        startSec: 72,
        text: "Inspect the printed or digital strip before removing leads. Confirm crisp waveform complexes with minimal muscle tremor or sixty-hertz baseline wander, verify patient identifiers and timestamps, and alert the physician immediately if any acute ST-segment change or arrhythmia appears.",
      },
      {
        timestamp: "01:31",
        startSec: 91,
        text: "Attentive bedside triage and accurate diagnostic capture empower care teams to act quickly when every minute matters. Connect with certified medical assistants, nurses, and clinics right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "eUr-Mj2qCgI",
    slug: "hospital-admin-command-gemini",
    mp4Url: "/videos/connectln-gemini/hospital-admin-command-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/hospital-admin-command-gemini-poster.jpg",
    title: "Medical & Hospital Administration (MHA / FACHE): Command Center Ops & Patient Flow",
    speaker: "Dr. Samuel Mensah, MHA, FACHE",
    speakerHeadline: "Hospital Chief Operating Officer · Clinical Capacity & Command Center Ops",
    speakerAvatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "medical_administrator",
    durationLabel: "1:38",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Synchronizing emergency bed-flow tiles with live nurse staffing ratios eliminates bottlenecks before surge capacity hits. Coordinating real-time discharge logistics across every unit keeps patient care moving safely. Hospital crowding rarely stems from a single department—it happens when emergency arrivals, surgical schedules, inpatient discharges, and room cleanings fall out of sync. Modern hospital command centers bring nursing supervisors, bed-placement coordinators, transport teams, and clinical leaders around one live operational picture. On unified command dashboards, administrators track real-time inpatient census alongside live nurse-to-patient staffing ratios and emergency department boarding alerts. The moment a physician enters a discharge order, automated workflows notify pharmacy, case management, and environmental services simultaneously so beds turn over safely in minutes instead of hours. Rather than reacting after hallways fill up, leaders monitor predictive four-hour and twelve-hour arrival forecasts, balancing transfers across partner hospitals and opening flexible observation units early. Smooth patient flow shortens wait times, reduces clinician burnout, and measurably improves clinical safety. Data-driven hospital leadership turns complex logistics into calm, compassionate care delivery across every unit. Connect with healthcare administrators, nursing directors, and clinical operations leaders right here on ConnectLn.",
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
        text: "Synchronizing emergency bed-flow tiles with live nurse staffing ratios eliminates bottlenecks before surge capacity hits. Coordinating real-time discharge logistics across every unit keeps patient care moving safely.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Hospital crowding rarely stems from a single department—it happens when emergency arrivals, surgical schedules, inpatient discharges, and room cleanings fall out of sync. Modern hospital command centers bring nursing supervisors, bed-placement coordinators, transport teams, and clinical leaders around one live operational picture.",
      },
      {
        timestamp: "00:37",
        startSec: 37,
        text: "On unified command dashboards, administrators track real-time inpatient census alongside live nurse-to-patient staffing ratios and emergency department boarding alerts. The moment a physician enters a discharge order, automated workflows notify pharmacy, case management, and environmental services simultaneously so beds turn over safely in minutes instead of hours.",
      },
      {
        timestamp: "01:01",
        startSec: 61,
        text: "Rather than reacting after hallways fill up, leaders monitor predictive four-hour and twelve-hour arrival forecasts, balancing transfers across partner hospitals and opening flexible observation units early. Smooth patient flow shortens wait times, reduces clinician burnout, and measurably improves clinical safety.",
      },
      {
        timestamp: "01:22",
        startSec: 82,
        text: "Data-driven hospital leadership turns complex logistics into calm, compassionate care delivery across every unit. Connect with healthcare administrators, nursing directors, and clinical operations leaders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "zs7jjD7vAaQ",
    slug: "scada-ics-security-gemini",
    mp4Url: "/videos/connectln-gemini/scada-ics-security-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/scada-ics-security-gemini-poster.jpg",
    title: "Critical Infrastructure SCADA/ICS Air-Gap Security",
    speaker: "Hannah Boateng, CISSP",
    speakerHeadline: "Principal OT/ICS Cybersecurity Architect · Power Grid & SCADA Defense",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "ics_security_engineer",
    durationLabel: "1:41",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "True SCADA security isolates field PLC controllers from corporate IT networks using unidirectional optical data diodes. By enforcing strict zone segmentation, engineers stop lateral threats before they reach critical power systems. Industrial control systems—known as SCADA and ICS—operate electric substations, water treatment plants, and manufacturing lines where a cyber disruption affects physical safety. Because corporate IT networks face constant phishing and ransomware threats, engineers must never let standard business traffic route directly to field programmable logic controllers. True high-assurance OT defense uses Purdue Model zone segmentation backed by hardware unidirectional optical data diodes. Inside a data diode, an LED transmitter sends live operational telemetry over fiber to a receiver on the corporate side, while the physical absence of a return fiber makes it physically impossible for malicious commands or malware to travel backward into critical field controllers. Pair hardware isolation with passive network sensors that alert immediately on unauthorized engineering workstation connections, unexpected PLC logic changes, or rogue USB devices. Strict change-control procedures and offline golden backups ensure rapid recovery under any scenario. Hardware-enforced segmentation keeps essential power, water, and industrial infrastructure resilient twenty-four hours a day. Connect with OT cybersecurity engineers and grid defenders right here on ConnectLn.",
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
        text: "True SCADA security isolates field PLC controllers from corporate IT networks using unidirectional optical data diodes. By enforcing strict zone segmentation, engineers stop lateral threats before they reach critical power systems.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Industrial control systems—known as SCADA and ICS—operate electric substations, water treatment plants, and manufacturing lines where a cyber disruption affects physical safety. Because corporate IT networks face constant phishing and ransomware threats, engineers must never let standard business traffic route directly to field programmable logic controllers.",
      },
      {
        timestamp: "00:39",
        startSec: 39,
        text: "True high-assurance OT defense uses Purdue Model zone segmentation backed by hardware unidirectional optical data diodes. Inside a data diode, an LED transmitter sends live operational telemetry over fiber to a receiver on the corporate side, while the physical absence of a return fiber makes it physically impossible for malicious commands or malware to travel backward into critical field controllers.",
      },
      {
        timestamp: "01:05",
        startSec: 65,
        text: "Pair hardware isolation with passive network sensors that alert immediately on unauthorized engineering workstation connections, unexpected PLC logic changes, or rogue USB devices. Strict change-control procedures and offline golden backups ensure rapid recovery under any scenario.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "Hardware-enforced segmentation keeps essential power, water, and industrial infrastructure resilient twenty-four hours a day. Connect with OT cybersecurity engineers and grid defenders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "ZyqAbQkpeUo",
    slug: "distributed-systems-raft-gemini",
    mp4Url: "/videos/connectln-gemini/distributed-systems-raft-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/distributed-systems-raft-gemini-poster.jpg",
    title: "Distributed Consensus, Raft & Event-Driven Microservices",
    speaker: "Dr. Aris Thorne",
    speakerHeadline: "Principal Distributed Systems Architect · High-Availability Cloud",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "software_architect",
    durationLabel: "1:40",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "In a Raft cluster, nodes elect a single leader to sequence writes and replicate log entries across every replica. Even when a node fails, quorum consensus keeps event-driven microservices synchronized without losing data. Modern cloud platforms run across multiple servers and availability zones, where network delays and sudden machine crashes happen every day. Without a formal consensus protocol, two servers could accept conflicting updates and corrupt critical financial or operational records. Raft solves this cleanly by giving distributed clusters an understandable, mathematically proven agreement engine. In a Raft cluster, nodes elect a single authoritative leader using randomized election timeouts so split votes resolve quickly. Every client write goes to the leader, which appends the entry to its durable log and replicates it to follower nodes. Only once a strict majority—a quorum—confirms persistence does the leader commit the write and acknowledge success to the caller. If the leader goes offline, surviving nodes detect missed heartbeats within milliseconds, elect a new leader possessing the most up-to-date log, and continue serving traffic with zero data loss. When the recovered server returns, the new leader streams any missed committed entries automatically until every replica converges to identical state. Understanding Raft consensus equips engineers to build rock-solid, event-driven cloud systems that users rely on around the clock. Share system designs with staff software engineers right here on ConnectLn.",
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
        text: "In a Raft cluster, nodes elect a single leader to sequence writes and replicate log entries across every replica. Even when a node fails, quorum consensus keeps event-driven microservices synchronized without losing data.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Modern cloud platforms run across multiple servers and availability zones, where network delays and sudden machine crashes happen every day. Without a formal consensus protocol, two servers could accept conflicting updates and corrupt critical financial or operational records. Raft solves this cleanly by giving distributed clusters an understandable, mathematically proven agreement engine.",
      },
      {
        timestamp: "00:40",
        startSec: 40,
        text: "In a Raft cluster, nodes elect a single authoritative leader using randomized election timeouts so split votes resolve quickly. Every client write goes to the leader, which appends the entry to its durable log and replicates it to follower nodes. Only once a strict majority—a quorum—confirms persistence does the leader commit the write and acknowledge success to the caller.",
      },
      {
        timestamp: "01:04",
        startSec: 64,
        text: "If the leader goes offline, surviving nodes detect missed heartbeats within milliseconds, elect a new leader possessing the most up-to-date log, and continue serving traffic with zero data loss. When the recovered server returns, the new leader streams any missed committed entries automatically until every replica converges to identical state.",
      },
      {
        timestamp: "01:26",
        startSec: 86,
        text: "Understanding Raft consensus equips engineers to build rock-solid, event-driven cloud systems that users rely on around the clock. Share system designs with staff software engineers right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "CJehmOQ5GL4",
    slug: "sheetmetal-cnc-duct-gemini",
    mp4Url: "/videos/connectln-gemini/sheetmetal-cnc-duct-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/sheetmetal-cnc-duct-gemini-poster.jpg",
    title: "Commercial HVAC Sheet Metal Fabrication: CNC Plasma Duct Layout & Lock Seams",
    speaker: "Liam O'Connor, Local 28",
    speakerHeadline: "Master Sheet Metal Fabricator · CNC Plasma & Commercial Ductwork",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "sheet_metal_worker",
    durationLabel: "1:48",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision HVAC ductwork starts on the CNC plasma table, cutting exact galvanized layouts in seconds. Next, we form crisp Pittsburgh lock seams on the press brake for airtight commercial installation. Commercial heating and cooling systems lose tremendous energy and create noisy airflow when ductwork is fabricated with sloppy tolerances or leaky seams. Modern sheet metal shops combine CAD layout and CNC plasma cutting with skilled press-brake forming to build airtight galvanized duct runs that fit smoothly on the jobsite. The process starts at the CAD nesting station, automatically optimizing transitions, offsets, and elbows across galvanized steel coils to minimize scrap while cutting exact notches and bend lines in seconds on the CNC plasma table. Next, fabricators run straight edges through a Pittsburgh lockformer and fold crisp ninety-degree bends on the press brake so interlocking pockets hammer shut into a rigid, leak-resistant mechanical seam. Before shipping to the jobsite, confirm square diagonal measurements across every duct flange, apply UL-181 mastic sealant cleanly along transverse joints, and verify gauge thickness meets SMACNA static-pressure standards. Tight, square ductwork installs faster overhead and passes duct-leakage testing effortlessly. Digital CNC layout paired with hands-on sheet metal craftsmanship powers efficient commercial buildings nationwide. Share shop projects and connect with HVAC fabricators right here on ConnectLn.",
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
        text: "Precision HVAC ductwork starts on the CNC plasma table, cutting exact galvanized layouts in seconds. Next, we form crisp Pittsburgh lock seams on the press brake for airtight commercial installation.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Commercial heating and cooling systems lose tremendous energy and create noisy airflow when ductwork is fabricated with sloppy tolerances or leaky seams. Modern sheet metal shops combine CAD layout and CNC plasma cutting with skilled press-brake forming to build airtight galvanized duct runs that fit smoothly on the jobsite.",
      },
      {
        timestamp: "00:39",
        startSec: 39,
        text: "The process starts at the CAD nesting station, automatically optimizing transitions, offsets, and elbows across galvanized steel coils to minimize scrap while cutting exact notches and bend lines in seconds on the CNC plasma table. Next, fabricators run straight edges through a Pittsburgh lockformer and fold crisp ninety-degree bends on the press brake so interlocking pockets hammer shut into a rigid, leak-resistant mechanical seam.",
      },
      {
        timestamp: "01:08",
        startSec: 68,
        text: "Before shipping to the jobsite, confirm square diagonal measurements across every duct flange, apply UL-181 mastic sealant cleanly along transverse joints, and verify gauge thickness meets SMACNA static-pressure standards. Tight, square ductwork installs faster overhead and passes duct-leakage testing effortlessly.",
      },
      {
        timestamp: "01:33",
        startSec: 93,
        text: "Digital CNC layout paired with hands-on sheet metal craftsmanship powers efficient commercial buildings nationwide. Share shop projects and connect with HVAC fabricators right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "y2uEMYQQviE",
    slug: "concrete-bridge-deck-gemini",
    mp4Url: "/videos/connectln-gemini/concrete-bridge-deck-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/concrete-bridge-deck-gemini-poster.jpg",
    title: "Heavy Civil Concrete Finisher & Highway Bridge Decking: Laser Screed Leveling",
    speaker: "Joe Castellano, OPCMIA",
    speakerHeadline: "Master Cement Mason · Highway Bridge Decks & Laser Screed Finishing",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "concrete_finisher",
    durationLabel: "1:36",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "On heavy civil bridge decks, a laser-guided vibrating truss screed locks onto elevation receivers to strike off concrete to exact grade. Follow immediately with a magnesium bull float to seal surface voids for a durable finish. A highway bridge deck endures millions of heavy truck axles, de-icing salts, and extreme seasonal temperature swings. Achieving exact deck thickness, uniform reinforcing steel cover, and smooth ride quality requires coordinated concrete delivery and laser-guided finishing before initial set begins. As concrete pumps place low-permeability mix across the epoxy-coated rebar mat, a vibrating truss screed guided by rotating laser transmitters locks onto elevation receivers to strike off the slab to exact design grade. Immediately behind the screed, finishers pass a wide magnesium bull float across the plastic surface to embed aggregate gently and close tiny surface voids without sealing in bleed water. Timing is everything in concrete finishing. Once bleed water evaporates, crews apply a uniform transverse broom or tining texture for wet-weather tire traction, verify smooth transitions across expansion joints, and deploy wet burlap curing blankets promptly to prevent plastic shrinkage cracking and maximize fifty-year concrete strength. Skilled concrete finishing and survey precision build the bridges and highways that keep commerce moving safely. Connect with heavy-civil crews, concrete finishers, and bridge engineers right here on ConnectLn.",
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
        text: "On heavy civil bridge decks, a laser-guided vibrating truss screed locks onto elevation receivers to strike off concrete to exact grade. Follow immediately with a magnesium bull float to seal surface voids for a durable finish.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "A highway bridge deck endures millions of heavy truck axles, de-icing salts, and extreme seasonal temperature swings. Achieving exact deck thickness, uniform reinforcing steel cover, and smooth ride quality requires coordinated concrete delivery and laser-guided finishing before initial set begins.",
      },
      {
        timestamp: "00:36",
        startSec: 36,
        text: "As concrete pumps place low-permeability mix across the epoxy-coated rebar mat, a vibrating truss screed guided by rotating laser transmitters locks onto elevation receivers to strike off the slab to exact design grade. Immediately behind the screed, finishers pass a wide magnesium bull float across the plastic surface to embed aggregate gently and close tiny surface voids without sealing in bleed water.",
      },
      {
        timestamp: "01:01",
        startSec: 61,
        text: "Timing is everything in concrete finishing. Once bleed water evaporates, crews apply a uniform transverse broom or tining texture for wet-weather tire traction, verify smooth transitions across expansion joints, and deploy wet burlap curing blankets promptly to prevent plastic shrinkage cracking and maximize fifty-year concrete strength.",
      },
      {
        timestamp: "01:22",
        startSec: 82,
        text: "Skilled concrete finishing and survey precision build the bridges and highways that keep commerce moving safely. Connect with heavy-civil crews, concrete finishers, and bridge engineers right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "4LINhsEZEDI",
    slug: "enterprise-ai-agents-gemini",
    mp4Url: "/videos/connectln-gemini/enterprise-ai-agents-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/enterprise-ai-agents-gemini-poster.jpg",
    title: "Enterprise AI Agent Loops: From Human-in-the-Loop to Autonomous Execution",
    speaker: "Dr. Mei-Ling Zhou",
    speakerHeadline: "VP of AI Systems Architecture · Agentic Guardrails & Observability",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "ai_engineer",
    durationLabel: "1:33",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Enterprise agentic workflows start with human-in-the-loop checkpoints, where operators approve prompts and verify outputs at every turn. By embedding deterministic guardrails and automated reviewer agents, teams safely scale to autonomous event-driven loops that escalate only edge cases. Early enterprise AI tools waited passively for human prompts and produced static text. Modern agentic workflows go much further—reading live tickets, querying internal databases, validating compliance policies, and executing multi-step actions safely—when architected with disciplined engineering guardrails. Production teams never jump straight to unchecked autonomy. They begin with human-in-the-loop checkpoints where operators inspect proposed actions and verify accuracy on real workloads. As trust builds, teams wrap every tool call in deterministic schema validation, strict role-based permissions, and automated reviewer agents that cross-check outputs before any production change executes. Every autonomous step must emit structured, tamper-evident audit traces showing exactly which data informed each decision. Routine, low-risk tasks run smoothly end-to-end while ambiguous or high-impact edge cases escalate cleanly to human specialists—combining machine speed with accountable human judgment. Well-governed AI agents amplify engineering, operations, and clinical teams without sacrificing safety or transparency. Connect with AI architects and enterprise builders right here on ConnectLn.",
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
        text: "Enterprise agentic workflows start with human-in-the-loop checkpoints, where operators approve prompts and verify outputs at every turn. By embedding deterministic guardrails and automated reviewer agents, teams safely scale to autonomous event-driven loops that escalate only edge cases.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Early enterprise AI tools waited passively for human prompts and produced static text. Modern agentic workflows go much further—reading live tickets, querying internal databases, validating compliance policies, and executing multi-step actions safely—when architected with disciplined engineering guardrails.",
      },
      {
        timestamp: "00:35",
        startSec: 35,
        text: "Production teams never jump straight to unchecked autonomy. They begin with human-in-the-loop checkpoints where operators inspect proposed actions and verify accuracy on real workloads. As trust builds, teams wrap every tool call in deterministic schema validation, strict role-based permissions, and automated reviewer agents that cross-check outputs before any production change executes.",
      },
      {
        timestamp: "00:59",
        startSec: 59,
        text: "Every autonomous step must emit structured, tamper-evident audit traces showing exactly which data informed each decision. Routine, low-risk tasks run smoothly end-to-end while ambiguous or high-impact edge cases escalate cleanly to human specialists—combining machine speed with accountable human judgment.",
      },
      {
        timestamp: "01:19",
        startSec: 79,
        text: "Well-governed AI agents amplify engineering, operations, and clinical teams without sacrificing safety or transparency. Connect with AI architects and enterprise builders right here on ConnectLn.",
      },
    ],
  },
  {
    youtubeId: "6bS_TDq7lA8",
    slug: "nec-conduit-nema-gemini",
    mp4Url: "/videos/connectln-gemini/nec-conduit-nema-gemini.mp4?v=3h",
    posterUrl: "/videos/connectln-gemini/nec-conduit-nema-gemini-poster.jpg",
    title: "NEC Conduit & Enclosure Standards: Field Inspection Guide to IP and NEMA Ratings",
    speaker: "Dustin Stelzer, Master Electrician",
    speakerHeadline: "NEC Code Inspector & Commercial Conduit Enclosure Authority",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "electrician",
    durationLabel: "1:33",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "An enclosure's NEMA 4X or IP67 rating only holds up as strong as the weakest fitting in the chain. Always verify continuous neoprene sealing gaskets and proper compression glands on rigid conduit runs to keep moisture and dust completely out. Outdoor electrical enclosures in coastal plants, food processing facilities, and rooftop installations face rain, corrosive salt spray, and high-pressure washdowns every day. Selecting a stainless NEMA 4X or IP67 cabinet is only half the job—its real-world protection is only as strong as the weakest conduit entry or fitting in the entire assembly. Always route rigid metal conduit entries through the bottom or lower sides of outdoor cabinets whenever possible so gravity pulls condensation away from energized busbars. Use listed sealing locknuts, Myers-style hubs, or properly sized compression glands with intact neoprene O-rings, and torque every fitting snugly without pinching or rolling the sealing gasket. Before energizing, inspect the cabinet door perimeter to confirm the continuous gasket compresses evenly around every latch, plug any unused knockout with a matching NEMA-rated seal, and install a listed breather-drain fitting at the lowest point when temperature swings risk internal condensation. Attention to every conduit seal, hub, and gasket prevents moisture faults and keeps industrial electrical gear dependable in any climate. Connect with licensed electricians and code inspectors right here on ConnectLn.",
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
        text: "An enclosure's NEMA 4X or IP67 rating only holds up as strong as the weakest fitting in the chain. Always verify continuous neoprene sealing gaskets and proper compression glands on rigid conduit runs to keep moisture and dust completely out.",
      },
      {
        timestamp: "00:15",
        startSec: 15,
        text: "Outdoor electrical enclosures in coastal plants, food processing facilities, and rooftop installations face rain, corrosive salt spray, and high-pressure washdowns every day. Selecting a stainless NEMA 4X or IP67 cabinet is only half the job—its real-world protection is only as strong as the weakest conduit entry or fitting in the entire assembly.",
      },
      {
        timestamp: "00:38",
        startSec: 38,
        text: "Always route rigid metal conduit entries through the bottom or lower sides of outdoor cabinets whenever possible so gravity pulls condensation away from energized busbars. Use listed sealing locknuts, Myers-style hubs, or properly sized compression glands with intact neoprene O-rings, and torque every fitting snugly without pinching or rolling the sealing gasket.",
      },
      {
        timestamp: "01:01",
        startSec: 61,
        text: "Before energizing, inspect the cabinet door perimeter to confirm the continuous gasket compresses evenly around every latch, plug any unused knockout with a matching NEMA-rated seal, and install a listed breather-drain fitting at the lowest point when temperature swings risk internal condensation.",
      },
      {
        timestamp: "01:18",
        startSec: 78,
        text: "Attention to every conduit seal, hub, and gasket prevents moisture faults and keeps industrial electrical gear dependable in any climate. Connect with licensed electricians and code inspectors right here on ConnectLn.",
      },
    ],
  },
  // Wave 1/2/3 batch stock-B-roll masterclasses (230 entries) are intentionally paused from the live feed
  // because their keyword-matched stock B-roll does not match their narration (e.g. espresso clip on BAS/multimeter).
  // Kept in src/lib/connectln-masterclasses-wave{1,2,3}.ts until re-rendered with synced visuals.
  // ...CONNECTLN_MASTERCLASSES_WAVE1,
  // ...CONNECTLN_MASTERCLASSES_WAVE2,
  // ...CONNECTLN_MASTERCLASSES_WAVE3,
  // ─── NOCTIS FRONTIERS CHANNEL: 23 HD DOCUMENTARIES (18 SOVEREIGN ENGINES + 5 STUDIO TRACKS) ───
  ...NOCTIS_FRONTIERS_VIDEOS,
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
      directVideoUrl: item.mp4Url,
      sourceProvider: "connectln_native",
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

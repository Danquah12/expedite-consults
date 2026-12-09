import { Post, UserProfile } from './connectln-data'
import { ALL_PROFESSIONS, PROFESSION_ENCLAVES, findProfessionById } from './connectin-professions'
import { HANDYMAN_250_FOLDERS, HANDYMAN_250_PROFESSIONS } from './connectin-handyman-250-professions'
import {
  getProfessionScopedVideoTalks,
  getStrictProfessionVideosForUser,
  mapHandyman250IdToProfessionVideoKey,
  resolveProfessionForUser
} from './connectin-videos'
import {
  buildMultiProfessionPhotoFeedPosts,
  pickVerifiedPhotoShowcaseForCategory,
  toEditorialPhotoPost
} from './connectln-profession-photos'
import { resolveGeminiOriginalForMedia } from './connectln-gemini-originals'

interface ProfessionVisualPack {
  actionPhotos: string[]
  peerAuthors: {
    name: string
    rolePrefix: string
    avatar: string
    followersText: string
  }[]
  fieldStoryLead: string
  secondStoryLead: string
  guideTitle: string
}

const PROFESSION_SPECIFIC_PACKS: Record<string, ProfessionVisualPack> = {
  carpenter: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Caleb Vance',
        rolePrefix: 'Master Carpenter & Heavy Timber Framing Lead',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '48,920 followers'
      },
      {
        name: 'Hank Sterling',
        rolePrefix: 'Senior Finish & Structural Joinery Superintendent',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
        followersText: '31,400 followers'
      }
    ],
    fieldStoryLead: 'In the carpentry shop and on the framing deck today—precision joinery starts long before the first timber cut is made.',
    secondStoryLead: 'Laying out mortise-and-tenon heavy timber bents and checking plumb/square tolerances with our carpentry crew this morning.',
    guideTitle: '7 Master Carpenter Joinery, Framing & Blueprint Standards [Free Guide]'
  },
  finish_carpenter: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Erik Lindqvist',
        rolePrefix: 'Master Finish Carpenter & Architectural Millwork Lead',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '34,200 followers'
      },
      {
        name: 'Caleb Vance',
        rolePrefix: 'Master Carpenter & Custom Stairbuilder',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
        followersText: '48,920 followers'
      }
    ],
    fieldStoryLead: 'Scribing custom crown molding and architectural millwork to 1/64-inch tolerance on site today.',
    secondStoryLead: 'Nothing beats tight cope joints, acclimated hardwood, and clean dust-extracted track-saw cuts.',
    guideTitle: '7 Finish Carpentry & Architectural Millwork Standards [Free Guide]'
  },
  registered_nurse: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1551076805-e1869033e561?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Maya Lin-Vasquez, BSN, RN, CCRN',
        rolePrefix: 'Clinical Charge Nurse & Critical Care Nursing Educator',
        avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
        followersText: '68,420 followers'
      },
      {
        name: 'Sarah Jenkins, DNP, APRN, RN',
        rolePrefix: 'Director of Inpatient Nursing & Bedside Patient Safety',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
        followersText: '51,900 followers'
      }
    ],
    fieldStoryLead: 'On the nursing unit this shift—structured SBAR bedside handoffs, smart-pump IV titration, and early sepsis recognition save lives every day.',
    secondStoryLead: 'Proud of our Registered Nurses and clinical care team today. Compassionate bedside vigilance and evidence-based nursing protocols make all the difference for our patients.',
    guideTitle: '7 Nursing Clinical Triage, IV Medication Safety & SBAR Handoff Protocols [Free Guide]'
  },
  critical_care_er_nurse: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Maya Lin-Vasquez, BSN, RN, CCRN, CEN',
        rolePrefix: 'Level-1 Trauma & ICU Critical Care Charge Nurse',
        avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
        followersText: '68,420 followers'
      },
      {
        name: 'Hannah Okafor, MSN, RN, CCRN',
        rolePrefix: 'Emergency Department Trauma Resuscitation Lead',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
        followersText: '44,800 followers'
      }
    ],
    fieldStoryLead: 'Inside the ICU & Level-1 Trauma bay today—hemodynamic arterial-line monitoring, vasopressor titration to MAP ≥ 65 mmHg, and rapid TNCC nursing triage.',
    secondStoryLead: 'Running trauma resuscitation drills with our ER and ICU nursing team this morning. Calm communication under pressure is the heart of critical care nursing.',
    guideTitle: '7 ICU & Emergency Trauma Nursing Resuscitation Standards [Free Guide]'
  },
  nurse_practitioner_pa: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Sarah Jenkins, DNP, APRN, FNP-BC',
        rolePrefix: 'Lead Nurse Practitioner & Acute Care Clinical Director',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
        followersText: '54,300 followers'
      },
      {
        name: 'Maya Lin-Vasquez, BSN, RN, CCRN',
        rolePrefix: 'Advanced Practice Nursing & Clinical Education Lead',
        avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
        followersText: '68,420 followers'
      }
    ],
    fieldStoryLead: 'Advanced practice nursing rounds today—integrating point-of-care diagnostics, autonomous prescribing, and holistic patient education.',
    secondStoryLead: 'Collaborating across our NP, PA, and RN teams to streamline inpatient-to-outpatient continuity of care.',
    guideTitle: '7 Nurse Practitioner & Advanced Clinical Practice Protocols [Free Guide]'
  },
  licensed_practical_nurse: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'brianna Carter, LPN, IV-Cert',
        rolePrefix: 'Senior Licensed Practical Nurse & Wound Care Lead',
        avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
        followersText: '39,100 followers'
      },
      {
        name: 'Maya Lin-Vasquez, BSN, RN',
        rolePrefix: 'Clinical Nursing Supervisor & Mentor',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
        followersText: '68,420 followers'
      }
    ],
    fieldStoryLead: 'Bedside nursing excellence in action—sterile wound dressing changes, accurate MAR medication pass, and attentive patient monitoring.',
    secondStoryLead: 'Working alongside our LPN and RN care team today to deliver safe, compassionate rehabilitation and bedside care.',
    guideTitle: '7 LPN / LVN Bedside Nursing, Wound Care & Medication Safety Tips [Free Guide]'
  }
}

const PROFESSION_SPECIFIC_PHOTOS: Record<string, string[]> = {
  carpenter: [
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85'
  ],
  finish_carpenter: [
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=1200&auto=format&fit=crop&q=85'
  ],
  cabinetmaker: [
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=85'
  ],
  registered_nurse: [
    'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85'
  ],
  critical_care_er_nurse: [
    'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85'
  ],
  electrician: [
    'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=85'
  ],
  plumber: [
    'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1200&auto=format&fit=crop&q=85'
  ],
  welder: [
    'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=85'
  ],
  hvac_technician: [
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=1200&auto=format&fit=crop&q=85'
  ],
  general_contractor: [
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&auto=format&fit=crop&q=85'
  ]
}

const ENCLAVE_VISUAL_PACKS: Record<string, ProfessionVisualPack> = {
  trades_construction: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Caleb Vance',
        rolePrefix: 'Master Guild Lead & Field Inspector',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
        followersText: '48,920 followers'
      },
      {
        name: 'Hank Sterling',
        rolePrefix: 'Senior Structural & Field Superintendent',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '31,400 followers'
      }
    ],
    fieldStoryLead: 'Precision on the jobsite starts long before the first cut or layout line is struck.',
    secondStoryLead: 'Walking the site with our crew this morning—nothing replaces hands-on craftsmanship and tight tolerances.',
    guideTitle: '7 Field Layout, Safety & Blueprint Execution Standards [Free Guide]'
  },
  automotive_mechanics: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Marcus Vance, ASE-L1',
        rolePrefix: 'Master Diagnostic & Fleet Lead',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
        followersText: '29,850 followers'
      },
      {
        name: 'Kenji Sato',
        rolePrefix: 'High-Voltage EV & Powertrain Specialist',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '19,420 followers'
      }
    ],
    fieldStoryLead: 'In the bay today running 4-channel oscilloscope waveforms before touching a single wrench.',
    secondStoryLead: 'Shop floor excellence comes down to clean diagnostics, torque specs, and mentoring the next generation of techs.',
    guideTitle: '7 Bay Diagnostic & High-Voltage Shop Workflows [Free Guide]'
  },
  healthcare_medicine: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1551076805-e1869033e561?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Maya Lin-Vasquez, BSN, RN, CCRN',
        rolePrefix: 'Clinical Nursing & Patient Care Lead',
        avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&auto=format&fit=crop&q=80',
        followersText: '64,110 followers'
      },
      {
        name: 'Dr. Elena Rostova, MD, FACS',
        rolePrefix: 'Chief of Clinical & Medical Operations',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80',
        followersText: '58,300 followers'
      }
    ],
    fieldStoryLead: 'On the clinical floor today—clear team communication during rapid handoffs saves lives every single shift.',
    secondStoryLead: 'Bedside precision and calm interdisciplinary coordination remain the foundation of patient outcomes.',
    guideTitle: '7 Clinical Triage, Handoff & Patient Safety Protocols [Free Guide]'
  },
  tech_cybersecurity: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Kwesi Asiedu, CISSP',
        rolePrefix: 'Cybersecurity | RMF Lifecycle & Zero-Trust Lead',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
        followersText: '53,400 followers'
      },
      {
        name: 'Marcus Vance, GXPN',
        rolePrefix: 'Principal Offensive Security & SOC Director',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '38,900 followers'
      }
    ],
    fieldStoryLead: 'Inside the SOC war room today validating continuous ATO controls and zero-trust identity boundaries.',
    secondStoryLead: 'Purple-team exercises with our analysts this week proved why identity telemetry beats perimeter assumptions.',
    guideTitle: '7 Zero-Trust RMF & Continuous ATO Defense Controls [Free Guide]'
  },
  tech_software: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Devon Hughes',
        rolePrefix: 'Principal Distributed Systems Architect',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
        followersText: '71,200 followers'
      },
      {
        name: 'Priya Nair',
        rolePrefix: 'Staff Platform & AI Reliability Lead',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
        followersText: '44,800 followers'
      }
    ],
    fieldStoryLead: 'Whiteboarding distributed state boundaries with the engineering team before shipping to production.',
    secondStoryLead: 'Pair-programming through p99 latency bottlenecks—observability always tells the real story.',
    guideTitle: '7 Production Architecture & High-Reliability Systems Playbook [Free Guide]'
  },
  finance_accounting: {
    actionPhotos: [
      'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=1200&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=85'
    ],
    peerAuthors: [
      {
        name: 'Victoria Sterling, CPA, CFA',
        rolePrefix: 'Managing Partner & Institutional Advisory Lead',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
        followersText: '321,003 followers'
      },
      {
        name: 'Arthur Pendelton',
        rolePrefix: 'Senior Wealth & Audit Strategy Director',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
        followersText: '89,400 followers'
      }
    ],
    fieldStoryLead: 'Life and markets can be complex—but disciplined capital allocation and audit rigor make the difference.',
    secondStoryLead: 'Reviewing Q4 balance-sheet resilience with our advisory team today.',
    guideTitle: '7 Institutional Capital & Advisory Strategies [Free Guide]'
  }
}

const DEFAULT_VISUAL_PACK: ProfessionVisualPack = {
  actionPhotos: [
    'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1200&auto=format&fit=crop&q=85'
  ],
  peerAuthors: [
    {
      name: 'Jordan Vance',
      rolePrefix: 'Senior Guild Practitioner & Operations Lead',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      followersText: '42,150 followers'
    },
    {
      name: 'Claire Moreau',
      rolePrefix: 'Director of Professional Field Standards',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
      followersText: '28,600 followers'
    }
  ],
  fieldStoryLead: 'Hands-on execution in the field today—sharing real workflows from our team on the ground.',
  secondStoryLead: 'Every master practitioner knows that preparation, clean tooling, and peer standards set the bar.',
  guideTitle: '7 Essential Field Execution & Career Mastery Standards [Free Guide]'
}

/**
 * Generates LinkedIn-style Home Feed posts (playable videos of people doing the profession,
 * full-width photography stories of practitioners at work, and downloadable field guides)
 * strictly tiered to the logged-in user's claimed profession.
 */
export function buildProfessionTieredFeedPosts(user?: UserProfile | null): Post[] {
  const resolvedProf = resolveProfessionForUser(user) || ALL_PROFESSIONS[0]
  const enclave =
    PROFESSION_ENCLAVES.find(e => e.id === (resolvedProf.enclaveId || user?.professionEnclave)) ||
    PROFESSION_ENCLAVES[0]

  const strictVideos = getStrictProfessionVideosForUser({
    professionId: resolvedProf.id,
    profession: user?.profession || resolvedProf.title,
    professionEnclave: enclave.id,
    headline: user?.headline,
    name: user?.name
  })

  const dayRotationSeed = Math.floor(Date.now() / 86_400_000)
  const rotationOffset = strictVideos.length > 0 ? dayRotationSeed % strictVideos.length : 0
  const rotatedVideos =
    rotationOffset > 0
      ? [...strictVideos.slice(rotationOffset), ...strictVideos.slice(0, rotationOffset)]
      : strictVideos

  const primaryVideo = rotatedVideos[0]
  const secondaryVideo = rotatedVideos[1] || rotatedVideos[0]

  const mappedPackKey = mapHandyman250IdToProfessionVideoKey(resolvedProf.id)
  const pack =
    PROFESSION_SPECIFIC_PACKS[resolvedProf.id] ||
    (mappedPackKey ? PROFESSION_SPECIFIC_PACKS[mappedPackKey] : undefined) ||
    ENCLAVE_VISUAL_PACKS[enclave.id] ||
    DEFAULT_VISUAL_PACK
  const specificPhotos =
    PROFESSION_SPECIFIC_PHOTOS[resolvedProf.id] ||
    (mappedPackKey ? PROFESSION_SPECIFIC_PHOTOS[mappedPackKey] : undefined) ||
    pack.actionPhotos
  const photo1 = specificPhotos[0] || pack.actionPhotos[0]

  const profTitle = resolvedProf.title
  const cleanShortTitle = profTitle.split('(')[0].split('-')[0].trim()
  const skills = resolvedProf.typicalSkills || ['Field Execution', 'Safety Standards', 'Quality Control', 'Master Craftsmanship']
  const primaryTool = resolvedProf.tools?.[0]
  const secondaryTool = resolvedProf.tools?.[1]
  const hashtags = [
    '#' + cleanShortTitle.replace(/[^a-zA-Z0-9]/g, ''),
    ...skills.slice(0, 3).map(s => '#' + s.replace(/[^a-zA-Z0-9]/g, '')),
    ...(enclave.feedTags || []).slice(0, 1)
  ]

  const peer1 = pack.peerAuthors[0]
  const peer2 = pack.peerAuthors[1] || pack.peerAuthors[0]

  // 1. Tier-1 Primary Video Post: Real Video of Professionals Doing the User's Claimed Profession
  const postVideo1: Post = {
    id: 'post_dstrike_wheel_masterclass',
    professionId: resolvedProf.id,
    professionEnclave: enclave.id,
    targetProfessions: [resolvedProf.id],
    isProfessionTiered: true,
    author: {
      id: `guild_lead_${resolvedProf.id}`,
      name: `${peer1.name}`,
      headline: `${cleanShortTitle} · ${peer1.rolePrefix}`,
      avatar: peer1.avatar,
      connectionDegree: '1st',
      isFollowing: true,
      followersText: peer1.followersText
    },
    timestamp: '28m · 🌐',
    visibility: 'Public',
    feedCategory: 'for_you',
    feedSubCategory: enclave.shortName,
    content: `🎥 LIVE FROM THE FIELD — ${profTitle} Masterclass: "${primaryVideo.title}"\n\nFor everyone logged in across our ${cleanShortTitle} community today: watch how our team executes ${skills.slice(0, 3).join(', ')} in real time${primaryTool ? ` using ${primaryTool.name}` : ''}.\n\nKey ${cleanShortTitle} benchmarks from today's session:\n• ${primaryVideo.takeaways[0] || skills[0]}\n• ${primaryVideo.takeaways[1] || skills[1]}\n• ${primaryVideo.takeaways[2] || skills[2]}\n\nPress play below to watch the full ${cleanShortTitle} video demonstration.`,
    hashtags,
    media: {
      type: 'video',
      url: `https://www.youtube.com/watch?v=${primaryVideo.youtubeId}`,
      youtubeId: primaryVideo.youtubeId,
      thumbnailUrl: `https://i.ytimg.com/vi/${primaryVideo.youtubeId}/hqdefault.jpg`,
      aspectRatio: '16/9',
      title: primaryVideo.title,
      domain: `${enclave.shortName.toUpperCase()} · VERIFIED ${cleanShortTitle.toUpperCase()} STREAM`,
      duration: primaryVideo.duration || '5:12',
      serialPlate: primaryVideo.serialPlate,
      brandName: 'ConnectLn',
      description: primaryVideo.summary,
      takeaways: primaryVideo.takeaways
    },
    stats: {
      likesCount: 418,
      commentsCount: 47,
      repostsCount: 86,
      reactionsBreakdown: {
        like: 255,
        celebrate: 78,
        support: 24,
        love: 31,
        insightful: 30,
        funny: 0
      }
    },
    userReaction: null,
    isSaved: false,
    comments: [
      {
        id: `c_prof_v1_${resolvedProf.id}`,
        author: {
          name: peer2.name,
          headline: `${cleanShortTitle} · ${peer2.rolePrefix}`,
          avatar: peer2.avatar,
          connectionDegree: '1st'
        },
        content: `Spot-on demonstration for every practicing ${cleanShortTitle}. The breakdown on ${skills[0] || 'field tolerances'} and ${skills[1] || 'safety checks'} is textbook.`,
        timestamp: '14m ago',
        likesCount: 19
      }
    ]
  }

  // 2. Tier-1 Red-Framed Poster & Downloadable Guide Card (Matches Fisher Investments "7 Income Streams" Screenshot)
  const postPhotoGuide: Post = {
    id: `post_prof_photo_guide_${resolvedProf.id}`,
    professionId: resolvedProf.id,
    professionEnclave: enclave.id,
    targetProfessions: [resolvedProf.id],
    isProfessionTiered: true,
    author: {
      id: `guild_institute_${resolvedProf.id}`,
      name: `${cleanShortTitle} Guild & Practice Advisory`,
      headline: `${peer1.followersText} · Promoted Executive Guide`,
      avatar: peer2.avatar,
      connectionDegree: 'Following',
      isFollowing: true,
      followersText: peer1.followersText,
      isPromoted: true
    },
    timestamp: 'Promoted · 🌐',
    visibility: 'Public',
    feedCategory: 'for_you',
    feedSubCategory: enclave.shortName,
    content: `${pack.fieldStoryLead}\n\nPlanning for high-value contracts and career growth doesn't have to be overwhelming. Download our free 2026 ${cleanShortTitle} Guide for help preparing a high-performing practice and portfolio.`,
    hashtags,
    media: {
      type: 'image',
      visualStyle: 'poster_frame',
      url: photo1,
      youtubeId: primaryVideo.youtubeId,
      duration: primaryVideo.duration || '4:15',
      aspectRatio: '4/3',
      mastheadText: '2026 OFFICIAL BLUEPRINT',
      sealText: enclave.shortName.slice(0, 6).toUpperCase(),
      brandName: `CONNECTLN ${cleanShortTitle.toUpperCase()} DIRECTORATE®`,
      title: pack.guideTitle || `7 ${cleanShortTitle} Contract & Practice Strategies [Free Guide]`,
      domain: `${resolvedProf.id.replace(/_/g, '')}.conectln.com`,
      submitsText: '94 others have submitted',
      overlayTitle: `7 ${cleanShortTitle} Streams`,
      overlaySubtitle: `to Help Verified ${cleanShortTitle} Leaders Master ${skills.slice(0, 2).join(' & ')}`,
      description: `Verified ${profTitle} handbook covering ${skills.slice(0, 4).join(', ')}.`,
      downloadGuide: {
        title: pack.guideTitle || `7 ${cleanShortTitle} Field Standards & Execution Tips [Free Guide]`,
        subtitle: `94 others have submitted`,
        ctaLabel: 'Download',
        fileName: `${resolvedProf.id.toUpperCase()}_2026_Standards_Guide.txt`,
        checklist: [
          `1. Primary Competency Standard: ${skills[0] || 'Precision Verification'}`,
          `2. Core Execution Protocol: ${skills[1] || 'Calibration & Safety Checks'}`,
          `3. Quality & Safety Benchmark: ${skills[2] || 'Inspection & Sign-Off'}`,
          `4. Advanced Practice: ${skills[3] || 'Workflow Optimization'}`,
          primaryTool
            ? `5. Primary Instrument / System: ${primaryTool.name} — ${primaryTool.description}`
            : `5. Equipment & Readiness Verification`,
          secondaryTool
            ? `6. Secondary System Integration: ${secondaryTool.name} — ${secondaryTool.description}`
            : `6. Team Handoff & Documentation Checklist`,
          `7. ${enclave.securityClearanceTier} Compliance & Guild Verification Sign-Off`
        ]
      }
    },
    stats: {
      likesCount: 284,
      commentsCount: 32,
      repostsCount: 54,
      reactionsBreakdown: {
        like: 190,
        celebrate: 42,
        support: 18,
        love: 14,
        insightful: 20,
        funny: 0
      }
    },
    userReaction: null,
    isSaved: false,
    comments: []
  }

  // 3. Tier-1 Second Video Post: Sibling/Career Video Tied to the User's Claimed Profession
  const postVideo2: Post = {
    id: `post_prof_video_secondary_${resolvedProf.id}`,
    professionId: resolvedProf.id,
    professionEnclave: enclave.id,
    targetProfessions: [resolvedProf.id],
    isProfessionTiered: true,
    author: {
      id: `peer_author_2_${resolvedProf.id}`,
      name: peer2.name,
      headline: `${cleanShortTitle} · ${peer2.rolePrefix}`,
      avatar: peer2.avatar,
      connectionDegree: '2nd',
      isFollowing: false,
      followersText: peer2.followersText
    },
    timestamp: '4h · 🌐',
    visibility: 'Public',
    feedCategory: 'for_you',
    feedSubCategory: enclave.shortName,
    content: `Hands-on ${cleanShortTitle} session from this week's training: "${secondaryVideo.title}"\n\nWe broke down how experienced ${cleanShortTitle} practitioners approach ${skills.slice(1, 4).join(', ')}${secondaryTool ? ` alongside ${secondaryTool.name}` : ''}. Watch the full walkthrough below!`,
    hashtags,
    media: {
      type: 'video',
      url: `https://www.youtube.com/watch?v=${secondaryVideo.youtubeId}`,
      youtubeId: secondaryVideo.youtubeId,
      thumbnailUrl: `https://i.ytimg.com/vi/${secondaryVideo.youtubeId}/hqdefault.jpg`,
      aspectRatio: '16/9',
      title: secondaryVideo.title,
      domain: `${enclave.shortName.toUpperCase()} · ${cleanShortTitle.toUpperCase()} VIDEO`,
      duration: secondaryVideo.duration || '4:48',
      serialPlate: secondaryVideo.serialPlate,
      brandName: 'ConnectLn',
      description: secondaryVideo.summary,
      takeaways: secondaryVideo.takeaways
    },
    stats: {
      likesCount: 196,
      commentsCount: 28,
      repostsCount: 39,
      reactionsBreakdown: {
        like: 128,
        celebrate: 31,
        support: 12,
        love: 10,
        insightful: 15,
        funny: 0
      }
    },
    userReaction: null,
    isSaved: false,
    comments: []
  }

  const scopedProfessionTalks = getProfessionScopedVideoTalks({
    professionId: resolvedProf.id,
    profession: user?.profession || resolvedProf.title,
    professionEnclave: enclave.id,
    headline: user?.headline,
    name: user?.name
  })

  const usedVideoIds = new Set<string>([
    primaryVideo.youtubeId,
    secondaryVideo.youtubeId
  ].filter(Boolean))

  const expandedProfessionVideoPosts: Post[] = scopedProfessionTalks
    .filter(talk => talk.youtubeId && !usedVideoIds.has(talk.youtubeId))
    .slice(0, 48)
    .map((talk, idx) => {
      usedVideoIds.add(talk.youtubeId)
      const talkEnclave =
        PROFESSION_ENCLAVES.find(e => e.id === talk.enclaveId) || enclave
      const isPrimaryUserProf =
        talk.professionId === resolvedProf.id ||
        talk.enclaveId === enclave.id
      const peerAuthor = idx % 2 === 0 ? peer1 : peer2
      const talkLabel = talk.categoryLabel || talkEnclave.shortName
      return {
        id: `post_prof_video_catalog_${talk.id}`,
        professionId: talk.professionId || resolvedProf.id,
        professionEnclave: talk.enclaveId || enclave.id,
        targetProfessions: talk.professionId ? [talk.professionId] : [],
        isProfessionTiered: true,
        author: {
          id: `peer_vid_${talk.id}`,
          name: talk.speaker || peerAuthor.name,
          headline: `${talk.speakerTitle || talkLabel} · ${talkLabel}`,
          avatar: peerAuthor.avatar,
          connectionDegree: isPrimaryUserProf ? '1st' : '2nd',
          isFollowing: isPrimaryUserProf
        },
        timestamp: `${Math.min(23, idx + 5)}h · 🌐`,
        visibility: 'Public',
        feedCategory: 'for_you',
        feedSubCategory: talkLabel,
        content: `🎥 ${talk.title}\n\n${talk.summary}`,
        hashtags: talk.tags?.length ? talk.tags.slice(0, 4) : hashtags,
        media: {
          type: 'video',
          url: `https://www.youtube.com/watch?v=${talk.youtubeId}`,
          youtubeId: talk.youtubeId,
          thumbnailUrl:
            talk.thumbnailUrl ||
            `https://i.ytimg.com/vi/${talk.youtubeId}/hqdefault.jpg`,
          aspectRatio: '16/9',
          title: talk.title,
          domain: `${talkLabel.toUpperCase()} · PROFESSION VIDEO`,
          duration: talk.duration || '5:05',
          serialPlate: talk.serialPlate,
          brandName: 'ConnectLn',
          description: talk.summary,
          takeaways: talk.takeaways
        },
        stats: {
          likesCount: 140 + ((idx * 17) % 240),
          commentsCount: 14 + ((idx * 5) % 35),
          repostsCount: 18 + ((idx * 7) % 42),
          reactionsBreakdown: {
            like: 95 + ((idx * 11) % 140),
            celebrate: 24,
            support: 12,
            love: 14,
            insightful: 18,
            funny: 0
          }
        },
        userReaction: null,
        isSaved: false,
        comments: []
      }
    })

  // Interleave high-resolution editorial photography across Doctors, Nurses, Carpenters,
  // Auto Mechanics, Electricians, Welders, Plumbers, Pilots, Chefs, Engineers & all professions
  // alongside playable videos so the Home Tab feels rich, visual, and balanced.
  const multiProfessionPhotos = buildMultiProfessionPhotoFeedPosts(resolvedProf.id, enclave.id)
  const interleavedHomeFeed: Post[] = []

  // Top of feed: Video 1 -> Photo 1 -> Video 2 -> Photo 2
  interleavedHomeFeed.push(postVideo1)
  if (multiProfessionPhotos[0]) interleavedHomeFeed.push(multiProfessionPhotos[0])
  interleavedHomeFeed.push(postVideo2)
  if (multiProfessionPhotos[1]) interleavedHomeFeed.push(multiProfessionPhotos[1])

  let photoCursor = 2
  for (let i = 0; i < expandedProfessionVideoPosts.length; i++) {
    interleavedHomeFeed.push(expandedProfessionVideoPosts[i])
    if (i % 2 === 1 && photoCursor < multiProfessionPhotos.length) {
      interleavedHomeFeed.push(multiProfessionPhotos[photoCursor++])
    }
  }
  // Append any remaining verified profession photo spotlights before the reference guide card
  while (photoCursor < multiProfessionPhotos.length) {
    interleavedHomeFeed.push(multiProfessionPhotos[photoCursor++])
  }
  interleavedHomeFeed.push(postPhotoGuide)

  return interleavedHomeFeed
}

export interface InfiniteCategoryCandidate {
  profId: string
  profTitle: string
  folderLabel: string
  folderIcon: string
  enclaveId: string
  enclaveName: string
}

/**
 * Builds an interleaved, endlessly rotatable category queue covering all 20 Trade Folders (250 roles)
 * AND all other platform professions (Healthcare, Tech/Cyber, Law, Finance, Energy, Aviation, etc.)
 * so scrolling past the end of any profession feed seamlessly continues into fresh categories forever.
 */
export function buildInfiniteCategoryRotationQueue(
  excludeProfId?: string
): InfiniteCategoryCandidate[] {
  const handymanIds = new Set(HANDYMAN_250_PROFESSIONS.map(h => h.id))
  const seenIds = new Set<string>()
  const excludedNorm = String(excludeProfId || '').trim().toLowerCase()

  // 1. Interleave roles round-robin across all 20 Trade Folders so consecutive batches showcase distinct folders
  const maxFolderDepth = HANDYMAN_250_FOLDERS.reduce(
    (max, f) => Math.max(max, f.roles.length),
    0
  )
  const tradeRoundRobin: InfiniteCategoryCandidate[] = []
  for (let depth = 0; depth < maxFolderDepth; depth++) {
    for (const folder of HANDYMAN_250_FOLDERS) {
      const role = folder.roles[depth]
      if (!role || seenIds.has(role.id)) continue
      seenIds.add(role.id)
      const profDef = findProfessionById(role.id)
      const enc =
        PROFESSION_ENCLAVES.find(e => e.id === (profDef?.enclaveId || 'trades_construction')) ||
        PROFESSION_ENCLAVES[0]
      tradeRoundRobin.push({
        profId: role.id,
        profTitle: role.title,
        folderLabel: `Folder ${folder.folderNumber}: ${folder.folderName}`,
        folderIcon: folder.icon || '📂',
        enclaveId: enc.id,
        enclaveName: enc.shortName
      })
    }
  }

  // 2. Collect all non-Handyman250 platform professions grouped round-robin across enclaves
  const otherByEnclave = new Map<string, InfiniteCategoryCandidate[]>()
  for (const prof of ALL_PROFESSIONS) {
    if (!prof || handymanIds.has(prof.id) || seenIds.has(prof.id)) continue
    seenIds.add(prof.id)
    const enc =
      PROFESSION_ENCLAVES.find(e => e.id === prof.enclaveId) || PROFESSION_ENCLAVES[0]
    const list = otherByEnclave.get(enc.id) || []
    list.push({
      profId: prof.id,
      profTitle: prof.title,
      folderLabel: `Platform Role · ${enc.shortName}`,
      folderIcon: enc.icon || '🌐',
      enclaveId: enc.id,
      enclaveName: enc.shortName
    })
    otherByEnclave.set(enc.id, list)
  }

  const otherRoundRobin: InfiniteCategoryCandidate[] = []
  const enclaveLists = Array.from(otherByEnclave.values())
  const maxOtherDepth = enclaveLists.reduce((m, l) => Math.max(m, l.length), 0)
  for (let depth = 0; depth < maxOtherDepth; depth++) {
    for (const list of enclaveLists) {
      if (list[depth]) otherRoundRobin.push(list[depth])
    }
  }

  // 3. Interleave 20-Trade-Folder roles and All-Platform-Roles (2 trade + 1 platform role cadence)
  const combined: InfiniteCategoryCandidate[] = []
  let tIdx = 0
  let oIdx = 0
  while (tIdx < tradeRoundRobin.length || oIdx < otherRoundRobin.length) {
    if (tIdx < tradeRoundRobin.length) combined.push(tradeRoundRobin[tIdx++])
    if (tIdx < tradeRoundRobin.length) combined.push(tradeRoundRobin[tIdx++])
    if (oIdx < otherRoundRobin.length) combined.push(otherRoundRobin[oIdx++])
  }

  // Move the currently active profession to the very back so we immediately introduce a new category first
  if (!excludedNorm) return combined
  const activeMatches = combined.filter(c => c.profId.toLowerCase() === excludedNorm)
  const rest = combined.filter(c => c.profId.toLowerCase() !== excludedNorm)
  return [...rest, ...activeMatches]
}

/**
 * Generates a fresh batch of playable video Posts for an auto-selected profession category
 * when the user reaches the bottom of the Home feed, preferring unseen YouTube IDs first
 * and seamlessly cycling if all unique videos have been viewed so the stream never ends.
 */
export function buildInfiniteProfessionVideoBatch(params: {
  candidate: InfiniteCategoryCandidate
  seenYoutubeIds: Set<string>
  batchIndex: number
  maxVideos?: number
}): { posts: Post[]; unseenCount: number } {
  const { candidate, seenYoutubeIds, batchIndex, maxVideos = 4 } = params
  const resolvedProf = findProfessionById(candidate.profId) || ALL_PROFESSIONS[0]
  const enclave =
    PROFESSION_ENCLAVES.find(e => e.id === (candidate.enclaveId || resolvedProf.enclaveId)) ||
    PROFESSION_ENCLAVES[0]

  const strictVideos = getStrictProfessionVideosForUser({
    professionId: resolvedProf.id,
    profession: candidate.profTitle || resolvedProf.title,
    professionEnclave: enclave.id
  })

  const scopedTalks = getProfessionScopedVideoTalks({
    professionId: resolvedProf.id,
    profession: candidate.profTitle || resolvedProf.title,
    professionEnclave: enclave.id
  })

  const mappedPackKey = mapHandyman250IdToProfessionVideoKey(resolvedProf.id)
  const pack =
    PROFESSION_SPECIFIC_PACKS[resolvedProf.id] ||
    (mappedPackKey ? PROFESSION_SPECIFIC_PACKS[mappedPackKey] : undefined) ||
    ENCLAVE_VISUAL_PACKS[enclave.id] ||
    DEFAULT_VISUAL_PACK

  const peer1 = pack.peerAuthors[0]
  const peer2 = pack.peerAuthors[1] || pack.peerAuthors[0]
  const cleanShortTitle = (candidate.profTitle || resolvedProf.title).split('(')[0].split('-')[0].trim()
  const skills = resolvedProf.typicalSkills || ['Field Execution', 'Safety Standards', 'Quality Control']
  const baseHashtags = [
    '#' + cleanShortTitle.replace(/[^a-zA-Z0-9]/g, ''),
    ...skills.slice(0, 2).map(s => '#' + s.replace(/[^a-zA-Z0-9]/g, '')),
    ...(enclave.feedTags || []).slice(0, 1)
  ]

  type NormalizedVid = {
    youtubeId: string
    title: string
    summary: string
    duration: string
    serialPlate?: string
    speaker?: string
    speakerTitle?: string
    thumbnailUrl?: string
    takeaways: string[]
    tags?: string[]
  }

  const allPool: NormalizedVid[] = []
  const localSeen = new Set<string>()
  for (const v of strictVideos) {
    if (!v?.youtubeId || localSeen.has(v.youtubeId)) continue
    localSeen.add(v.youtubeId)
    allPool.push({
      youtubeId: v.youtubeId,
      title: v.title,
      summary: v.summary,
      duration: v.duration || '5:10',
      serialPlate: v.serialPlate,
      takeaways: v.takeaways || [],
      tags: baseHashtags
    })
  }
  for (const t of scopedTalks) {
    if (!t?.youtubeId || localSeen.has(t.youtubeId)) continue
    localSeen.add(t.youtubeId)
    allPool.push({
      youtubeId: t.youtubeId,
      title: t.title,
      summary: t.summary,
      duration: t.duration || '5:05',
      serialPlate: t.serialPlate,
      speaker: t.speaker,
      speakerTitle: t.speakerTitle,
      thumbnailUrl: t.thumbnailUrl,
      takeaways: t.takeaways || [],
      tags: t.tags
    })
  }

  // Keep the endless Home rotation balanced like LinkedIn (~67% non-video editorial + ~33% video, prioritizing native ConnectLn Gemini MP4s over YouTube)
  const effectiveMaxVideos = Math.min(maxVideos, 1)
  const nativeFirstPool = [
    ...allPool.filter(v => Boolean(resolveGeminiOriginalForMedia({ youtubeId: v.youtubeId, title: v.title }))),
    ...allPool.filter(v => !resolveGeminiOriginalForMedia({ youtubeId: v.youtubeId, title: v.title })),
  ]
  const unseen = nativeFirstPool.filter(v => !seenYoutubeIds.has(v.youtubeId))
  const chosen =
    unseen.length >= effectiveMaxVideos
      ? unseen.slice(0, effectiveMaxVideos)
      : [
          ...unseen,
          ...nativeFirstPool.filter(v => seenYoutubeIds.has(v.youtubeId)).slice(0, Math.max(0, effectiveMaxVideos - unseen.length))
        ]

  const posts: Post[] = chosen.map((vid, idx) => {
    seenYoutubeIds.add(vid.youtubeId)
    const peerAuthor = idx % 2 === 0 ? peer1 : peer2
    return {
      id: `post_infinite_${batchIndex}_${candidate.profId}_${idx}_${vid.youtubeId}`,
      professionId: candidate.profId,
      professionEnclave: enclave.id,
      targetProfessions: [candidate.profId],
      isProfessionTiered: true,
      author: {
        id: `inf_author_${candidate.profId}_${idx}`,
        name: vid.speaker || peerAuthor.name,
        headline: `${cleanShortTitle} · ${vid.speakerTitle || peerAuthor.rolePrefix}`,
        avatar: peerAuthor.avatar,
        connectionDegree: idx === 0 ? '1st' : '2nd',
        isFollowing: idx === 0,
        followersText: peerAuthor.followersText
      },
      timestamp: `${Math.max(1, (batchIndex * 2 + idx + 1) % 23)}h · ♾️ ${candidate.folderLabel} · 🌐`,
      visibility: 'Public',
      feedCategory: 'for_you',
      feedSubCategory: enclave.shortName,
      content: `🎥 ${cleanShortTitle} — "${vid.title}"\n\n${vid.summary}${
        vid.takeaways?.length
          ? `\n\nKey highlights:\n• ${vid.takeaways.slice(0, 3).join('\n• ')}`
          : ''
      }`,
      hashtags: vid.tags?.length ? vid.tags.slice(0, 4) : baseHashtags,
      media: {
        type: 'video',
        url: `https://www.youtube.com/watch?v=${vid.youtubeId}`,
        youtubeId: vid.youtubeId,
        thumbnailUrl: vid.thumbnailUrl || `https://i.ytimg.com/vi/${vid.youtubeId}/hqdefault.jpg`,
        aspectRatio: '16/9',
        title: vid.title,
        domain: `${candidate.folderLabel.toUpperCase()} · ${cleanShortTitle.toUpperCase()}`,
        duration: vid.duration,
        serialPlate: vid.serialPlate,
        brandName: 'ConnectLn',
        description: vid.summary,
        takeaways: vid.takeaways
      },
      stats: {
        likesCount: 165 + ((batchIndex * 29 + idx * 19) % 290),
        commentsCount: 18 + ((batchIndex * 7 + idx * 5) % 42),
        repostsCount: 22 + ((batchIndex * 11 + idx * 7) % 58),
        reactionsBreakdown: {
          like: 110 + ((batchIndex * 17 + idx * 13) % 160),
          celebrate: 28,
          support: 14,
          love: 16,
          insightful: 19,
          funny: 0
        }
      },
      userReaction: null,
      isSaved: false,
      comments: []
    }
  })

  // Interleave 1 verified profession field photo + 1 LinkedIn-style profession field brief per batch (~67% non-video, ~33% video)
  const matchedPhotoShowcase = pickVerifiedPhotoShowcaseForCategory(
    candidate.profId,
    candidate.profTitle,
    enclave.id,
    batchIndex
  )
  const infinitePhotoPost = toEditorialPhotoPost(
    {
      ...matchedPhotoShowcase,
      professionLabel: cleanShortTitle,
      domainLabel: `${candidate.folderLabel.toUpperCase()} · ${cleanShortTitle.toUpperCase()} FIELD PHOTO`,
    },
    batchIndex,
    `post_infinite_photo_${batchIndex}_${candidate.profId}`
  )

  const primaryBrief = chosen[0]
  const infiniteInsightPost: Post = {
    id: `post_infinite_insight_${batchIndex}_${candidate.profId}`,
    professionId: candidate.profId,
    professionEnclave: enclave.id,
    targetProfessions: [candidate.profId],
    isProfessionTiered: true,
    author: {
      id: `inf_insight_author_${candidate.profId}_${batchIndex}`,
      name: peer2.name,
      headline: `${cleanShortTitle} · ${peer2.rolePrefix}`,
      avatar: peer2.avatar,
      connectionDegree: '2nd',
      isFollowing: false,
      followersText: peer2.followersText,
    },
    timestamp: `${Math.max(1, (batchIndex * 3 + 2) % 23)}h · ${candidate.folderLabel}`,
    visibility: 'Public',
    feedCategory: 'for_you',
    feedSubCategory: enclave.shortName,
    contentProvenance: 'original_creator',
    sourceLabel: `${enclave.shortName} Field Brief`,
    postType: 'standard',
    content: `📋 ${cleanShortTitle} Field Standards & Peer Checklist:\n\n${
      primaryBrief?.summary ||
      `Sharing field-verified best practices, safety tolerances, and QA workflows from our ${cleanShortTitle} team this week.`
    }${
      primaryBrief?.takeaways?.length
        ? `\n\nKey Takeaways:\n• ${primaryBrief.takeaways.slice(0, 3).join('\n• ')}`
        : `\n\n• Document pre-work safety and compliance sign-offs.\n• Capture before/after Proof-of-Work metrics for peer review.\n• Share field lessons to help apprentices ramp faster.`
    }\n\nWhat standard or tool has saved your ${cleanShortTitle} crew the most time this quarter?`,
    hashtags: baseHashtags.slice(0, 4),
    stats: {
      likesCount: 142 + ((batchIndex * 23) % 210),
      commentsCount: 19 + ((batchIndex * 5) % 34),
      repostsCount: 16 + ((batchIndex * 7) % 28),
      reactionsBreakdown: {
        like: 88 + ((batchIndex * 11) % 90),
        celebrate: 18,
        support: 14,
        love: 12,
        insightful: 36,
        funny: 0,
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }

  const blendedPosts =
    posts.length > 0
      ? [infinitePhotoPost, posts[0], infiniteInsightPost]
      : [infinitePhotoPost, infiniteInsightPost]

  return { posts: blendedPosts, unseenCount: unseen.length }
}

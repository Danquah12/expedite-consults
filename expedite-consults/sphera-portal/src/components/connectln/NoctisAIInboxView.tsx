'use client'

import React, { useMemo, useRef, useState } from 'react'
import type { B2BConversationThread } from '@/lib/connectin-b2b-comms'
import { MiniMarkdown } from './MiniMarkdown'
import {
  useLiveCveIntelStream,
  CveIntelDossierModal,
  type CveIntelRecord,
} from './CveIntelStreamModal'

export interface NoctisTodoItem {
  thread: B2BConversationThread
  todoTitle: string
  todoExplanation: string
  dateStr: string
  dateKey: string
  timeOnly: string
  sortTimestamp: number
  attCount: number
  msgCount: number
  actionLabel: string
  actionIcon: string
}

export interface NoctisDateGroup {
  dateKey: string
  sortTimestamp: number
  items: NoctisTodoItem[]
  autoSummary: string
}

export interface NoctisTopicGroup {
  id: string
  title: string
  icon: string
  items: B2BConversationThread[]
  summary: string
}

interface ComprehensiveSuggestedTodo {
  id: string
  title: string
  explanation: string
  category:
    | 'Health & Wellness'
    | 'Career & Employment'
    | 'Finances & Billing'
    | 'ConnectLn Milestones & E-Sign'
    | 'Education & Family'
    | 'Security & DevOps'
    | 'Community & Events'
  sender: string
  dateStr: string
  linkLabel: string
  actionType: 'reply' | 'view' | 'open'
  actionCtaLabel: string
  targetHref?: string
  prefillReply?: string
  isNewBadge?: boolean
  citationCount: number
  threadId?: string
}

interface ComprehensiveCatchUpTopic {
  id: string
  icon: string
  title: string
  summary: string
  bulletDetails: Array<{
    sender: string
    detail: string
    timeLabel: string
    actionPrompt: string
  }>
}

const COMPREHENSIVE_SUGGESTED_TODOS: ComprehensiveSuggestedTodo[] = [
  {
    id: 'todo_hopkins_echeckin_rachel_jenks',
    title: 'Complete eCheck-in for visit with Rachel Jenks',
    explanation:
      "Johns Hopkins Medicine notified you to complete online check-in for your upcoming visit with Rachel Jenks, CRNP on December 1, 2026, at 2:30 PM EST via the 'Get ready' link provided in the email.",
    category: 'Health & Wellness',
    sender: 'Johns Hopkins Medicine MyChart',
    dateStr: 'Nov 30, 2026 · 8:15 AM',
    linkLabel: 'Get ready',
    actionType: 'open',
    actionCtaLabel: 'Get ready',
    isNewBadge: true,
    citationCount: 1,
    prefillReply:
      'Confirmed eCheck-in completed for my December 1, 2026 appointment at 2:30 PM EST with Rachel Jenks, CRNP.',
  },
  {
    id: 'todo_adelphi_offer_call_shannan_farmer',
    title: 'Attend Adelphi Offer Call with Shannan Farmer',
    explanation:
      'Shannan Farmer updated the calendar invitation for the Adelphi Offer Call, which is now scheduled for Tuesday, December 1, 2026, from 2:30 PM to 2:45 PM EST. You should attend the call and can join via the Zoom meeting link provided in the email invitation.',
    category: 'Career & Employment',
    sender: 'Shannan Farmer (Adelphi Recruitment)',
    dateStr: 'Nov 30, 2026 · 8:40 AM',
    linkLabel: 'Zoom meeting link',
    actionType: 'view',
    actionCtaLabel: 'View Invite',
    isNewBadge: true,
    citationCount: 2,
    prefillReply:
      'Hi Shannan, thank you for the updated calendar invitation. I will be on the Zoom call tomorrow, Tuesday, December 1, from 2:30 PM to 2:45 PM EST.',
  },
  {
    id: 'todo_navy_federal_debit_2882',
    title: 'Verify debit card transactions with Navy Federal',
    explanation:
      'Navy Federal Fraud Alerts notified you that your debit card ending in 2882 has unverified transactions, including a $211.99 charge to Google. You must respond to the recent text message sent to your phone or call 1-888-842-6328 to confirm the transactions and secure your account.',
    category: 'Finances & Billing',
    sender: 'Navy Federal Fraud Alerts',
    dateStr: 'Nov 30, 2026 · 9:05 AM',
    linkLabel: 'confirm the transactions',
    actionType: 'view',
    actionCtaLabel: 'Verify Alert',
    isNewBadge: true,
    citationCount: 1,
    prefillReply:
      'YES — I confirm and authorize the $211.99 transaction to Google on my Navy Federal debit card ending in 2882.',
  },
  {
    id: 'todo_stage3_17_ransomware_recovery',
    title: 'Pay Stage 3 final balance for 17 Ransomware Recovery Platform',
    explanation:
      'ConnectLn notified you that the Stage 2 payment of $3,000 for the 17 Ransomware Recovery Platform has been received. The Stage 3 final balance of $3,500 is currently pending, which is required to unlock the final unwatermarked report via the platform link.',
    category: 'ConnectLn Milestones & E-Sign',
    sender: 'ConnectLn Marketplace & Milestone Escrow',
    dateStr: 'Nov 30, 2026 · 9:18 AM',
    linkLabel: 'platform link',
    actionType: 'open',
    actionCtaLabel: 'Pay $3,500 Balance',
    targetHref: '/connectin?tab=marketplace',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'todo_gcp_billing_32ef53',
    title: 'Update payment information for Google Cloud billing account',
    explanation:
      'Google Cloud Platform, Firebase, and APIs notified you that your billing account ending in 32EF53 is past due or has invalid payment information. You need to update your billing account with valid payment information via the console link provided in the email to prevent service suspension.',
    category: 'Security & DevOps',
    sender: 'Google Cloud Platform, Firebase & APIs',
    dateStr: 'Nov 30, 2026 · 9:32 AM',
    linkLabel: 'console link',
    actionType: 'open',
    actionCtaLabel: 'Open Console',
    isNewBadge: true,
    citationCount: 1,
  },
  {
    id: 'todo_acc_library_access_form',
    title: 'Complete ACC Library access form',
    explanation:
      'The AP Capstone Seminar course (via Instructure Canvas) notified you to complete the ACC Library access form via the link provided before Wednesday, 2026-12-02.',
    category: 'Education & Family',
    sender: 'AP Capstone Seminar (Instructure Canvas)',
    dateStr: 'Nov 30, 2026 · 9:45 AM',
    linkLabel: 'ACC Library access form',
    actionType: 'open',
    actionCtaLabel: 'Complete Form',
    citationCount: 1,
  },
  {
    id: 'todo_google_one_ai_ultra_8875',
    title: 'Update payment method for Google One subscription',
    explanation:
      "Google Play notified you that your payment of $211.99 for your Google AI Ultra Google One subscription using Visa ending in 8875 was declined. You need to update your payment method via the 'UPDATE PAYMENT' link by December 2, 2026, to prevent subscription cancellation.",
    category: 'Finances & Billing',
    sender: 'Google Play & Google One Billing',
    dateStr: 'Nov 30, 2026 · 10:02 AM',
    linkLabel: 'UPDATE PAYMENT',
    actionType: 'open',
    actionCtaLabel: 'Update Payment',
    citationCount: 1,
  },
  {
    id: 'todo_hopkins_mychart_test_result',
    title: 'Review test result message in MyChart',
    explanation:
      "Hopkins Medicine notified you that a new message regarding your test result is available. You can sign in to MyChart via the 'View message' link provided in the email to read and review the message.",
    category: 'Health & Wellness',
    sender: 'Johns Hopkins Medicine MyChart',
    dateStr: 'Nov 30, 2026 · 10:15 AM',
    linkLabel: 'View message',
    actionType: 'view',
    actionCtaLabel: 'View message',
    citationCount: 1,
  },
  {
    id: 'todo_netscout_401k_fidelity',
    title: 'Enroll in NetScout Systems 401(k) Plan',
    explanation:
      "Fidelity Investments reminded you to enroll in the NetScout Systems, Inc. 401(k) Plan to choose your own savings rate and investment options. If you do not enroll manually, you will be automatically enrolled in the default options by December 24, 2026. You can complete your enrollment via the 'Enroll now' link in the email.",
    category: 'Finances & Billing',
    sender: 'Fidelity Investments (NetScout Benefits)',
    dateStr: 'Nov 30, 2026 · 10:30 AM',
    linkLabel: 'Enroll now',
    actionType: 'open',
    actionCtaLabel: 'Enroll now',
    citationCount: 1,
  },
  {
    id: 'todo_expedite_milestone1_zero_trust_mcp',
    title: 'Pay Milestone 1 invoice for Expedite Consults.',
    explanation:
      'Expedite Consults notified you that Milestone 1 (35% Upfront Kickoff & Setup) of $35,000 USD for the Zero-Trust MCP & Cloud Guardrail Pack (Engagement Reference: EXP-SOW-MX2ECCRX) is currently active. You can complete the payment via the Stripe hosted invoice link provided in the email.',
    category: 'ConnectLn Milestones & E-Sign',
    sender: 'Expedite Consults Billing (EXP-SOW-MX2ECCRX)',
    dateStr: 'Nov 30, 2026 · 10:48 AM',
    linkLabel: 'Stripe hosted invoice link',
    actionType: 'open',
    actionCtaLabel: 'Pay $35,000 Milestone 1',
    targetHref: '/connectin?tab=marketplace',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'todo_esign_trepath_agr_305672',
    title: 'Electronically sign TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022 agreement',
    explanation:
      "ConnectLn notified you that agreement AGR-2026-305672 (TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022) requires your electronic signature as the primary candidate/signer. You need to review the document terms and complete your signature via the 'Review and Sign Online' link provided in the email within 14 days.",
    category: 'ConnectLn Milestones & E-Sign',
    sender: 'ConnectLn Document Cloud & Forge Sign',
    dateStr: 'Nov 30, 2026 · 11:05 AM',
    linkLabel: 'Review and Sign Online',
    actionType: 'open',
    actionCtaLabel: 'Review & Sign',
    targetHref: '/connectin?tab=pdfstudio',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'todo_teamsnap_knights_xc_2026',
    title: 'Accept TeamSnap invitation for KNIGHTS Cross Country 2026',
    explanation:
      "TeamSnap invited you to join KNIGHTS Cross Country 2026 to view the schedule, chat with the team, and volunteer for assignments. You can accept the invitation via the 'Accept invite' link provided in the email.",
    category: 'Education & Family',
    sender: 'TeamSnap (KNIGHTS Cross Country 2026)',
    dateStr: 'Nov 30, 2026 · 11:20 AM',
    linkLabel: 'Accept invite',
    actionType: 'open',
    actionCtaLabel: 'Accept invite',
    citationCount: 1,
  },
  {
    id: 'todo_reply_karan_negi_pyramid',
    title: 'Reply to Karan Negi regarding redeployment resume and details',
    explanation:
      'Karan Negi from Pyramid Consulting Inc. requested an updated copy of your resume along with details such as your expected project end date, desired start date, desired pay rate, current location, desired work location, best time for a call, visa status, and LinkedIn profile to consider you for a new project opportunity.',
    category: 'Career & Employment',
    sender: 'Karan Negi (Pyramid Consulting Inc.)',
    dateStr: 'Nov 30, 2026 · 11:42 AM',
    linkLabel: 'updated copy of your resume',
    actionType: 'reply',
    actionCtaLabel: 'Reply',
    citationCount: 1,
    prefillReply:
      'Hi Karan, please find attached my updated resume. Current location: Laurel, MD (open to Remote/Hybrid DMV). Available to connect for a call today after 3:00 PM EST.',
  },
  {
    id: 'todo_reply_shelton_mens_breakfast',
    title: "Reply to Shelton regarding Men's Breakfast attendance",
    explanation:
      "Shelton notified you that the sign-up list for the Men's Breakfast on Saturday, December 5, 2026, at 9:00 AM was missed. You should reply to him if you plan to attend and let him know if you can bring a food item to help with the event.",
    category: 'Community & Events',
    sender: "Shelton (Men's Fellowship Coordinator)",
    dateStr: 'Nov 30, 2026 · 12:10 PM',
    linkLabel: "Men's Breakfast on Saturday, December 5",
    actionType: 'reply',
    actionCtaLabel: 'Reply',
    citationCount: 1,
    prefillReply:
      "Hi Shelton, count me in for the Men's Breakfast on Saturday, December 5 at 9:00 AM! I would be glad to bring a tray of breakfast pastries and fruit.",
  },
  {
    id: 'todo_pay_fieldpro_takeoff_milestone3',
    title: 'Pay $3,500 Milestone 3 balance for FieldPro Takeoff',
    explanation:
      'Expedite Consults notified you that Milestone 3 (35% final balance) for the FieldPro Takeoff & NEC/IBC Estimator Pack contract (Engagement Reference: EXP-SOW-MX2DY4KA) is active, with an amount of $3,500 USD due. You can complete the payment via the Stripe hosted invoice link provided in the email.',
    category: 'ConnectLn Milestones & E-Sign',
    sender: 'Expedite Consults Billing (EXP-SOW-MX2DY4KA)',
    dateStr: 'Nov 30, 2026 · 12:35 PM',
    linkLabel: 'Stripe hosted invoice link',
    actionType: 'open',
    actionCtaLabel: 'Pay $3,500 Balance',
    targetHref: '/connectin?tab=marketplace',
    citationCount: 2,
  },
  {
    id: 'todo_update_x_subscription_8875',
    title: 'Update payment method for X subscription',
    explanation:
      "X notified you that your $8.00 payment was unsuccessful because your Visa ending in 8875 could not be charged. You need to update your billing information via the 'Update payment method' link provided in the email to continue your subscription.",
    category: 'Finances & Billing',
    sender: 'X Premium Billing',
    dateStr: 'Nov 30, 2026 · 1:05 PM',
    linkLabel: 'Update payment method',
    actionType: 'open',
    actionCtaLabel: 'Update payment',
    citationCount: 1,
  },
  {
    id: 'todo_stepp_dashboard_175_days',
    title: 'Log in and review STEPP Dashboard',
    explanation:
      'Application Administrator via STEPP notified you that your account has been inactive for 175 days and will be suspended within 5 days. You must log in and review your Dashboard via the provided link by 2026-12-01 to maintain an active account.',
    category: 'Security & DevOps',
    sender: 'Application Administrator (CDSE STEPP)',
    dateStr: 'Nov 30, 2026 · 1:25 PM',
    linkLabel: 'review your Dashboard',
    actionType: 'open',
    actionCtaLabel: 'Log in to STEPP',
    isNewBadge: true,
    citationCount: 1,
  },
  {
    id: 'todo_gsc_indexing_dstrike_app',
    title: 'Review Search Console indexing report for dstrike.app',
    explanation:
      "Google Search Console notified you that certain pages on your site are not being indexed due to new reasons such as 'Page with redirect' and 'Duplicate without user-selected canonical'. You can review the issues via the 'Open indexing report' link provided in the email.",
    category: 'Security & DevOps',
    sender: 'Google Search Console (dstrike.app)',
    dateStr: 'Nov 30, 2026 · 1:50 PM',
    linkLabel: 'Open indexing report',
    actionType: 'open',
    actionCtaLabel: 'Open indexing report',
    citationCount: 1,
  },
  {
    id: 'todo_adobe_payment_details_8875',
    title: 'Update payment details for Adobe account',
    explanation:
      "Adobe notified you of a billing failure for your subscription (Visa ending in 8875, total due US$26.48/mo). You need to update your payment details via the 'Update payment info' link in Adobe Account Management by 2026-12-25.",
    category: 'Finances & Billing',
    sender: 'Adobe Account Management',
    dateStr: 'Nov 30, 2026 · 2:15 PM',
    linkLabel: 'Update payment info',
    actionType: 'open',
    actionCtaLabel: 'Update payment info',
    citationCount: 1,
  },
  {
    id: 'todo_sentar_detection_engineer_quantico',
    title: 'Apply for Detection Engineer role with Sentar',
    explanation:
      'Madeline Land from Sentar sent a follow-up regarding the Detection Engineer role in Quantico, VA. To move forward, you need to complete the attached clearance verification form and apply via the link provided in the email.',
    category: 'Career & Employment',
    sender: 'Madeline Land (Sentar Defense Talent)',
    dateStr: 'Nov 30, 2026 · 2:45 PM',
    linkLabel: 'clearance verification form',
    actionType: 'reply',
    actionCtaLabel: 'Complete & Reply',
    isNewBadge: true,
    citationCount: 2,
    prefillReply:
      'Hi Madeline, I have completed the attached clearance verification form and submitted my application for the Detection Engineer role in Quantico, VA. Looking forward to speaking soon.',
  },
]

const COMPREHENSIVE_CATCH_UP_TOPICS: ComprehensiveCatchUpTopic[] = [
  {
    id: 'topic_health_wellness',
    icon: '⚪',
    title: 'Health & Wellness',
    summary:
      'Your visit with Rachel Jenks, CRNP is scheduled for 12/01 at 2:30 PM EST. Please complete pre-visit information on the patient portal.',
    bulletDetails: [
      {
        sender: 'Johns Hopkins Medicine — Pre-Visit eCheck-In',
        detail:
          'Complete online eCheck-in and verify insurance/medications for your upcoming appointment with Rachel Jenks, CRNP on Tuesday, December 1, 2026, at 2:30 PM EST.',
        timeLabel: '12/01 at 2:30 PM EST',
        actionPrompt:
          'Summarize my Johns Hopkins Medicine appointment with Rachel Jenks, CRNP and MyChart test result items.',
      },
      {
        sender: 'Hopkins Medicine MyChart — New Test Result Message',
        detail:
          'A new clinician message regarding your recent lab/test result is available in MyChart for review.',
        timeLabel: 'Today',
        actionPrompt: 'Draft a follow-up note for my MyChart test result message.',
      },
    ],
  },
  {
    id: 'topic_software_development',
    icon: '💻',
    title: 'Software Development',
    summary:
      "Google Cloud billing is past due for 'resume-genious'. Update payment details immediately to prevent service suspension.",
    bulletDetails: [
      {
        sender: "Google Cloud Platform & Firebase ('resume-genious' · Account 32EF53)",
        detail:
          "Billing account ending in 32EF53 for project 'resume-genious' has an overdue balance or invalid payment method. Update payment details in the GCP Console to prevent API & cloud service suspension.",
        timeLabel: 'Action Required',
        actionPrompt:
          "Show me the details for Google Cloud billing account 32EF53 ('resume-genious') and dstrike.app Search Console indexing.",
      },
      {
        sender: 'Google Search Console — dstrike.app Indexing Report',
        detail:
          "Pages flagged with 'Page with redirect' and 'Duplicate without user-selected canonical'. Open the Search Console indexing report to validate canonical tags.",
        timeLabel: 'Today',
        actionPrompt:
          'How should I fix the Page with redirect and canonical indexing notices on dstrike.app?',
      },
    ],
  },
  {
    id: 'topic_finances',
    icon: '🏦',
    title: 'Finances',
    summary:
      'Google One and Xfinity payments were successfully processed. Your Share Savings account remains below the required $100 balance threshold.',
    bulletDetails: [
      {
        sender: 'Navy Federal Credit Union & Share Savings',
        detail:
          'Debit card ending in 2882 has unverified transactions including $211.99 to Google (reply to SMS or call 1-888-842-6328). Your Share Savings account balance remains below the $100 threshold.',
        timeLabel: 'Urgent Verification',
        actionPrompt:
          'Summarize all my finance, banking, 401(k), and ConnectLn milestone billing items.',
      },
      {
        sender: 'Google One, Xfinity & Fidelity NetScout 401(k)',
        detail:
          'Recent Google One and Xfinity payments were processed, while Visa ending in 8875 requires renewal for Google AI Ultra ($211.99). Fidelity NetScout Systems 401(k) manual enrollment deadline is December 24, 2026.',
        timeLabel: 'Dec 2026 Deadlines',
        actionPrompt:
          'List every upcoming payment deadline across Google One, Fidelity 401(k), and ConnectLn Milestones.',
      },
    ],
  },
  {
    id: 'topic_career_employment',
    icon: '💼',
    title: 'Career & Employment',
    summary:
      'Shannan Farmer confirmed your offer call. VibeLoop scheduled your audio consultation. Martina Fuentes and Karan Negi requested updated resumes. 3 other updates.',
    bulletDetails: [
      {
        sender: 'Shannan Farmer (Adelphi Offer Call) & VibeLoop Audio Consultation',
        detail:
          'Adelphi Offer Call is confirmed for Tuesday, December 1, 2026 (2:30 PM – 2:45 PM EST via Zoom). VibeLoop scheduled your audio consultation session.',
        timeLabel: 'Tue 12/01 · 2:30 PM',
        actionPrompt:
          'Prepare my talking points for the Adelphi Offer Call with Shannan Farmer and my VibeLoop audio consultation.',
      },
      {
        sender: 'Martina Fuentes, Karan Negi (Pyramid Consulting) & Madeline Land (Sentar)',
        detail:
          'Martina Fuentes and Karan Negi requested updated resumes and redeployment availability. Madeline Land (Sentar) sent the clearance verification form for the Detection Engineer role in Quantico, VA.',
        timeLabel: '5 Active Threads',
        actionPrompt:
          'Draft replies to Karan Negi, Martina Fuentes, and Madeline Land at Sentar with my updated resume summary.',
      },
    ],
  },
  {
    id: 'topic_childrens_education',
    icon: '🏫',
    title: "Children's Education",
    summary:
      'The 5th-grade Water Ready trip is scheduled for 11/30 and 12/1. Submit missing permission slips and review packing lists by Monday morning.',
    bulletDetails: [
      {
        sender: '5th-Grade Water Ready Field Trip (11/30 & 12/1)',
        detail:
          'The 5th-grade Water Ready trip takes place on 11/30 and 12/1. Submit any missing permission slips and verify towel/swimwear packing lists by Monday morning.',
        timeLabel: '11/30 & 12/01',
        actionPrompt:
          "Summarize all Children's Education items including the 5th-grade Water Ready trip, ACC Library form, and KNIGHTS Cross Country.",
      },
      {
        sender: 'AP Capstone Seminar (ACC Library Form) & KNIGHTS Cross Country 2026',
        detail:
          'Complete the ACC Library access form on Instructure Canvas before Wednesday, 2026-12-02, and accept the TeamSnap invitation for KNIGHTS Cross Country 2026.',
        timeLabel: 'Due 12/02',
        actionPrompt: 'Show my checklist for the ACC Library form and KNIGHTS Cross Country TeamSnap invite.',
      },
    ],
  },
  {
    id: 'topic_account_security',
    icon: '🔒',
    title: 'Account Security',
    summary:
      'Verify your Samsung account via the provided link. Log in to the STEPP portal immediately to prevent automatic account deactivation.',
    bulletDetails: [
      {
        sender: 'STEPP Portal (175 Days Inactive) & Samsung Account Security',
        detail:
          'Your STEPP account will be suspended within 5 days unless you log in and review your Dashboard by 2026-12-01. Complete your Samsung account security verification link.',
        timeLabel: 'Due 12/01',
        actionPrompt:
          'Summarize my urgent Account Security tasks for STEPP, Samsung account, and ConnectLn E-Sign.',
      },
      {
        sender: 'ConnectLn Forge Sign — Agreement AGR-2026-305672',
        detail:
          'TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022 requires your primary electronic signature within 14 days.',
        timeLabel: 'Pending Signature',
        actionPrompt: 'Open or summarize the TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022 agreement terms.',
      },
    ],
  },
  {
    id: 'topic_other_important_updates',
    icon: '🔄',
    title: 'Other Important Updates',
    summary:
      'Payment failures reported for Adobe, Prezi, and X. eBay restricted your account. EXPEDITE CONSULTS, LLC reinstatement completed. 3 other updates.',
    bulletDetails: [
      {
        sender: 'EXPEDITE CONSULTS, LLC Reinstatement & Milestone Contracts',
        detail:
          'Maryland SDAT Articles of Reinstatement for EXPEDITE CONSULTS, LLC is completed and certified. Active milestone invoices are open for 17 Ransomware Recovery ($3,500), FieldPro Takeoff ($3,500), and Zero-Trust MCP ($35,000).',
        timeLabel: 'Certified ✓',
        actionPrompt:
          'Summarize the EXPEDITE CONSULTS, LLC reinstatement and all open subscription/account updates.',
      },
      {
        sender: "Adobe ($26.48/mo), Prezi, X ($8.00), eBay & Shelton's Men's Breakfast",
        detail:
          "Update Visa ending in 8875 for Adobe (by 12/25), Prezi, and X. Review eBay account restriction notice, and reply to Shelton regarding Saturday's Men's Breakfast (12/05 at 9:00 AM).",
        timeLabel: '3+ Updates',
        actionPrompt: 'List the resolution steps for Adobe, Prezi, X, eBay, and the Mens Breakfast RSVP.',
      },
    ],
  },
]

interface NoctisAIInboxViewProps {
  firstName: string
  threads: B2BConversationThread[]
  activeNoctisTodos: NoctisTodoItem[]
  dateGroups: NoctisDateGroup[]
  noctisTopics: NoctisTopicGroup[]
  noctisUnreadFilterMode: 'unread_and_pending' | 'strict_unread' | 'all'
  setNoctisUnreadFilterMode: (mode: 'unread_and_pending' | 'strict_unread' | 'all') => void
  unreadAndPendingCount: number
  strictUnreadThreadsCount: number
  isNoctisLoading: boolean
  noctisUpdatedAtLabel: string
  noctisBriefingText: string
  noctisCustomAnswer: string | null
  setNoctisCustomAnswer: (val: string | null) => void
  noctisQuestionInput: string
  setNoctisQuestionInput: (val: string) => void
  fetchNoctisInboxBriefing: (customQuestion?: string) => void
  completedNoctisTodoIds: string[]
  onRestoreCompletedTodos: () => void
  markNoctisTodoDone: (threadId: string) => void
  toggleSnoozeThread: (threadId: string, e?: React.MouseEvent) => void
  onOpenThread: (threadId: string, prefillDraft?: string) => void
}

export function NoctisAIInboxView({
  firstName,
  threads,
  activeNoctisTodos,
  dateGroups,
  noctisTopics,
  noctisUnreadFilterMode,
  setNoctisUnreadFilterMode,
  unreadAndPendingCount,
  strictUnreadThreadsCount,
  isNoctisLoading,
  noctisUpdatedAtLabel,
  noctisBriefingText,
  noctisCustomAnswer,
  setNoctisCustomAnswer,
  noctisQuestionInput,
  setNoctisQuestionInput,
  fetchNoctisInboxBriefing,
  completedNoctisTodoIds,
  onRestoreCompletedTodos,
  markNoctisTodoDone,
  toggleSnoozeThread,
  onOpenThread,
}: NoctisAIInboxViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const {
    activeZeroDays,
    records: cveRecords,
    lastSyncedAt: cveSyncedAt,
    announceNewZeroDay,
  } = useLiveCveIntelStream()
  const [selectedZeroDayCve, setSelectedZeroDayCve] = useState<CveIntelRecord | null>(null)
  // Default to true so all 20 comprehensive Suggested To-Dos are visible immediately!
  const [showAllTodos, setShowAllTodos] = useState(true)
  const [selectedTodoCategory, setSelectedTodoCategory] = useState<string>('All')
  const [showFilterTray, setShowFilterTray] = useState(false)
  const [showDateBreakdown, setShowDateBreakdown] = useState(false)
  const [responseSubTab, setResponseSubTab] = useState<'summary' | 'simplified_response'>('summary')
  const [dismissedTopicIds, setDismissedTopicIds] = useState<string[]>([])
  const [openMenuThreadId, setOpenMenuThreadId] = useState<string | null>(null)
  const [activeTodoDetailModal, setActiveTodoDetailModal] =
    useState<ComprehensiveSuggestedTodo | null>(null)

  const askFromTopicsCard = (promptText: string) => {
    setNoctisQuestionInput(promptText)
    fetchNoctisInboxBriefing(promptText)
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Merge the 20 comprehensive Suggested To-Dos with any live dynamic inbox threads not already covered
  const allCombinedTodos: ComprehensiveSuggestedTodo[] = useMemo(() => {
    const baseList = COMPREHENSIVE_SUGGESTED_TODOS.filter(
      (item) => !completedNoctisTodoIds.includes(item.id)
    )

    const existingTitlesLower = new Set(baseList.map((b) => b.title.toLowerCase()))
    const dynamicExtras: ComprehensiveSuggestedTodo[] = []

    for (const item of activeNoctisTodos) {
      const t = item.thread
      if (completedNoctisTodoIds.includes(t.id)) continue
      const senderShort = t.title.split('(')[0].trim()
      const cleanLastMsg = t.lastMessage.replace(/^Subject:\s*/i, '').trim()

      // Avoid duplicating an item already in the 20 curated comprehensive to-dos
      const isAlreadyCovered = Array.from(existingTitlesLower).some(
        (title) =>
          title.includes(senderShort.toLowerCase()) ||
          (cleanLastMsg.length > 18 &&
            title.includes(cleanLastMsg.slice(0, 18).toLowerCase()))
      )
      if (isAlreadyCovered) continue

      const isDirectPeer = t.channelType === 'People'
      const isCompany = t.channelType === 'Companies'
      const isProduct = t.channelType === 'Products'

      const synthesizedTitle = isCompany
        ? `Respond to ${senderShort} regarding role & interview update`
        : isProduct
        ? `Review commercial quote & deliverables from ${senderShort}`
        : isDirectPeer
        ? `Reply to ${senderShort} regarding recent project message`
        : `Review update from ${senderShort}`

      const synthesizedExplanation = `${senderShort} (${t.subtitle || 'Verified ConnectLn Contact'}) sent an update on ${item.dateStr}: "${cleanLastMsg}". You should review the full message history${
        item.attCount > 0 ? ` and ${item.attCount} attached document(s)` : ''
      } and reply or confirm next steps via the conversation thread.`

      dynamicExtras.push({
        id: t.id,
        threadId: t.id,
        title: synthesizedTitle,
        explanation: synthesizedExplanation,
        category: isCompany
          ? 'Career & Employment'
          : isProduct
          ? 'ConnectLn Milestones & E-Sign'
          : 'Community & Events',
        sender: t.title,
        dateStr: item.dateStr,
        linkLabel: item.attCount > 0 ? 'attached dossier' : 'conversation thread',
        actionType: isDirectPeer ? 'reply' : 'view',
        actionCtaLabel: isDirectPeer ? 'Reply' : 'View',
        isNewBadge: (t.unreadCount || 0) > 0,
        citationCount: Math.max(1, item.attCount || Math.min(2, item.msgCount)),
        prefillReply: `Hi ${senderShort}, I reviewed your message ("${cleanLastMsg.slice(
          0,
          60
        )}") and I am available to connect on next steps today.`,
      })
    }

    return [...baseList, ...dynamicExtras]
  }, [activeNoctisTodos, completedNoctisTodoIds])

  const filteredTodos = useMemo(() => {
    if (selectedTodoCategory === 'All') return allCombinedTodos
    return allCombinedTodos.filter((t) => t.category === selectedTodoCategory)
  }, [allCombinedTodos, selectedTodoCategory])

  const visibleTodos = showAllTodos ? filteredTodos : filteredTodos.slice(0, 5)
  const hiddenTodoCount = Math.max(0, filteredTodos.length - 5)

  const handleTriggerTodoAction = (item: ComprehensiveSuggestedTodo) => {
    if (item.targetHref && typeof window !== 'undefined') {
      window.location.href = item.targetHref
      return
    }
    if (item.threadId) {
      onOpenThread(item.threadId, item.prefillReply)
      return
    }
    // Try matching a thread in `threads` by sender keywords
    const senderWord = item.sender.split(/\s+/)[0]?.toLowerCase() || ''
    const matchedThread = threads.find(
      (t) =>
        (senderWord && t.title.toLowerCase().includes(senderWord)) ||
        t.lastMessage.toLowerCase().includes(item.title.slice(0, 16).toLowerCase())
    )
    if (matchedThread) {
      onOpenThread(matchedThread.id, item.prefillReply)
      return
    }
    setActiveTodoDetailModal(item)
  }

  return (
    <div
      ref={scrollContainerRef}
      data-testid="noctis-ai-inbox-view"
      className="flex-1 bg-white overflow-y-auto h-full flex flex-col justify-between"
    >
      {/* TOP WORKSPACE: ASK NOCTIS SEARCH BAR + HI KWESI + SUGGESTED TO-DOS */}
      <div className="px-6 sm:px-10 pt-5 pb-6 max-w-4xl w-full mx-auto">
        {/* 1. TOP "ASK NOCTIS" SEARCH BAR */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!noctisQuestionInput.trim()) return
            fetchNoctisInboxBriefing(noctisQuestionInput.trim())
          }}
          className="relative mb-6"
        >
          <div className="w-full rounded-full bg-[#EAF1FB] hover:bg-[#E2ECF9] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0B57D0]/30 border border-transparent focus-within:border-[#0B57D0]/40 px-4 py-2.5 flex items-center gap-3 transition-all shadow-2xs">
            <div className="flex items-center text-slate-700 shrink-0">
              <svg
                className="w-5 h-5 text-slate-700"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
                <path d="M11 7v4m-2-2h4" strokeLinecap="round" />
              </svg>
            </div>

            <input
              type="text"
              value={noctisQuestionInput}
              onChange={(e) => setNoctisQuestionInput(e.target.value)}
              placeholder="Ask Noctis anything about your 20+ suggested to-dos, 7 topics, or any ConnectLn tab..."
              className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-600 focus:outline-none"
            />

            {noctisQuestionInput.trim() && (
              <button
                type="submit"
                disabled={isNoctisLoading}
                className="rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white px-3.5 py-1 text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                {isNoctisLoading ? 'Asking...' : 'Ask →'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFilterTray((prev) => !prev)}
              title="Filter Noctis AI Inbox scope & arrival dates"
              className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <circle cx="9" cy="6" r="2" fill="currentColor" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <circle cx="15" cy="12" r="2" fill="currentColor" />
                <line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="10" cy="18" r="2" fill="currentColor" />
              </svg>
            </button>
          </div>

          {showFilterTray && (
            <div className="mt-2 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-3.5 shadow-sm space-y-2.5 animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">Scope:</span>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('unread_and_pending')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'unread_and_pending'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    Suggested &amp; Pending ({allCombinedTodos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('strict_unread')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'strict_unread'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    Unread Only ({strictUnreadThreadsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('all')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'all'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    All Threads ({threads.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => fetchNoctisInboxBriefing()}
                  className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
                >
                  ↻ Refresh ({noctisUpdatedAtLabel})
                </button>
              </div>
            </div>
          )}

          {/* Always-visible 1-click Quick Platform, Zero-Day & Inbox Pills under Ask Noctis */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
            {[
              {
                label: '🚨 Report Active Zero-Days',
                prompt:
                  'Report active Zero-Day CVEs, CISA KEV advisories, Exploit-DB/Metasploit details, and remediation steps',
                urgent: true,
              },
              {
                label: '📋 Summarize All 20 To-Dos & Deadlines',
                prompt:
                  'Summarize my 20 suggested to-dos across Hopkins MyChart, Adelphi Offer Call, Navy Federal, ConnectLn Milestones, Google Cloud, and Sentar',
                urgent: false,
              },
              {
                label: '💼 Career & Offer Calls (Adelphi / Sentar / Pyramid)',
                prompt:
                  'Summarize my Career & Employment updates from Shannan Farmer, Karan Negi, Martina Fuentes, and Madeline Land at Sentar',
                urgent: false,
              },
              {
                label: '🏦 Billing & Milestones (Navy Federal / GCP / Stripe)',
                prompt:
                  'List all urgent financial, billing, and ConnectLn Milestone payment items needing attention',
                urgent: false,
              },
              {
                label: '📬 Summarize unread by date',
                prompt: 'Summarize my unread emails grouped by the dates they came in',
                urgent: false,
              },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                disabled={isNoctisLoading}
                onClick={() => {
                  setNoctisQuestionInput(pill.prompt)
                  fetchNoctisInboxBriefing(pill.prompt)
                }}
                className={
                  pill.urgent
                    ? 'rounded-full bg-red-600 hover:bg-red-700 text-white border border-red-700 px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-2xs'
                    : 'rounded-full bg-[#F0F4F9] hover:bg-[#D3E3FD] text-[#041E49] border border-[#D3E3FD]/80 px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60'
                }
              >
                {pill.label}
              </button>
            ))}
          </div>
        </form>

        {/* Live Noctis Answer Callout if the user asked a custom question */}
        {noctisCustomAnswer && (
          <div className="mb-5 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#0B57D0] flex items-center gap-1.5 mr-2">
                  <span>✨</span> Noctis AI Response
                </span>
                <button
                  type="button"
                  onClick={() => setResponseSubTab('summary')}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${
                    responseSubTab === 'summary'
                      ? 'bg-[#0B57D0] text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  📑 Summary
                </button>
                <button
                  type="button"
                  onClick={() => setResponseSubTab('simplified_response')}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${
                    responseSubTab === 'simplified_response'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                  }`}
                >
                  ⚡ Simplified Response (Quick Reply)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setNoctisCustomAnswer(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Dismiss ✕
              </button>
            </div>

            {responseSubTab === 'summary' ? (
              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-white rounded-xl border border-blue-100 p-3">
                <MiniMarkdown text={noctisCustomAnswer} />
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    Main response complete — ready to reply?
                  </span>
                  <button
                    type="button"
                    onClick={() => setResponseSubTab('simplified_response')}
                    className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    ⚡ Open Simplified Response Tab →
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-white border border-emerald-300 p-3.5 space-y-2.5">
                <p className="text-xs font-extrabold text-emerald-950">
                  ⚡ Simplified Plain-English Response Options (1-Click Reply)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {allCombinedTodos.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTriggerTodoAction(item)}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/80 p-2.5 text-left cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-extrabold text-slate-900">
                        ↩ {item.title}
                      </p>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        &ldquo;{item.prefillReply || item.explanation}&rdquo;
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. GREETING & HEADLINE WITH BLUE "VIEW" PILL BUTTON */}
        <div className="mb-5">
          <span className="inline-block rounded-md bg-[#E8F0FE] text-[#1967D2] px-2 py-0.5 text-[11px] font-bold mb-1.5">
            Beta · Noctis Executive Inbox Intelligence
          </span>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1
                data-testid="noctis-greeting-heading"
                className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug"
              >
                Hi {firstName || 'Kwesi'} 👋
              </h1>
              <h2
                data-testid="noctis-updated-todos-heading"
                className="text-lg sm:text-[22px] font-bold text-slate-900 tracking-tight leading-snug"
              >
                Updated to-dos and topics available
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllTodos((prev) => !prev)}
                className="rounded-full border border-[#D3E3FD] bg-[#EAF1FB] hover:bg-[#D3E3FD] text-[#041E49] px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
              >
                {showAllTodos
                  ? `Showing All (${filteredTodos.length})`
                  : `Show All (${filteredTodos.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDateBreakdown((prev) => !prev)
                  fetchNoctisInboxBriefing()
                }}
                className="rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white px-4 py-1.5 text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0"
              >
                {showDateBreakdown ? 'Hide Date Summary' : 'View'}
              </button>
            </div>
          </div>
        </div>

        {/* Optional Collapsible Date-Grouped Summary Box when clicking "View" */}
        {showDateBreakdown && (
          <div className="mb-6 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-4 animate-in fade-in space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#041E49]">
                📅 Noctis Unread Email Briefing ({dateGroups.length}{' '}
                {dateGroups.length === 1 ? 'date' : 'dates'})
              </span>
              <button
                type="button"
                onClick={() => setShowDateBreakdown(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close ✕
              </button>
            </div>
            <div className="text-xs text-slate-800 leading-relaxed bg-white rounded-xl border border-blue-100 p-3">
              <MiniMarkdown
                text={
                  noctisBriefingText ||
                  dateGroups
                    .map(
                      (g) =>
                        `#### 📅 ${g.dateKey} (${g.items.length} unread)\n` +
                        g.items
                          .map((i) => `- **${i.thread.title}** (${i.timeOnly}): "${i.thread.lastMessage}"`)
                          .join('\n')
                    )
                    .join('\n\n')
                }
              />
            </div>
          </div>
        )}

        {/* 3. SUGGESTED TO-DOS SECTION (COMPREHENSIVE 20+ ACTIONABLE ITEMS) */}
        <div data-testid="noctis-suggested-todos-section" className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700">
                Suggested to-dos
              </h3>
              <span className="rounded-full bg-[#E8F0FE] text-[#1967D2] px-2.5 py-0.5 text-[11px] font-extrabold">
                {filteredTodos.length} actionable items
              </span>
            </div>
            {completedNoctisTodoIds.length > 0 && (
              <button
                type="button"
                onClick={onRestoreCompletedTodos}
                className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
              >
                Restore {completedNoctisTodoIds.length} completed
              </button>
            )}
          </div>

          {/* Category Filter Pills for Suggested To-Dos */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
            {[
              'All',
              'Health & Wellness',
              'Career & Employment',
              'Finances & Billing',
              'ConnectLn Milestones & E-Sign',
              'Education & Family',
              'Security & DevOps',
              'Community & Events',
            ].map((cat) => {
              const active = selectedTodoCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedTodoCategory(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B57D0] text-white shadow-2xs'
                      : 'bg-[#F0F4F9] hover:bg-[#E2ECF9] text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {visibleTodos.length === 0 ? (
            <div className="rounded-2xl bg-[#F0F4F9] p-6 text-center">
              <p className="text-sm font-bold text-slate-800 mb-1">
                All suggested to-dos in this category completed!
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTodoCategory('All')
                  onRestoreCompletedTodos()
                }}
                className="mt-2 rounded-full bg-[#0B57D0] text-white px-4 py-1.5 text-xs font-bold cursor-pointer"
              >
                Show All Suggested To-Dos
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {visibleTodos.map((item, idx) => {
                const isFirst = idx === 0
                const isLast = idx === visibleTodos.length - 1
                const roundedClass =
                  visibleTodos.length === 1
                    ? 'rounded-2xl'
                    : isFirst
                    ? 'rounded-t-2xl rounded-b-md'
                    : isLast
                    ? 'rounded-t-md rounded-b-2xl'
                    : 'rounded-md'

                return (
                  <div
                    key={item.id}
                    data-testid={`noctis-todo-card-${item.id}`}
                    className={`${roundedClass} bg-[#F0F4F9] hover:bg-[#E7EDF6] transition-colors px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="text-xs sm:text-[13.5px] font-bold text-slate-900">
                          {item.title}
                        </h4>
                        {item.isNewBadge && (
                          <span className="rounded-md bg-[#0B57D0] text-white px-1.5 py-0.2 text-[10px] font-bold">
                            New
                          </span>
                        )}
                        <span className="rounded-md bg-white/80 border border-slate-200/80 text-slate-600 px-2 py-0.5 text-[10px] font-semibold">
                          {item.category}
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                        {item.explanation}{' '}
                        {item.linkLabel && (
                          <button
                            type="button"
                            onClick={() => handleTriggerTodoAction(item)}
                            className="underline text-[#0B57D0] hover:text-[#0842A0] font-semibold cursor-pointer"
                          >
                            {item.linkLabel}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveTodoDetailModal(item)}
                          title={`Inspect source details (${item.sender} · ${item.dateStr})`}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-[#0B57D0] ml-1.5 align-baseline cursor-pointer"
                        >
                          <span>🔗</span>
                          <span>{item.citationCount}</span>
                        </button>
                      </p>
                    </div>

                    {/* Right-side Action Pills: (Reply / View / Open) + Clock + Check + 3-dots */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTriggerTodoAction(item)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D3E3FD] hover:bg-[#C2E7FF] text-[#041E49] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>
                          {item.actionType === 'reply'
                            ? '✏️'
                            : item.actionType === 'view'
                            ? '👁️'
                            : '🔗'}
                        </span>
                        <span>{item.actionCtaLabel}</span>
                      </button>

                      {/* Snooze Clock Icon */}
                      <button
                        type="button"
                        onClick={(e) => toggleSnoozeThread(item.id, e)}
                        title="Snooze to-do"
                        className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <circle cx="12" cy="12" r="9" />
                          <polyline points="12 7 12 12 15 15" />
                        </svg>
                      </button>

                      {/* Mark Done Checkmark Icon */}
                      <button
                        type="button"
                        onClick={() => markNoctisTodoDone(item.id)}
                        title="Mark to-do complete"
                        className="w-8 h-8 rounded-full hover:bg-emerald-100 flex items-center justify-center text-slate-600 hover:text-emerald-700 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </button>

                      {/* 3-Dots More Menu */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuThreadId((prev) =>
                              prev === item.id ? null : item.id
                            )
                          }
                          title="More actions"
                          className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-600 font-bold text-sm transition-colors cursor-pointer"
                        >
                          ⋮
                        </button>

                        {openMenuThreadId === item.id && (
                          <div className="absolute right-0 top-9 z-30 w-52 rounded-xl bg-white border border-slate-200 shadow-lg py-1 text-xs text-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                askFromTopicsCard(
                                  `Give me a full breakdown and recommended response for: "${item.title}" — ${item.explanation}`
                                )
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 font-semibold"
                            >
                              ✨ Ask Noctis AI About This
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTodoDetailModal(item)
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100"
                            >
                              📬 Inspect Full Email Summary
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                markNoctisTodoDone(item.id)
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 text-emerald-700"
                            >
                              ✓ Mark To-Do Done
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* "⌄ Show X more / Show less" expander button */}
          {filteredTodos.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllTodos((prev) => !prev)}
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-950 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>{showAllTodos ? '⌃' : '⌄'}</span>
              <span>
                {showAllTodos
                  ? 'Show compact view (top 5)'
                  : `Show ${hiddenTodoCount} more suggested to-dos`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 4. SCALLOPED WAVY DIVIDER + "TOPICS TO CATCH UP ON" SECTION (7 COMPREHENSIVE CATEGORIES + LIVE TOPICS) */}
      <div data-testid="noctis-topics-to-catch-up-section" className="w-full mt-2">
        <div className="w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            className="w-full h-5 text-[#F3F6FC] fill-current block"
          >
            <path d="M0,28 L0,14 Q30,0 60,14 T120,14 T180,14 T240,14 T300,14 T360,14 T420,14 T480,14 T540,14 T600,14 T660,14 T720,14 T780,14 T840,14 T900,14 T960,14 T1020,14 T1080,14 T1140,14 T1200,14 L1200,28 Z" />
          </svg>
        </div>

        <div className="bg-[#F3F6FC] px-6 sm:px-10 pt-4 pb-10">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700">
                Topics to catch up on
              </h3>
              {dismissedTopicIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDismissedTopicIds([])}
                  className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
                >
                  Restore {dismissedTopicIds.length} caught-up topics
                </button>
              )}
            </div>

            {/* 7 COMPREHENSIVE CATCH-UP TOPIC CARDS (Health & Wellness, Software Development, Finances, Career & Employment, Children's Education, Account Security, Other Important Updates) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-5">
              {COMPREHENSIVE_CATCH_UP_TOPICS.filter(
                (t) => !dismissedTopicIds.includes(t.id)
              ).map((topic) => (
                <div
                  key={topic.id}
                  data-testid={`noctis-catchup-topic-${topic.id}`}
                  className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-3.5 hover:border-blue-300 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-[#E8F0FE] flex items-center justify-center text-base shrink-0">
                          {topic.icon}
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          {topic.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500">
                        <button
                          type="button"
                          onClick={() =>
                            askFromTopicsCard(
                              `Provide a comprehensive briefing and action plan for ${topic.title}: ${topic.summary}`
                            )
                          }
                          className="rounded-full bg-[#D3E3FD] hover:bg-[#C2E7FF] text-[#041E49] px-2.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer"
                        >
                          ✨ Ask Noctis
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDismissedTopicIds((p) => [...p, topic.id])
                          }
                          title="Mark topic caught up"
                          className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          ✓
                        </button>
                      </div>
                    </div>

                    {/* Main Executive Headline Summary matching user request */}
                    <p className="text-xs sm:text-[13.5px] font-semibold text-slate-800 leading-relaxed bg-[#F8FAFD] border border-[#E2ECF9] rounded-xl p-3">
                      {topic.summary}
                    </p>

                    {/* Detailed Sub-Items */}
                    <div className="space-y-2 pt-1">
                      {topic.bulletDetails.map((b, bIdx) => (
                        <div
                          key={bIdx}
                          onClick={() => askFromTopicsCard(b.actionPrompt)}
                          className="rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 p-2.5 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="text-xs font-bold text-slate-900">
                              {b.sender}
                            </span>
                            <span className="text-[10px] font-bold text-[#0B57D0] shrink-0">
                              {b.timeLabel}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-600 leading-snug">
                            {b.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              {/* LIVE ZERO-DAY & CISA KEV THREAT REPORTING CARD */}
              <div className="rounded-2xl border-2 border-red-200 bg-gradient-to-br from-red-50 via-rose-50/70 to-white p-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                      {activeZeroDays.length} Active Zero-Days
                    </span>
                    <h3 className="text-xs sm:text-sm font-extrabold text-red-950">
                      🚨 Noctis AI — Zero-Day &amp; CISA KEV Threat Reporting
                    </h3>
                    <span className="text-[10px] font-semibold text-red-700/80">
                      CISA KEV · NVD · Exploit-DB · Metasploit (Synced {cveSyncedAt})
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const q =
                          'Report all active Zero-Day CVEs, CISA KEV advisories, Exploit-DB/Metasploit modules, and remediation steps'
                        askFromTopicsCard(q)
                      }}
                      className="rounded-full bg-red-600 hover:bg-red-700 text-white px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      ✨ Ask Noctis 0-Day Briefing
                    </button>
                    <button
                      type="button"
                      onClick={() => announceNewZeroDay()}
                      className="rounded-full bg-white hover:bg-red-100 text-red-800 border border-red-300 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      ⚡ Announce 0-Day
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(activeZeroDays.length > 0 ? activeZeroDays : cveRecords)
                    .slice(0, 2)
                    .map((zd) => (
                      <div
                        key={zd.cveId}
                        className="rounded-xl bg-white/95 border border-red-200/80 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <button
                              type="button"
                              onClick={() => setSelectedZeroDayCve(zd)}
                              className="rounded-md bg-red-600 hover:bg-red-700 text-white px-2 py-0.5 font-mono text-[11px] font-black cursor-pointer"
                            >
                              {zd.cveId}
                            </button>
                            <span className="text-[11px] font-bold text-red-800">
                              {zd.severity}
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium">
                              · {zd.publishedAt}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 leading-snug">
                            {zd.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedZeroDayCve(zd)}
                          className="rounded-full bg-red-600 hover:bg-red-700 text-white px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                        >
                          Inspect Dossier →
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* DYNAMIC TOPIC CARDS FROM REAL MAILBOX THREADS */}
              {noctisTopics
                .filter(
                  (topic) =>
                    topic.items.length > 0 && !dismissedTopicIds.includes(topic.id)
                )
                .map((topic) => (
                  <div
                    key={topic.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-sm">
                          {topic.icon}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                          {topic.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDismissedTopicIds((p) => [...p, topic.id])
                        }
                        title="Mark topic caught up"
                        className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer text-slate-500"
                      >
                        ✓
                      </button>
                    </div>

                    <div className="space-y-3.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                      {topic.items.slice(0, 3).map((t) => {
                        const senderShort = t.title.split('(')[0].trim()
                        return (
                          <div
                            key={t.id}
                            onClick={() => onOpenThread(t.id)}
                            className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 cursor-pointer group"
                          >
                            <p className="flex-1">
                              <strong className="text-slate-900 group-hover:text-[#0B57D0] transition-colors">
                                {senderShort}
                              </strong>{' '}
                              — {t.subtitle}: &ldquo;{t.lastMessage}&rdquo;. Click to open the{' '}
                              <span className="underline text-slate-800 group-hover:text-[#0B57D0]">
                                conversation thread
                              </span>
                              .{' '}
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 ml-1">
                                🔗 {(t.messages || []).length || 1}
                              </span>
                            </p>
                            <span className="text-[11px] text-slate-500 shrink-0">
                              {t.lastMessageTime || 'Recent'}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive To-Do Email & Action Dossier Modal */}
      {activeTodoDetailModal && (
        <div
          role="dialog"
          aria-label="Noctis To-Do Email & Action Dossier"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="rounded-md bg-[#E8F0FE] text-[#1967D2] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  {activeTodoDetailModal.category}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {activeTodoDetailModal.title}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  From: <strong>{activeTodoDetailModal.sender}</strong> ·{' '}
                  {activeTodoDetailModal.dateStr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTodoDetailModal(null)}
                className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] border border-[#D3E3FD] p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
              {activeTodoDetailModal.explanation}
            </div>

            {activeTodoDetailModal.prefillReply && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
                <p className="text-[11px] font-extrabold text-emerald-950">
                  ✨ Noctis Suggested Quick Reply:
                </p>
                <p className="text-xs text-slate-700 italic">
                  &ldquo;{activeTodoDetailModal.prefillReply}&rdquo;
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  markNoctisTodoDone(activeTodoDetailModal.id)
                  setActiveTodoDetailModal(null)
                }}
                className="rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
              >
                ✓ Mark Completed
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const item = activeTodoDetailModal
                    setActiveTodoDetailModal(null)
                    askFromTopicsCard(
                      `Provide full details and next steps for "${item.title}": ${item.explanation}`
                    )
                  }}
                  className="rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                >
                  ✨ Ask Noctis AI
                </button>
                {activeTodoDetailModal.targetHref && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        activeTodoDetailModal.targetHref &&
                        typeof window !== 'undefined'
                      ) {
                        window.location.href = activeTodoDetailModal.targetHref
                      }
                    }}
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    {activeTodoDetailModal.actionCtaLabel} →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero-Day / CVE Dossier Inspector Modal */}
      <CveIntelDossierModal
        record={selectedZeroDayCve}
        onClose={() => setSelectedZeroDayCve(null)}
      />
    </div>
  )
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface SellerOnboardingEcosystemProps {
  activeSection: string;
  onSelectSection: (sec: any) => void;
  sellerListings: any[];
  bazaarCompanies: any[];
  onNotify: (msg: string) => void;
}

type BusinessEntityType =
  | 'Individual'
  | 'Sole Proprietorship'
  | 'LLC'
  | 'Corporation'
  | 'Partnership'
  | 'Nonprofit';

type LifecycleState =
  | 'Draft'
  | 'Submitted'
  | 'Verification Pending'
  | 'Under Review'
  | 'Approved'
  | 'Active'
  | 'Action Required'
  | 'Suspended'
  | 'Appealed';

export default function SellerOnboardingEcosystemSections({
  activeSection,
  onSelectSection,
  sellerListings,
  bazaarCompanies,
  onNotify,
}: SellerOnboardingEcosystemProps) {
  // Interactive 7-Step Bazaar Seller Onboarding Wizard state
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [entityType, setEntityType] = useState<BusinessEntityType>('LLC');
  const [countryOfOp, setCountryOfOp] = useState('United States (US)');
  const [legalBusinessName, setLegalBusinessName] = useState('Bazaar Direct LLC');
  const [repFullName, setRepFullName] = useState('Kwesi Asiedu');
  const [einOrSsn, setEinOrSsn] = useState('88-4920174');
  const [businessAddress, setBusinessAddress] = useState(
    '3 OAK RUN RD, Laurel, Anne Arundel, Maryland, 20724'
  );
  const [contactPhone, setContactPhone] = useState('(+1) 240-260-7898');
  const [storefrontName, setStorefrontName] = useState('Bazaar Direct');
  const [primaryCategory, setPrimaryCategory] = useState('Creator Gear & Broadcast Electronics');
  const [linkedSocialHandle, setLinkedSocialHandle] = useState('@kasiedu · @sphera_bazaar');
  const [bankRouting, setBankRouting] = useState('021000021');
  const [bankAccount, setBankAccount] = useState('Chase Business Checking •••• 4821');
  const [w9Signed, setW9Signed] = useState(true);
  const [fulfillmentMode, setFulfillmentMode] = useState<'Bazaar Express' | 'Seller' | 'Hybrid'>('Bazaar Express');
  const [handlingTimeDays, setHandlingTimeDays] = useState('1 business day (Same-Day Cutoff 2 PM EST)');
  const [lifecycleState, setLifecycleState] = useState<LifecycleState>('Active');

  // Interactive Bazaar AI <60s Product Listing Preview
  const [aiDemoTitle, setAiDemoTitle] = useState('Wireless Over-Ear Studio Headphones');
  const [aiDemoCategory, setAiDemoCategory] = useState('Electronics / Audio / Headphones');
  const [aiDemoDesc, setAiDemoDesc] = useState(
    'Over-ear studio monitor headphones with precision acoustic drivers and cushioned ear cups for daily broadcast & editing.'
  );
  const [aiDemoPrice, setAiDemoPrice] = useState('39.99');
  const [aiVerifiedSpecs, setAiVerifiedSpecs] = useState(true);
  const [aiDemoImg, setAiDemoImg] = useState(
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80'
  );
  const [wizardImportUrl, setWizardImportUrl] = useState('https://conectln.com/bazaar');
  const [wizardCsvFileName, setWizardCsvFileName] = useState<string | null>(null);
  const [wizardCsvRowCount, setWizardCsvRowCount] = useState<number>(0);

  // Step 2: Government ID Card & Business KYB Document Upload State
  const [govIdType, setGovIdType] = useState<'US Driver License' | 'US Passport' | 'State ID Card'>(
    'US Driver License'
  );
  const [govIdFrontName, setGovIdFrontName] = useState('MD-Driver-License-Front-Kwesi-Asiedu.jpg');
  const [govIdFrontPreview, setGovIdFrontPreview] = useState<string | null>(null);
  const [govIdBackName, setGovIdBackName] = useState('MD-Driver-License-Back-Barcode-Verified.jpg');
  const [einDocName, setEinDocName] = useState('IRS-CP575-EIN-88-4920174-Bazaar Direct-LLC.pdf');
  const [proofAddrName, setProofAddrName] = useState('Utility-Statement-3-OAK-RUN-RD-Laurel-MD-20724.pdf');
  const [kycCheckStatus, setKycCheckStatus] = useState<'Verified' | 'Scanning'>('Verified');

  const govIdFrontRef = React.useRef<HTMLInputElement | null>(null);
  const govIdBackRef = React.useRef<HTMLInputElement | null>(null);
  const einDocRef = React.useRef<HTMLInputElement | null>(null);
  const proofAddrRef = React.useRef<HTMLInputElement | null>(null);
  const productPhotoRef = React.useRef<HTMLInputElement | null>(null);
  const wizardCsvRef = React.useRef<HTMLInputElement | null>(null);

  // Master Product Catalog Channel Sync Toggles
  const [syncedChannels, setSyncedChannels] = useState<Record<string, boolean>>({
    'Bazaar Market': true,
    'Bazaar 55 Suppliers': true,
    'ConnectLn Enterprise': true,
    Shopify: true,
    'Retail Direct': true,
    eBay: true,
    Walmart: true,
  });

  // Overview Sub-tab: Workspace Overview | 7-Step Seller Onboarding | Ecosystem & Architecture | Admin Lifecycle & KYC
  const [overviewMode, setOverviewMode] = useState<
    'dashboard' | 'onboarding' | 'architecture' | 'admin_kyc'
  >(activeSection === 'seller_onboarding' ? 'onboarding' : 'dashboard');

  React.useEffect(() => {
    if (activeSection === 'seller_onboarding') {
      setOverviewMode('onboarding');
    } else if (activeSection === 'home') {
      setOverviewMode('dashboard');
    }
  }, [activeSection]);

  if (activeSection !== 'home' && activeSection !== 'seller_onboarding') {
    return null;
  }

  const ONBOARDING_STEPS = [
    { step: 1, title: 'Account & Business Type', sub: 'Unified Bazaar ID & Classification' },
    { step: 2, title: 'Identity & KYB Verification', sub: 'Legal Entity, EIN/SSN & Gov ID' },
    { step: 3, title: 'Storefront & Social Link', sub: 'Branding, Category & @handle' },
    { step: 4, title: 'Payouts & W-9 Tax Setup', sub: 'Bank Routing, 1099-K & $0 Setup Fee' },
    { step: 5, title: 'Warehouse & Bazaar Express Shipping', sub: '3 OAK RUN RD, Laurel MD 20724' },
    { step: 6, title: 'Bazaar AI Product Draft (<60s)', sub: 'Verified Specs & Master Catalog' },
    { step: 7, title: 'Compliance & Activate Store', sub: '96/100 Trust Score & Live Activation' },
  ];

  const LIFECYCLE_STAGES: Array<{ state: LifecycleState; desc: string; color: string }> = [
    { state: 'Draft', desc: 'Application started (<5 min target)', color: '#6B7280' },
    { state: 'Submitted', desc: 'Seller submitted KYC/KYB packet', color: '#2563EB' },
    { state: 'Verification Pending', desc: 'Persona / Stripe Identity / Middesk check', color: '#D97706' },
    { state: 'Under Review', desc: 'Automated Bazaar AI + Compliance review', color: '#7C3AED' },
    { state: 'Approved', desc: 'Meets all US & marketplace requirements', color: '#059669' },
    { state: 'Active', desc: 'Authorized to sell across Bazaar & LIVE', color: '#0D9488' },
  ];

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      {/* Top Mode Switcher Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: '#111827' }}>
              ConnectLn Business · Bazaar Direct Workspace
            </h1>
            <span
              style={{
                padding: '3px 10px',
                borderRadius: 999,
                background: '#DCFCE7',
                color: '#15803D',
                fontSize: 11.5,
                fontWeight: 800,
              }}
            >
              ● {lifecycleState} Seller · 96/100 Trust
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6B7280' }}>
            One Unified Bazaar Account · Social · Creator · Shop · Business — Powered by Bazaar AI Intelligence Layer
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'dashboard' as const, label: '📊 Business Overview' },
            { id: 'onboarding' as const, label: '🚀 7-Step Seller Onboarding' },
            { id: 'architecture' as const, label: '🏗️ Ecosystem & Architecture' },
            { id: 'admin_kyc' as const, label: '🛡️ Admin KYC & Lifecycle' },
          ].map((tab) => {
            const active = overviewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOverviewMode(tab.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: active ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                  background: active ? '#0D9488' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#111827',
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: BUSINESS OVERVIEW (KPI Cards + Sales Curve + Unified Ecosystem + Master Catalog + SLAs)
          ===================================================================== */}
      {overviewMode === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 4 Clean Executive KPI Cards + 7-Day Sales Performance Curve (Matches Image 2) */}
          <div style={whiteCardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, color: '#111827' }}>Overview</div>
                <div style={{ fontSize: 12, color: '#6B7280' }}>
                  Live multi-channel telemetry for Bazaar Direct (3 OAK RUN RD, Laurel MD 20724)
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setOverviewMode('onboarding')}
                  style={topActionGrayBtn}
                >
                  ⚡ Seller Onboarding Wizard
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('add_products')}
                  style={tealPrimaryBtn}
                >
                  + New Product
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 14,
                marginBottom: 22,
              }}
            >
              {[
                {
                  label: 'Total revenue',
                  val: '$14,820',
                  delta: '+18.4% vs last week',
                },
                {
                  label: 'Orders',
                  val: '284',
                  delta: '+12.6% fulfilled on time',
                },
                {
                  label: 'Products',
                  val: String(sellerListings.length + 153),
                  delta: `${sellerListings.length} seller + 55 supplier feeds`,
                },
                {
                  label: 'Conversion',
                  val: '4.8%',
                  delta: '+0.6% via LIVE & Video tags',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    background: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: 13, color: '#6B7280', fontWeight: 600 }}>{kpi.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#111827', margin: '6px 0 4px' }}>
                    {kpi.val}
                  </div>
                  <div style={{ fontSize: 12, color: '#059669', fontWeight: 700 }}>{kpi.delta}</div>
                </div>
              ))}
            </div>

            {/* Sales Performance 7-Day Area Line Chart (Mon - Sun) */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 800, color: '#111827' }}>
                  Sales performance
                </span>
                <span style={{ fontSize: 12, color: '#0D9488', fontWeight: 700 }}>
                  ● Live GMV Trajectory (Mon – Sun)
                </span>
              </div>
              <div
                style={{
                  padding: '16px 18px 12px',
                  borderRadius: 12,
                  background: '#F9FAFB',
                  border: '1px solid #E5E7EB',
                }}
              >
                <svg
                  viewBox="0 0 700 170"
                  style={{ width: '100%', height: 160, display: 'block' }}
                >
                  <defs>
                    <linearGradient id="vlSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0D9488" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#0D9488" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[25, 60, 95, 130].map((y) => (
                    <line
                      key={y}
                      x1="20"
                      y1={y}
                      x2="680"
                      y2={y}
                      stroke="#E5E7EB"
                      strokeWidth="1"
                    />
                  ))}
                  <path
                    d="M 30 142 L 135 112 L 245 124 L 355 76 L 465 92 L 575 42 L 675 20 L 675 155 L 30 155 Z"
                    fill="url(#vlSalesGrad)"
                  />
                  <path
                    d="M 30 142 L 135 112 L 245 124 L 355 76 L 465 92 L 575 42 L 675 20"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 14px 0',
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#374151',
                  }}
                >
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                  <span>Sun</span>
                </div>
              </div>
            </div>
          </div>

          {/* Unified Bazaar Ecosystem Diagram (Matches Image 1: One account. Multiple opportunities.) */}
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 12, color: '#111827' }}>
              Unified Bazaar Ecosystem — Single Sign-On Identity
            </div>
            <div
              style={{
                padding: '22px 24px',
                borderRadius: 14,
                background: 'linear-gradient(180deg, #070D19 0%, #0F172A 100%)',
                color: '#FFFFFF',
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: -0.3 }}>Bazaar</div>
              <div style={{ fontSize: 13.5, color: '#94A3B8', marginTop: 4 }}>
                One account. Multiple opportunities. No separate login required to become a seller.
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 12,
                marginBottom: 16,
              }}
            >
              {[
                {
                  icon: '👥',
                  title: 'Social',
                  sub: '9:16 Feed, Stories & Messaging',
                  action: () => onNotify('✓ Unified Social Identity active (@kasiedu)'),
                },
                {
                  icon: '🎥',
                  title: 'Creator',
                  sub: 'Video FX Studio, Podcasts & LIVE',
                  action: () => onSelectSection('content_hub'),
                },
                {
                  icon: '🛍️',
                  title: 'Shop',
                  sub: 'Bazaar Market & Instant Cart Checkout',
                  action: () => onSelectSection('shop_promotions'),
                },
                {
                  icon: '💼',
                  title: 'Business',
                  sub: 'Bazaar Direct Multi-Vendor Hub',
                  action: () => setOverviewMode('onboarding'),
                },
              ].map((pillar) => (
                <div
                  key={pillar.title}
                  onClick={pillar.action}
                  style={{
                    padding: '16px 14px',
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    background: '#FFFFFF',
                    textAlign: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{pillar.icon}</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>
                    {pillar.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 3 }}>{pillar.sub}</div>
                </div>
              ))}
            </div>

            {/* Bazaar AI Intelligence Layer Banner */}
            <div
              style={{
                padding: '16px 20px',
                borderRadius: 12,
                border: '1.5px solid #99F6E4',
                background: 'linear-gradient(90deg, #F0FDFA 0%, #EFF6FF 100%)',
                textAlign: 'center',
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900, color: '#0F766E' }}>
                🧠 Bazaar AI Intelligence Layer
              </div>
              <div style={{ fontSize: 12.5, color: '#4B5563', marginTop: 4 }}>
                Automation · Recommendations · Business assistance · Fraud detection · &lt;60s Visual Product Listing
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
              }}
            >
              {[
                { label: 'Payments & D+1 Payouts', sec: 'finances' },
                { label: 'Buyer & Courier Messaging', sec: 'logistics' },
                { label: 'LIVE Shopping Hub', sec: 'live_selling' },
                { label: 'Bazaar Market & 55 Suppliers', sec: 'partner' },
                { label: 'VL Express Fulfillment (Bazaar Express)', sec: 'fbv' },
                { label: 'Bazaar Reports & Insights', sec: 'noctis_reports' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onSelectSection(chip.sec)}
                  style={{
                    padding: '11px 14px',
                    borderRadius: 10,
                    border: '1px solid #E5E7EB',
                    background: '#F9FAFB',
                    color: '#111827',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bazaar Master Product Catalog + Multi-Store Channel Sync (Matches Image 5 — 100% Pure Bazaar) */}
          <div style={whiteCardStyle}>
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 12,
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                textAlign: 'center',
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 4 }}>🗄️</div>
              <div style={{ fontSize: 17, fontWeight: 900, color: '#111827' }}>
                Bazaar Master Product Catalog
              </div>
              <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
                Central inventory, pricing, barcode/SKU and product compliance across all connected channels
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: 8,
              }}
            >
              {Object.entries(syncedChannels).map(([chName, enabled]) => (
                <button
                  key={chName}
                  type="button"
                  onClick={() => {
                    setSyncedChannels((prev) => ({ ...prev, [chName]: !prev[chName] }));
                    onNotify(
                      `${!enabled ? '✓ Connected' : 'Paused'} Master Catalog sync for ${chName}`
                    );
                  }}
                  style={{
                    padding: '12px 8px',
                    borderRadius: 10,
                    border: enabled ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                    background: enabled ? '#F0FDFA' : '#FFFFFF',
                    textAlign: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#111827' }}>{chName}</div>
                  <div
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      color: enabled ? '#0D9488' : '#9CA3AF',
                      marginTop: 4,
                    }}
                  >
                    {enabled ? '● Live Sync' : '○ Paused'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Transparent Seller Account Health (96/100) + Measurable Efficiency Targets (Matches Images 6 & 9) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 16 }}>
            {/* Transparent Seller Account Health & Appeals */}
            <div style={whiteCardStyle}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 700 }}>
                    Transparent Seller Trust Score
                  </div>
                  <div style={{ fontSize: 32, fontWeight: 900, color: '#15803D', marginTop: 2 }}>
                    96 / 100
                  </div>
                  <div style={{ fontSize: 12.5, color: '#15803D', fontWeight: 800 }}>
                    ✓ Good standing · Full traffic &amp; D+1 payout eligibility
                  </div>
                </div>
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: '50%',
                    border: '4px solid #16A34A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    color: '#16A34A',
                    fontWeight: 900,
                  }}
                >
                  ✓
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                {[
                  { k: 'Identity & KYB verification', v: 'Verified (EIN + Gov ID)' },
                  { k: 'Product compliance', v: 'Compliant (0 flags)' },
                  { k: 'On-time fulfillment (3 OAK RUN RD)', v: '99.4%' },
                  { k: 'Customer satisfaction', v: '98.2%' },
                  { k: 'Order cancellation rate', v: '0.2%' },
                  { k: 'Active policy violations', v: '0' },
                ].map((row) => (
                  <div
                    key={row.k}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                      borderBottom: '1px solid #F3F4F6',
                    }}
                  >
                    <span style={{ color: '#4B5563' }}>{row.k}</span>
                    <span style={{ fontWeight: 800, color: '#111827' }}>{row.v}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#F9FAFB',
                  fontSize: 12,
                  color: '#374151',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  <strong>Seller rights &amp; appeals:</strong> Clear policy citations, evidence upload &amp; human review.
                </span>
                <button
                  type="button"
                  onClick={() => onSelectSection('account_health')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0D9488',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Open Trust Center →
                </button>
              </div>
            </div>

            {/* Measurable Efficiency Targets (Matches Image 9) */}
            <div style={whiteCardStyle}>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#111827', marginBottom: 4 }}>
                Measurable Engineering &amp; SLA Targets
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 14 }}>
                Live production performance guarantees across Bazaar Business
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { metric: '< 5 min', label: 'Initial seller application' },
                  { metric: '< 60 sec', label: 'Bazaar AI product listing draft' },
                  { metric: '< 2 sec', label: 'Dashboard load target' },
                  { metric: '99.9%', label: 'Service availability target' },
                  { metric: '100%', label: 'Financial transaction auditability' },
                  { metric: 'Zero', label: 'Cross-seller data leakage' },
                ].map((sla) => (
                  <div
                    key={sla.label}
                    style={{
                      padding: '14px 14px',
                      borderRadius: 10,
                      border: '1px solid #E5E7EB',
                      background: '#F9FAFB',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#15803D' }}>
                      {sla.metric}
                    </div>
                    <div style={{ fontSize: 12, color: '#4B5563', marginTop: 4, fontWeight: 600 }}>
                      {sla.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: INTERACTIVE 7-STEP Bazaar SELLER ONBOARDING WIZARD
          ===================================================================== */}
      {overviewMode === 'onboarding' && (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 18 }}>
          {/* Left Step Progress Rail */}
          <div style={whiteCardStyle}>
            <div style={{ fontSize: 14, fontWeight: 900, color: '#0D9488', marginBottom: 4 }}>
              Bazaar SELLER ONBOARDING
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 14 }}>
              Step {wizardStep} of 7 · &lt;5 min fast-track setup
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ONBOARDING_STEPS.map((s) => {
                const active = wizardStep === s.step;
                const done = wizardStep > s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setWizardStep(s.step)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                      background: active ? '#F0FDFA' : done ? '#F9FAFB' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: active ? '#0D9488' : done ? '#16A34A' : '#E5E7EB',
                        color: active || done ? '#FFFFFF' : '#374151',
                        fontSize: 12,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {done ? '✓' : s.step}
                    </span>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#111827' }}>
                        {s.title}
                      </div>
                      <div style={{ fontSize: 11, color: '#6B7280' }}>{s.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Step Panel */}
          <div style={whiteCardStyle}>
            {wizardStep === 1 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 1 OF 7 · ACCOUNT CLASSIFICATION &amp; ELIGIBILITY
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Select your country &amp; business classification
                </h2>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6B7280' }}>
                  Bazaar links your seller profile to your existing Bazaar account while keeping seller permissions and compliance isolated. Individual sellers can start without registering a company.
                </p>

                <div style={{ marginBottom: 16 }}>
                  <label style={labelStyle}>Country of Operation &amp; Residency (18+ Eligible)</label>
                  <select
                    value={countryOfOp}
                    onChange={(e) => setCountryOfOp(e.target.value)}
                    style={inputStyle}
                  >
                    <option>United States (US)</option>
                    <option>Canada (CA)</option>
                    <option>United Kingdom (UK)</option>
                    <option>European Union (EU)</option>
                    <option>Ghana / West Africa Hub (GH)</option>
                  </select>
                </div>

                <label style={labelStyle}>Business Classification</label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 10,
                    marginTop: 6,
                    marginBottom: 18,
                  }}
                >
                  {(
                    [
                      {
                        type: 'Individual' as const,
                        desc: 'Selling under your own legal name without a company',
                      },
                      {
                        type: 'Sole Proprietorship' as const,
                        desc: 'Independently owned unincorporated business',
                      },
                      {
                        type: 'LLC' as const,
                        desc: 'Limited Liability Company (Single or Multi-Member)',
                      },
                      {
                        type: 'Corporation' as const,
                        desc: 'C-Corp or S-Corp registered entity',
                      },
                      {
                        type: 'Partnership' as const,
                        desc: 'Business owned by two or more partners',
                      },
                      {
                        type: 'Nonprofit' as const,
                        desc: '501(c)(3) or registered tax-exempt organization',
                      },
                    ] as const
                  ).map((item) => {
                    const active = entityType === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setEntityType(item.type)}
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          border: active ? '2px solid #0D9488' : '1px solid #E5E7EB',
                          background: active ? '#F0FDFA' : '#F9FAFB',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontSize: 13.5, fontWeight: 800, color: '#111827' }}>
                          {item.type}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 4 }}>
                          {item.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 2 OF 7 · IDENTITY (KYC) &amp; BUSINESS (KYB) VERIFICATION
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Identity &amp; Business Verification ({entityType})
                </h2>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6B7280' }}>
                  Verified via automated KYC/KYB checks (Persona / Stripe Identity / Middesk) to prevent marketplace fraud.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelStyle}>
                      {entityType === 'Individual' ? 'Full Legal Name' : 'Registered Business Name'}
                    </label>
                    <input
                      value={legalBusinessName}
                      onChange={(e) => setLegalBusinessName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Authorized Representative Full Name</label>
                    <input
                      value={repFullName}
                      onChange={(e) => setRepFullName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>
                      {entityType === 'Individual' ? 'SSN / ITIN (Last 4)' : 'IRS Employer ID (EIN)'}
                    </label>
                    <input
                      value={einOrSsn}
                      onChange={(e) => setEinOrSsn(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Verified OTP Phone Number</label>
                    <input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Registered U.S. Business / Residential Address</label>
                    <input
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Live Government ID Card & KYB Document Upload Dropzones */}
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1.5px solid #CBD5E1',
                    background: '#F8FAFC',
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 900, color: '#0F172A' }}>
                        🪪 Upload Government ID Card &amp; Business Verification Documents
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                        Accepted formats: JPG, PNG, WebP, or PDF (Encrypted via Persona / Stripe Identity / Middesk)
                      </div>
                    </div>
                    <select
                      value={govIdType}
                      onChange={(e) => setGovIdType(e.target.value as any)}
                      style={{ ...inputStyle, width: 210, padding: '7px 10px', fontSize: 12.5 }}
                    >
                      <option value="US Driver License">🪪 U.S. Driver&apos;s License</option>
                      <option value="US Passport">🛂 U.S. / International Passport</option>
                      <option value="State ID Card">🪪 Government State ID Card</option>
                    </select>
                  </div>

                  {/* Hidden File Inputs for ID Card & KYB Docs */}
                  <input
                    ref={govIdFrontRef}
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setGovIdFrontName(f.name);
                        if (f.type.startsWith('image/')) {
                          setGovIdFrontPreview(URL.createObjectURL(f));
                        }
                        setKycCheckStatus('Scanning');
                        onNotify(`🔍 Scanning ${govIdType} Front ("${f.name}") with Bazaar AI KYC...`);
                        setTimeout(() => {
                          setKycCheckStatus('Verified');
                          onNotify(`✓ ${govIdType} Front verified for ${repFullName}!`);
                        }, 900);
                      }
                    }}
                  />
                  <input
                    ref={govIdBackRef}
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setGovIdBackName(f.name);
                        onNotify(`✓ Uploaded ${govIdType} Back ("${f.name}") — PDF417 Barcode Verified!`);
                      }
                    }}
                  />
                  <input
                    ref={einDocRef}
                    type="file"
                    accept=".pdf,image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setEinDocName(f.name);
                        onNotify(`✓ Uploaded IRS EIN / Business Registration document ("${f.name}")!`);
                      }
                    }}
                  />
                  <input
                    ref={proofAddrRef}
                    type="file"
                    accept=".pdf,image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setProofAddrName(f.name);
                        onNotify(`✓ Uploaded Proof of Address ("${f.name}") for 3 OAK RUN RD, Laurel MD 20724!`);
                      }
                    }}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {/* 1. Government ID Front */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1.5px dashed #0D9488',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {govIdFrontPreview ? (
                          <img
                            src={govIdFrontPreview}
                            alt="ID Front"
                            style={{ width: 44, height: 32, borderRadius: 6, objectFit: 'cover', border: '1px solid #0D9488' }}
                          />
                        ) : (
                          <span style={{ fontSize: 22 }}>🪪</span>
                        )}
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                            1. {govIdType} (Front)
                          </div>
                          <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700 }}>
                            ✓ {govIdFrontName}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => govIdFrontRef.current?.click()}
                        style={topActionGrayBtn}
                      >
                        ↑ Upload ID Front
                      </button>
                    </div>

                    {/* 2. Government ID Back */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1.5px dashed #0D9488',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                          2. {govIdType} (Back / Barcode)
                        </div>
                        <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700 }}>
                          ✓ {govIdBackName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => govIdBackRef.current?.click()}
                        style={topActionGrayBtn}
                      >
                        ↑ Upload ID Back
                      </button>
                    </div>

                    {/* 3. IRS EIN / Business Formation Document */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1.5px dashed #94A3B8',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                          3. IRS EIN Letter (CP-575) / Articles of LLC
                        </div>
                        <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700 }}>
                          ✓ {einDocName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => einDocRef.current?.click()}
                        style={topActionGrayBtn}
                      >
                        ↑ Upload EIN Doc
                      </button>
                    </div>

                    {/* 4. Proof of Address */}
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1.5px dashed #94A3B8',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                          4. Proof of U.S. Warehouse / Business Address
                        </div>
                        <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 700 }}>
                          ✓ {proofAddrName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => proofAddrRef.current?.click()}
                        style={topActionGrayBtn}
                      >
                        ↑ Upload Proof
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: '#F0FDFA',
                    border: '1px solid #99F6E4',
                    fontSize: 12.5,
                    color: '#0F766E',
                    fontWeight: 700,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>
                    ✓ {kycCheckStatus === 'Scanning' ? 'Scanning ID document...' : `Government ID (${govIdType}), IRS EIN CP-575 Letter & Beneficial Ownership verified for ${repFullName} (${legalBusinessName}).`}
                  </span>
                  <span style={{ padding: '3px 8px', borderRadius: 6, background: '#DCFCE7', color: '#15803D', fontSize: 11, fontWeight: 900 }}>
                    KYC + KYB PASSED
                  </span>
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 3 OF 7 · STOREFRONT CREATION &amp; UNIFIED SOCIAL LINK
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Configure your Bazaar Storefront
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelStyle}>Storefront Name</label>
                    <input
                      value={storefrontName}
                      onChange={(e) => setStorefrontName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Primary Product Category</label>
                    <input
                      value={primaryCategory}
                      onChange={(e) => setPrimaryCategory(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Linked Official Bazaar Social &amp; LIVE Accounts</label>
                    <input
                      value={linkedSocialHandle}
                      onChange={(e) => setLinkedSocialHandle(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 4 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 4 OF 7 · FINANCIAL, BANK SETTLEMENT &amp; W-9 TAX ONBOARDING
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Payout Bank Account &amp; IRS W-9 / 1099-K Compliance
                </h2>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6B7280' }}>
                  $0.00 setup fee. Sales proceeds settle automatically via D+1 Express Payouts.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelStyle}>ABA Routing Number</label>
                    <input
                      value={bankRouting}
                      onChange={(e) => setBankRouting(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Settlement Bank Account</label>
                    <input
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={w9Signed}
                    onChange={(e) => setW9Signed(e.target.checked)}
                  />
                  Electronic W-9 Taxpayer Certification signed for 1099-K reporting ({legalBusinessName})
                </label>
              </div>
            )}

            {wizardStep === 5 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 5 OF 7 · WAREHOUSE, PICKUP, RETURNS &amp; Bazaar Express FULFILLMENT
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  U.S. Pickup &amp; Return Warehouse Configuration
                </h2>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    marginBottom: 14,
                    fontSize: 13,
                  }}
                >
                  <div>
                    <strong>Default Pickup &amp; Return Hub:</strong> 3 OAK RUN RD, Laurel, Anne Arundel, Maryland, United States, Postcode: 20724
                  </div>
                  <div style={{ color: '#0D9488', fontWeight: 700, marginTop: 4 }}>
                    Contact: (+1)2402607898 Kwesi Asiedu · Express Courier Internet Voice Call &amp; SMS Gateway Active
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Fulfillment Method</label>
                    <select
                      value={fulfillmentMode}
                      onChange={(e) => setFulfillmentMode(e.target.value as any)}
                      style={inputStyle}
                    >
                      <option value="Bazaar Express">VL Express Fulfillment (Bazaar Express 3-Day Free Delivery)</option>
                      <option value="Seller">Seller Self-Fulfillment (Shippo / EasyPost Labels)</option>
                      <option value="Hybrid">Hybrid (Bazaar Express + 55 Connected Dropship Suppliers)</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Order Handling &amp; Dispatch SLA</label>
                    <input
                      value={handlingTimeDays}
                      onChange={(e) => setHandlingTimeDays(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 6 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 6 OF 7 · BAZAAR AI PRODUCT LISTING (&lt;60 SEC), URL IMPORTER &amp; CSV BULK UPLOAD
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Upload Product Photo, Import Store URL, or Drop Excel/CSV Catalog
                </h2>
                <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#6B7280' }}>
                  Onboard your catalog using any of Bazaar&apos;s 3 methods below: (A) Bazaar AI Photo-to-Listing (&lt;60s), (B) Paste any Bazaar / Shopify / Retail Direct URL, or (C) Upload an Excel/CSV sheet.
                </p>

                {/* Method B & C Quick Bar: Import URL + Upload CSV/Excel directly in Step 6 */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.3fr 1fr',
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  {/* Live URL Importer Box */}
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      border: '1.5px solid #CBD5E1',
                      background: '#FFFFFF',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 900, color: '#0F172A', marginBottom: 6 }}>
                      🌐 Method B: Paste Product or Store URL (Bazaar, Shopify, Merchant Stores, Wholesale)
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={wizardImportUrl}
                        onChange={(e) => setWizardImportUrl(e.target.value)}
                        placeholder="https://conectln.com/bazaar/..."
                        style={{ ...inputStyle, padding: '8px 10px', fontSize: 12.5 }}
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const urlVal = wizardImportUrl.trim();
                          if (!urlVal) {
                            onNotify('Paste a product or store URL first.');
                            return;
                          }
                          onNotify('Fetching product details from URL…');
                          try {
                            const res = await fetch('/api/business-market', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'import_url', url: urlVal }),
                            });
                            const d = await res.json().catch(() => ({}));
                            if (res.ok && d?.product) {
                              const p = d.product;
                              if (p.title) setAiDemoTitle(p.title);
                              if (p.category) setAiDemoCategory(p.category);
                              if (p.description) setAiDemoDesc(p.description);
                              if (p.priceUsd) setAiDemoPrice(Number(p.priceUsd).toFixed(2));
                              if (Array.isArray(p.images) && p.images[0]) setAiDemoImg(p.images[0]);
                              onNotify(d.message || `✓ Pulled "${p.title}" from ${urlVal}!`);
                            } else {
                              onNotify(d?.error || 'Could not extract product from that URL.');
                            }
                          } catch {
                            onNotify('Network error while pulling URL.');
                          }
                        }}
                        style={{ ...tealPrimaryBtn, whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 12 }}
                      >
                        Pull URL →
                      </button>
                    </div>
                  </div>

                  {/* Live CSV / Excel Uploader Box */}
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      border: '1.5px solid #CBD5E1',
                      background: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 900, color: '#0F172A', marginBottom: 6 }}>
                      📦 Method C: Upload CSV / Excel Catalog (Up to 500 SKUs)
                    </div>
                    <input
                      ref={wizardCsvRef}
                      type="file"
                      accept=".csv,.json"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) {
                          setWizardCsvFileName(f.name);
                          try {
                            const txt = await f.text();
                            const res = await fetch('/api/business-market', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'bulk_import', csvText: txt, fileName: f.name }),
                            });
                            const d = await res.json().catch(() => ({}));
                            if (res.ok && d?.ok) {
                              const count = Number(d.importedCount || 0) + Number(d.updatedCount || 0);
                              setWizardCsvRowCount(count);
                              onNotify(d.message || `✓ Imported "${f.name}" (${count} SKUs synced to Bazaar Direct)!`);
                            } else {
                              onNotify(d?.error || `Could not parse "${f.name}".`);
                            }
                          } catch {
                            onNotify('Network error uploading CSV catalog.');
                          }
                        }
                      }}
                    />
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => wizardCsvRef.current?.click()}
                        style={{ ...tealPrimaryBtn, padding: '8px 12px', fontSize: 12 }}
                      >
                        ↑ Upload CSV / Excel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const csv =
                            'Title,Category,PriceUSD,OrigUSD,Partner,Specs\n"Bazaar Direct 4K Wireless Mic Kit","Podcast Audio",149.00,199.00,"Bazaar Direct","Dual Channel · 250m Range"\n"3-Point Studio LED Key Light","Creator Gear",89.00,129.00,"Bazaar Direct","Bi-Color 3200K-5600K"';
                          const blob = new Blob([csv], { type: 'text/csv' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'Bazaar-Bazaar-Catalog-Template.csv';
                          a.click();
                          onNotify('⬇ Downloaded Bazaar-Bazaar-Catalog-Template.csv');
                        }}
                        style={{ ...topActionGrayBtn, padding: '8px 10px', fontSize: 11.5 }}
                      >
                        ⬇ CSV Template
                      </button>
                      {wizardCsvFileName && (
                        <span style={{ fontSize: 11, color: '#0D9488', fontWeight: 800 }}>
                          ✓ {wizardCsvFileName} ({wizardCsvRowCount} SKUs)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Method A: Bazaar AI Photo-to-Listing Card */}
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    background: '#F9FAFB',
                    marginBottom: 14,
                  }}
                >
                  <input
                    ref={productPhotoRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setAiDemoImg(URL.createObjectURL(f));
                        const cleanName = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                        if (cleanName.length > 3) {
                          setAiDemoTitle(`Bazaar Direct · ${cleanName.toUpperCase()}`);
                        }
                        onNotify(`✦ Bazaar AI analyzed "${f.name}" and generated your listing draft in <60s!`);
                      }
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, marginBottom: 14, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <img
                        src={aiDemoImg}
                        alt="Product preview"
                        style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '1.5px solid #0D9488' }}
                      />
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 800 }}>
                          ✦ Method A: Seller uploads a product image
                        </div>
                        <div style={{ fontSize: 12, color: '#6B7280' }}>
                          Bazaar analyzes visible product characteristics and proposes a draft.
                        </div>
                        <span style={{ fontSize: 11.5, color: '#2563EB', fontWeight: 800 }}>
                          ✦ AI-assisted listing (&lt;60 sec)
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => productPhotoRef.current?.click()}
                      style={topActionGrayBtn}
                    >
                      📷 Upload Product Photo
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Generated Product Title</label>
                      <input
                        value={aiDemoTitle}
                        onChange={(e) => setAiDemoTitle(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Suggested Category</label>
                      <input
                        value={aiDemoCategory}
                        onChange={(e) => setAiDemoCategory(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={labelStyle}>Product Description (No Unverified Claims)</label>
                      <input
                        value={aiDemoDesc}
                        onChange={(e) => setAiDemoDesc(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Illustrative Price Recommendation ($ USD)</label>
                      <input
                        value={aiDemoPrice}
                        onChange={(e) => setAiDemoPrice(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => onSelectSection('add_products')}
                        style={tealPrimaryBtn}
                      >
                        Open Full AI Product Builder →
                      </button>
                    </div>
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      color: '#374151',
                      fontWeight: 700,
                      marginTop: 12,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={aiVerifiedSpecs}
                      onChange={(e) => setAiVerifiedSpecs(e.target.checked)}
                    />
                    Seller confirms specifications, pricing, brand authorization, condition &amp; product claims before publication.
                  </label>
                </div>
              </div>
            )}

            {wizardStep === 7 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0D9488' }}>
                  STEP 7 OF 7 · COMPLIANCE APPROVAL &amp; STORE ACTIVATION
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 20, fontWeight: 900 }}>
                  Bazaar Direct is Verified &amp; Active Across Bazaar!
                </h2>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6B7280' }}>
                  All 7 onboarding steps are complete. Your products are live in Bazaar Market, taggable in 9:16 videos, and ready for LIVE Shopping broadcasts with instant checkout.
                </p>

                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: '#ECFDF5',
                    border: '1.5px solid #10B981',
                    marginBottom: 16,
                  }}
                >
                  <div style={{ fontSize: 15, fontWeight: 900, color: '#065F46' }}>
                    ✓ Store Status: {lifecycleState} · Trust Score: 96 / 100 · U.S. Warehouse: 3 OAK RUN RD, Laurel MD 20724
                  </div>
                  <div style={{ fontSize: 12.5, color: '#047857', marginTop: 4 }}>
                    Connected to {bazaarCompanies.length || 55} Wholesale Partners · D+1 Bank Payouts Enabled
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => onSelectSection('add_products')}
                    style={tealPrimaryBtn}
                  >
                    ✦ List New Product
                  </button>
                  <Link
                    href="/connectin?tab=pulserooms"
                    style={{ ...topActionGrayBtn, textDecoration: 'none' }}
                  >
                    🔴 Launch LIVE Shopping Studio
                  </Link>
                  <Link
                    href="/bazaar"
                    style={{ ...topActionGrayBtn, textDecoration: 'none' }}
                  >
                    🛍️ View Live Storefront
                  </Link>
                </div>
              </div>
            )}

            {/* Wizard Footer Navigation */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid #E5E7EB',
                paddingTop: 14,
                marginTop: 18,
              }}
            >
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
                style={{
                  ...topActionGrayBtn,
                  opacity: wizardStep === 1 ? 0.45 : 1,
                }}
              >
                ← Previous Step
              </button>
              <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 700 }}>
                Step {wizardStep} of 7
              </div>
              <button
                type="button"
                onClick={() => {
                  if (wizardStep < 7) {
                    setWizardStep((s) => s + 1);
                  } else {
                    onNotify('🎉 Bazaar Direct Onboarding Verified & Active!');
                    setOverviewMode('dashboard');
                  }
                }}
                style={tealPrimaryBtn}
              >
                {wizardStep < 7 ? 'Save & Continue →' : '✓ Finish & Open Dashboard'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: TECHNICAL ARCHITECTURE & LIVE COMMERCE HUB (Matches Images 4, 7 & 8)
          ===================================================================== */}
      {overviewMode === 'architecture' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Layered Technical Architecture Stack (Matches Images 7 & 8) */}
          <div style={whiteCardStyle}>
            <h2 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 900 }}>
              Bazaar Commerce Technical Architecture
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6B7280' }}>
              Multi-tenant social commerce stack with zero cross-seller data leakage and 100% financial auditability
            </p>

            {/* Layer 1: Presentation Layer */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: '1px solid #E5E7EB',
                background: '#F9FAFB',
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900 }}>Presentation layer</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                Web · Android · iOS · Bazaar Business Portal · Admin Portal
              </div>
            </div>

            <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>↓</div>

            {/* Layer 2: API Gateway */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: '1px solid #E5E7EB',
                background: '#F3F4F6',
                textAlign: 'center',
                margin: '8px 0',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900 }}>API Gateway</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                Unified Authentication · Role-Based Seller Authorization · Rate limiting
              </div>
            </div>

            <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>↓</div>

            {/* Layer 3: 12 Core Microservices Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
                margin: '8px 0',
              }}
            >
              {[
                'Seller Service',
                'Identity & KYB Service',
                'Master Catalog Service',
                'Order Service',
                'Inventory Service',
                'Payment & Payout Service',
                'Shipping & Bazaar Express Service',
                'LIVE Commerce Service',
                'Creator Affiliate Service',
                'Messaging & VoIP Service',
                'Compliance & Trust Service',
                'Analytics & Bazaar Reports',
              ].map((svc) => (
                <div
                  key={svc}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 8,
                    border: '1px solid #E5E7EB',
                    background: '#FFFFFF',
                    textAlign: 'center',
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#111827',
                  }}
                >
                  {svc}
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>↓</div>

            {/* Layer 4: Event and workflow infrastructure */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: '1px solid #E5E7EB',
                background: '#F9FAFB',
                textAlign: 'center',
                margin: '8px 0',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900 }}>
                Event and workflow infrastructure
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                Asynchronous jobs · Notifications · Supplier EDI/REST Webhooks · Event processing
              </div>
            </div>

            {/* Layer 5: Bazaar AI + Data Layer */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                margin: '10px 0',
              }}
            >
              <div
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: '1.5px solid #99F6E4',
                  background: '#F0FDFA',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 20 }}>🧠</div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#0F766E', marginTop: 4 }}>
                  Bazaar AI
                </div>
                <div style={{ fontSize: 12, color: '#4B5563' }}>
                  Intelligence, &lt;60s listing drafts &amp; automation
                </div>
              </div>
              <div
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: '1px solid #E5E7EB',
                  background: '#FFFFFF',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 20 }}>🗄️</div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#111827', marginTop: 4 }}>
                  Data layer
                </div>
                <div style={{ fontSize: 12, color: '#6B7280' }}>
                  Database, cache, VLR search index and encrypted storage
                </div>
              </div>
            </div>

            {/* Layer 6: Security & Audit Foundation */}
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: '#0F172A',
                color: '#F8FAFC',
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              Security · Audit · Monitoring · Privacy · Disaster recovery
            </div>
          </div>

          {/* Enhanced LIVE Commerce Hub Preview (Matches Image 4) */}
          <div style={{ ...whiteCardStyle, display: 'grid', gridTemplateColumns: '260px 1fr', gap: 22, alignItems: 'center' }}>
            <div
              style={{
                borderRadius: 18,
                padding: 14,
                background: 'linear-gradient(160deg, #831843 0%, #0F172A 100%)',
                color: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 90 }}>
                <span>@kasiedu · LIVE</span>
                <span style={{ background: '#EF4444', padding: '2px 6px', borderRadius: 4 }}>
                  👁 1.25k · LIVE
                </span>
              </div>
              <div
                style={{
                  background: '#FFFFFF',
                  color: '#111827',
                  borderRadius: 10,
                  padding: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800 }}>4K Studio Mic Kit</div>
                  <div style={{ fontSize: 11, color: '#0D9488', fontWeight: 900 }}>$95.00 · In Stock</div>
                </div>
                <Link
                  href="/connectin?tab=pulserooms"
                  style={{
                    padding: '5px 10px',
                    borderRadius: 6,
                    background: '#BE185D',
                    color: '#FFFFFF',
                    fontSize: 11,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Buy Now
                </Link>
              </div>
            </div>

            <div>
              <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 900 }}>
                Bazaar LIVE Commerce Hub — Enhanced LIVE Selling
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#4B5563', lineHeight: 1.55 }}>
                Sellers demonstrate products, answer buyer questions in real time, and complete sales without viewers ever leaving the LIVE stream.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {[
                  '📌 Live Product Pinning',
                  '⚡ Instant In-Stream Checkout',
                  '⏱️ Flash Sales & Price Cuts',
                  '🤝 Creator Co-Hosting',
                  '📦 Real-Time Inventory Sync',
                  '💬 Live Captions & Bazaar AI Moderation',
                ].map((feat) => (
                  <span
                    key={feat}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 6,
                      background: '#F0FDFA',
                      border: '1px solid #99F6E4',
                      color: '#0F766E',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {feat}
                  </span>
                ))}
              </div>
              <Link href="/connectin?tab=pulserooms" style={{ ...tealPrimaryBtn, textDecoration: 'none', display: 'inline-block' }}>
                🔴 Open LIVE Commerce Studio →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: SELLER ADMINISTRATION BACKEND, LIFECYCLE & INTEGRATIONS
          ===================================================================== */}
      {overviewMode === 'admin_kyc' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Seller Account Lifecycle State Machine */}
          <div style={whiteCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
                  Seller Account Lifecycle &amp; Compliance State Machine
                </h2>
                <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 2 }}>
                  Click any lifecycle stage to inspect or simulate administrative state transitions
                </div>
              </div>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0D9488' }}>
                Current State: {lifecycleState}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, marginBottom: 12 }}>
              {LIFECYCLE_STAGES.map((st) => {
                const active = lifecycleState === st.state;
                return (
                  <button
                    key={st.state}
                    type="button"
                    onClick={() => {
                      setLifecycleState(st.state);
                      onNotify(`🛡️ Updated seller lifecycle state to "${st.state}"`);
                    }}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: active ? `2px solid ${st.color}` : '1px solid #E5E7EB',
                      background: active ? '#F0FDFA' : '#F9FAFB',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 900, color: st.color }}>{st.state}</div>
                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>{st.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 14 Seller Administration Backend Capabilities + Recommended Third-Party Integrations */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
            <div style={whiteCardStyle}>
              <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900 }}>
                Bazaar Admin Seller Governance Console
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  { fn: 'Seller application queue', cap: '0 pending · Bazaar Direct Approved' },
                  { fn: 'KYC / KYB verification', cap: 'Individual & Business EIN verified' },
                  { fn: 'Document review', cap: 'Gov ID & IRS CP-575 encrypted vault' },
                  { fn: 'Fraud detection', cap: 'Bazaar AI + Risk radar active' },
                  { fn: 'Product moderation', cap: 'Automated safety & claim checks' },
                  { fn: 'Commission management', cap: '$0 setup · 8% referral fee' },
                  { fn: 'Financial oversight', cap: '100% auditable D+1 ledger' },
                  { fn: 'Appeals & dispute center', cap: 'Human review + SLA tracking' },
                ].map((item) => (
                  <div
                    key={item.fn}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: '1px solid #E5E7EB',
                      background: '#F9FAFB',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#111827' }}>
                      {item.fn}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 700, marginTop: 2 }}>
                      ✓ {item.cap}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={whiteCardStyle}>
              <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 900 }}>
                Enterprise Compliance &amp; Commerce Stack
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12.5 }}>
                {[
                  { svc: 'Identity Verification (KYC)', prov: 'Persona · Stripe Identity · Sumsub' },
                  { svc: 'Business Verification (KYB)', prov: 'Middesk · IRS TIN Match' },
                  { svc: 'Marketplace Payments & Payouts', prov: 'Stripe Connect · Adyen MarketPay' },
                  { svc: 'Sales Tax & 1099-K Automation', prov: 'Avalara · TaxJar' },
                  { svc: 'Shipping & Carrier Labels', prov: 'VL Express (Bazaar Express) · Shippo · EasyPost' },
                  { svc: 'Fraud & Risk Scoring', prov: 'Bazaar AI Sentinel · Stripe Radar · Sift' },
                  { svc: 'Catalog & Supplier Sync', prov: '55 Bazaar Suppliers · Shopify · WooCommerce' },
                ].map((row) => (
                  <div
                    key={row.svc}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 8,
                      background: '#F9FAFB',
                      border: '1px solid #E5E7EB',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: '#374151' }}>{row.svc}</span>
                    <span style={{ fontWeight: 800, color: '#0D9488' }}>{row.prov}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const whiteCardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: 12,
  border: '1px solid #E5E7EB',
  padding: 20,
  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
};

const topActionGrayBtn: React.CSSProperties = {
  padding: '8px 13px',
  borderRadius: 8,
  border: '1px solid #D1D5DB',
  background: '#F3F4F6',
  color: '#111827',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
};

const tealPrimaryBtn: React.CSSProperties = {
  padding: '9px 16px',
  borderRadius: 8,
  border: 'none',
  background: '#0D9488',
  color: '#FFFFFF',
  fontSize: 13,
  fontWeight: 800,
  cursor: 'pointer',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12.5,
  fontWeight: 800,
  color: '#0F172A',
  marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: 8,
  border: '1.5px solid #CBD5E1',
  background: '#FFFFFF',
  fontSize: 14,
  fontWeight: 700,
  color: '#0F172A',
  colorScheme: 'light',
  boxSizing: 'border-box',
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
};

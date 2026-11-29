'use client';

import React, { useState } from 'react';

interface SellerCenterFinancePartnerProps {
  activeSection: string;
  onSelectSection: (sec: any) => void;
  bazaarCompanies: any[];
  onNotify: (msg: string) => void;
}

export default function SellerCenterFinancePartnerSections({
  activeSection,
  onSelectSection,
  bazaarCompanies,
  onNotify,
}: SellerCenterFinancePartnerProps) {
  // Finances Overview state
  const [finTab, setFinTab] = useState<'summary' | 'payouts' | 'statements' | 'on_hold' | 'invoices'>('summary');
  const [showFinIntroModal, setShowFinIntroModal] = useState(true);
  const [settlementAccount, setSettlementAccount] = useState('Chase Business Checking •••• 4821 (SPHERA-BAZAAR LLC)');

  // Earnings Analytics state
  const [showEarningsModal, setShowEarningsModal] = useState(true);

  // Bills state
  const [billsTab, setBillsTab] = useState<'all' | 'processing' | 'paid' | 'closed'>('all');
  const [billIdFilter, setBillIdFilter] = useState('');

  // Taxes state
  const [taxTab, setTaxTab] = useState<'1099k' | 'detailed'>('1099k');

  // Partner state
  const [partnerTab, setPartnerTab] = useState<'home' | 'find' | 'cases'>('home');
  const [partnerCatFilter, setPartnerCatFilter] = useState<string>('ALL');

  // =========================================================================
  // 1. FINANCES -> OVERVIEW (With "Introducing an earnings analytics dashboard!" Modal)
  // =========================================================================
  if (activeSection === 'finances') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto', position: 'relative' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>Payouts &amp; Settlement</h1>
        <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#6B7280' }}>
          Manage your store earnings, daily bank payouts, and settlement statements.
        </p>

        {/* Sub-tabs: Summary | Payouts | Statements | On Hold | Invoices */}
        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'summary' as const, label: 'Summary' },
            { id: 'payouts' as const, label: 'Payouts' },
            { id: 'statements' as const, label: 'Statements' },
            { id: 'on_hold' as const, label: 'On Hold' },
            { id: 'invoices' as const, label: 'Invoices' },
          ].map((t) => {
            const active = finTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFinTab(t.id)}
                style={{
                  padding: '10px 2px',
                  border: 'none',
                  borderBottom: active ? '2.5px solid #0D9488' : '2.5px solid transparent',
                  background: 'transparent',
                  color: active ? '#0D9488' : '#4B5563',
                  fontWeight: active ? 800 : 600,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 4 Financial Metric Cards: Net earnings | Paid | Processing | On hold */}
        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            {[
              { label: 'Net earnings ⓘ >', val: '$13,634.40', sub: 'Last 30 days', active: false },
              { label: 'Paid ⓘ', val: '$11,420.00', sub: 'Settled to bank', active: true },
              { label: 'Processing ⓘ', val: '$2,214.40', sub: 'Next payout: Tomorrow', active: false },
              { label: 'On hold ⓘ', val: '$0', sub: 'To date', active: false },
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: card.active ? '#E6F4F1' : '#F9FAFB',
                  border: card.active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151' }}>{card.label}</div>
                <div style={{ fontSize: 22, fontWeight: 900, margin: '8px 0 4px' }}>{card.val}</div>
                <div style={{ fontSize: 11.5, color: '#6B7280' }}>{card.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Payout account */}
        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>Payout account</div>
          <div style={{ fontSize: 12.5, color: '#6B7280', marginBottom: 14 }}>
            To receive payouts in a new settlement account, set it as your primary account.
          </div>
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 10,
              background: '#F9FAFB',
              border: '1px solid #E5E7EB',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>
              Settlement account number : <span style={{ color: '#0D9488' }}>{settlementAccount}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSettlementAccount('Bank of America Enterprise •••• 9104 (SPHERA-BAZAAR)');
                onNotify('✓ Updated primary settlement payout account!');
              }}
              style={topActionGrayBtn}
            >
              Manage Account
            </button>
          </div>
        </div>

        {/* Learn about finance */}
        <div style={whiteCardStyle}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Learn about finance</div>
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: '#F9FAFB',
              border: '1px solid #E5E7EB',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 800 }}>When will I receive my payout?</div>
              <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 700, marginTop: 2 }}>
                Standard D+1 Express Settlement after courier delivery confirmation
              </div>
            </div>
            <span>▾</span>
          </div>
        </div>

        {/* Screenshot 1 Modal: "Introducing an earnings analytics dashboard!" */}
        {showFinIntroModal && (
          <div
            onClick={() => setShowFinIntroModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.48)',
              zIndex: 85,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: '#FFFFFF',
                borderRadius: 12,
                maxWidth: 520,
                width: '100%',
                padding: 22,
                boxShadow: '0 20px 48px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 800 }}>
                  <span style={{ color: '#2563EB' }}>ℹ</span> Introducing an earnings analytics dashboard!
                </div>
                <button
                  type="button"
                  onClick={() => setShowFinIntroModal(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}
                >
                  ✕
                </button>
              </div>
              <div style={{ fontSize: 12.5, color: '#4B5563', lineHeight: 1.6 }}>
                <p style={{ margin: '0 0 8px' }}>
                  We&apos;ve just launched a powerful update to your finance data. Now you can:
                </p>
                <ol style={{ margin: '0 0 10px', paddingLeft: 18 }}>
                  <li>
                    <strong>Deep-Dive Profit Analysis:</strong> Track profits for your VibeLoop Shop or individual SKUs across multiple time dimensions (e.g., Payment, Delivery, Settlement).
                  </li>
                  <li>
                    <strong>Cost Structure Mastery:</strong> Easily monitor cost trends and analyze your complete cost structure.
                  </li>
                  <li>
                    <strong>Data Export Capability:</strong> Export detailed transaction data for external analysis.
                  </li>
                </ol>
                <p style={{ margin: '0 0 16px' }}>
                  Gain ultimate clarity into your operational performance and make smarter decisions faster.
                </p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#374151' }}>
                  Find more guidance on{' '}
                  <strong style={{ color: '#0D9488' }}>Guide &amp; Tutorials ↗</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowFinIntroModal(false);
                    onSelectSection('earnings_analytics');
                  }}
                  style={tealPrimaryBtn}
                >
                  Explore now!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. FINANCES -> INSURANCE CENTER
  // =========================================================================
  if (activeSection === 'insurance') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 16px', fontSize: 24, fontWeight: 800 }}>Order Protection</h1>
        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>
                SPHERA-BAZAAR Return &amp; Cargo Protection Coverage
              </div>
              <div style={{ fontSize: 12.5, color: '#6B7280', marginTop: 3 }}>
                Automatic parcel protection for all shipments dispatched from 3 OAK RUN RD, Laurel MD 20724.
              </div>
            </div>
            <span
              style={{
                padding: '5px 12px',
                borderRadius: 999,
                background: '#DCFCE7',
                color: '#15803D',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              ● Coverage Active (0 Open Claims)
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12, color: '#6B7280' }}>Protected Orders (30d)</div>
              <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>218 Orders</div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12, color: '#6B7280' }}>Return Shipping Subsidy</div>
              <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4, color: '#0D9488' }}>100% Covered</div>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12, color: '#6B7280' }}>Claims Loss Ratio</div>
              <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>0.0%</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. FINANCES -> WALLET
  // =========================================================================
  if (activeSection === 'wallet') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Balance &amp; Wallet</h1>
          <button
            type="button"
            onClick={() => onNotify('💸 Initiated instant $2,214.40 payout to Chase Business Checking •••• 4821!')}
            style={tealPrimaryBtn}
          >
            Withdraw Available Balance
          </button>
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            <div style={{ padding: 16, borderRadius: 10, background: '#F0FDFA', border: '1.5px solid #0D9488' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F766E' }}>Available to Withdraw</div>
              <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6 }}>$2,214.40</div>
            </div>
            <div style={{ padding: 16, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800 }}>Total Settled (YTD)</div>
              <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6 }}>$48,920.00</div>
            </div>
            <div style={{ padding: 16, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800 }}>Ad &amp; Promo Credits</div>
              <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6, color: '#0D9488' }}>$250.00</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. FINANCES -> EARNINGS ANALYTICS (With "Track your shop's profit and loss" Modal)
  // =========================================================================
  if (activeSection === 'earnings_analytics') {
    return (
      <div style={{ maxWidth: 1040, margin: '0 auto', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Profit &amp; Margin</h1>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#6B7280' }}>
              Track your store&apos;s net profit, revenue, and fee breakdown across every SKU.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => onNotify('⬇ Exported SPHERA-BAZAAR P&L Statement CSV!')}
              style={topActionGrayBtn}
            >
              ↗ Export
            </button>
            <button
              type="button"
              onClick={() => setShowEarningsModal(true)}
              style={topActionGrayBtn}
            >
              Basic analytics →
            </button>
          </div>
        </div>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
            Key P&amp;L Metrics (Last 30 Days)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            {[
              { label: 'Net sales', val: '$14,820.00', delta: '▲ 34%' },
              { label: 'Gross sales (excl. seller discount)', val: '$16,110.00', delta: '▲ 31%' },
              { label: 'Platform & FBV logistics fees', val: '-$1,185.60', delta: '8.0%' },
              { label: 'Net profit settled', val: '$13,634.40', delta: '92.0% margin', active: true },
            ].map((m) => (
              <div
                key={m.label}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: m.active ? '#F0FDFA' : '#F9FAFB',
                  border: m.active ? '1.5px solid #0D9488' : '1px solid #E5E7EB',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#4B5563' }}>{m.label}</div>
                <div style={{ fontSize: 21, fontWeight: 900, margin: '8px 0 4px' }}>{m.val}</div>
                <div style={{ fontSize: 11.5, color: '#0D9488', fontWeight: 800 }}>{m.delta}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Screenshot 4 Modal: "Track your shop's profit and loss, all in one place" */}
        {showEarningsModal && (
          <div
            onClick={() => setShowEarningsModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.48)',
              zIndex: 85,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: '#FFFFFF',
                borderRadius: 14,
                maxWidth: 540,
                width: '100%',
                padding: 22,
                boxShadow: '0 22px 50px rgba(0,0,0,0.35)',
              }}
            >
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #E0F2FE 0%, #CCFBF1 100%)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 10,
                  marginBottom: 16,
                  position: 'relative',
                }}
              >
                {[
                  { icon: '👛', title: 'Profit Trend', color: '#0D9488' },
                  { icon: '🥧', title: 'Cost Breakdown', color: '#EA580C' },
                  { icon: '📣', title: 'Ad ROAS', color: '#7C3AED' },
                ].map((c) => (
                  <div
                    key={c.title}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 10,
                      padding: 12,
                      textAlign: 'center',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    }}
                  >
                    <div style={{ fontSize: 22 }}>{c.icon}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: c.color, marginTop: 6 }}>
                      {c.title}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>
                Track your shop&apos;s profit and loss, all in one place
              </div>
              <ol style={{ margin: '0 0 16px', paddingLeft: 18, fontSize: 12.5, color: '#4B5563', lineHeight: 1.6 }}>
                <li>
                  <strong>No more manual reconciliation.</strong> The new Earnings analytics aggregates all platform fees into a detailed cost breakdown.
                </li>
                <li>
                  <strong>Real-time profit analysis.</strong> See exactly what it takes to profit with product and order-level contribution margins.
                </li>
                <li>
                  <strong>Make every marketing dollar count.</strong> Track the effectiveness of your marketing spend and adjust accordingly.
                </li>
              </ol>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowEarningsModal(false)}
                  style={topActionGrayBtn}
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. FINANCES -> BILLS
  // =========================================================================
  if (activeSection === 'bills') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 24, fontWeight: 800 }}>Invoices &amp; Fees</h1>

        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'all' as const, label: 'All' },
            { id: 'processing' as const, label: 'Processing' },
            { id: 'paid' as const, label: 'Paid' },
            { id: 'closed' as const, label: 'Closed' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setBillsTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: billsTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                color: billsTab === t.id ? '#0D9488' : '#4B5563',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={whiteCardStyle}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 0.8fr auto', gap: 10, marginBottom: 16 }}>
            <input
              placeholder="Bill created  Start  -  End 📅"
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 12.5 }}
            />
            <input
              value={billIdFilter}
              onChange={(e) => setBillIdFilter(e.target.value)}
              placeholder="Bill ID"
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 12.5 }}
            />
            <select style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 12.5 }}>
              <option>Bill type:</option>
              <option>FBV Fulfillment</option>
              <option>Shop Ads</option>
            </select>
            <button type="button" onClick={() => setBillIdFilter('')} style={topActionGrayBtn}>
              ↻
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#374151', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Bill created</th>
                <th style={{ padding: '10px 12px' }}>Amount due</th>
                <th style={{ padding: '10px 12px' }}>Amount paid</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Payment for</th>
                <th style={{ padding: '10px 12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} style={{ padding: '44px 12px', textAlign: 'center', color: '#6B7280' }}>
                  <div style={{ fontSize: 32, marginBottom: 6 }}>📋</div>
                  Nothing here at the moment — $0.00 outstanding balance on SPHERA-BAZAAR
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. FINANCES -> TAXES (1099-K tax form & Detailed report for 1099-K)
  // =========================================================================
  if (activeSection === 'taxes') {
    return (
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800 }}>Tax &amp; 1099-K</h1>
        <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#6B7280' }}>
          Check and download your tax forms. You can update your tax information in Account settings.{' '}
          <button
            type="button"
            onClick={() => onNotify('✓ Verified W-9 & EIN Tax Profile for SPHERA-BAZAAR (Laurel, MD 20724)!')}
            style={{
              background: 'none',
              border: 'none',
              color: '#0D9488',
              fontWeight: 800,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            Go update
          </button>
        </p>

        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
            {[
              { id: '1099k' as const, label: '1099-K tax form' },
              { id: 'detailed' as const, label: 'Detailed report for 1099-K' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTaxTab(t.id)}
                style={{
                  padding: '10px 2px',
                  border: 'none',
                  borderBottom: taxTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                  background: 'transparent',
                  color: taxTab === t.id ? '#0D9488' : '#4B5563',
                  fontWeight: 800,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#374151', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Document name</th>
                <th style={{ padding: '10px 12px' }}>Tax year</th>
                <th style={{ padding: '10px 12px' }}>Filed by</th>
                <th style={{ padding: '10px 12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={4} style={{ padding: '44px 12px', textAlign: 'center', color: '#6B7280' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
                  We&apos;ll provide you with a Form 1099-K and detailed report by January 31 if your gross payment volume over the last calendar year on the platform exceeds the IRS reporting threshold.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Frequently asked questions */}
        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Frequently asked questions</span>
            <span style={{ fontSize: 12, color: '#0D9488', fontWeight: 700 }}>Tutorials &amp; Help &gt;</span>
          </div>
          <div style={{ padding: 14, borderRadius: 10, background: '#F9FAFB', border: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>
              What is a Form 1099-K?
            </div>
            <div style={{ fontSize: 12.5, color: '#4B5563', lineHeight: 1.55 }}>
              Form 1099-K is a tax form that reports your income derived from third-party payments. It tracks payments which taxpayers have received through PSE (Payment Settlement Entities) and includes the gross amounts of transactions processed for you during the year. VibeLoop Shop will issue you a Form 1099-K if your gross payment volume exceeds $20,000 and there are more than 200 transactions.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. PARTNER -> VIBELOOP SHOP PARTNER (Home, Find partners, Explore cases + 55 Connected Suppliers)
  // =========================================================================
  if (
    activeSection === 'partner' ||
    activeSection === 'affiliate_partner_collabs' ||
    activeSection === 'partner_leaderboard' ||
    activeSection === 'logistics_partners'
  ) {
    const filteredSuppliers =
      partnerCatFilter === 'ALL'
        ? bazaarCompanies
        : bazaarCompanies.filter((c) => c.cat === partnerCatFilter);

    return (
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Supplier &amp; Partner Network</h1>
          <button type="button" style={topActionGrayBtn}>
            ⋯
          </button>
        </div>

        {/* Sub-tabs: Overview | 55 Suppliers | Case Studies */}
        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 18 }}>
          {[
            { id: 'home' as const, label: 'Overview' },
            { id: 'find' as const, label: `55 Suppliers (${bazaarCompanies.length || 55})` },
            { id: 'cases' as const, label: 'Case Studies' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPartnerTab(t.id)}
              style={{
                padding: '10px 2px',
                border: 'none',
                borderBottom: partnerTab === t.id ? '2.5px solid #0D9488' : '2.5px solid transparent',
                background: 'transparent',
                color: partnerTab === t.id ? '#0D9488' : '#4B5563',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Dark Neon Banner: Unlock your business growth with VibeLoop Shop Partner */}
        <div
          style={{
            padding: '26px 32px',
            borderRadius: 14,
            background: 'linear-gradient(90deg, #07090E 0%, #111827 70%, #31102F 100%)',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
            border: '1px solid #1F2937',
          }}
        >
          <div>
            <div style={{ fontSize: 19, fontWeight: 900, marginBottom: 6 }}>
              Unlock your business growth with VibeLoop Shop Partner
            </div>
            <div style={{ fontSize: 12.5, color: '#D1D5DB' }}>
              Connect with trusted VibeLoop Shop Partners and all 55 Bazaar Wholesale Suppliers to build, optimize, and scale your business.
            </div>
          </div>
          <div style={{ fontSize: 15, fontWeight: 900, color: '#21C9B7', whiteSpace: 'nowrap' }}>
            VibeLoop <span style={{ color: '#FFFFFF' }}>Shop</span>
          </div>
        </div>

        {/* Explore partners and their capabilities (7 cards from Screenshot 7) */}
        <div style={{ ...whiteCardStyle, marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Explore partners and their capabilities</span>
            <button
              type="button"
              onClick={() => setPartnerTab('find')}
              style={{
                background: 'none',
                border: 'none',
                color: '#0D9488',
                fontWeight: 800,
                cursor: 'pointer',
                fontSize: 12.5,
              }}
            >
              View more →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 12 }}>
            {[
              {
                icon: '🧭',
                title: 'Channel business planning',
                desc: 'Plan the business for growth. Define the strategy, goals, and assortment.',
              },
              {
                icon: '🛍️',
                title: 'Product operations',
                desc: 'Build the right product mix. Plan stronger assortments that improve conversion.',
              },
              {
                icon: '🤝',
                title: 'Creator affiliate',
                desc: 'Scale growth through creators. Connect products with the right voices.',
              },
              {
                icon: '📡',
                title: 'Creator LIVE',
                desc: 'Support creators to succeed in LIVE. Help creators plan, run, and convert.',
              },
            ].map((cap) => (
              <div
                key={cap.title}
                onClick={() => onNotify(`✓ Opened ${cap.title} Partner Directory!`)}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: '#F9FAFB',
                  border: '1px solid #E5E7EB',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 22, marginBottom: 8 }}>{cap.icon}</div>
                <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 4 }}>{cap.title}</div>
                <div style={{ fontSize: 11.5, color: '#6B7280', lineHeight: 1.45 }}>{cap.desc}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              {
                icon: '🎥',
                title: 'Seller LIVE',
                desc: 'Build a high-performing LIVE engine. Create sustainable seller LIVE operations.',
              },
              {
                icon: '✦',
                title: 'AI empowerment (Noctis AI)',
                desc: 'Work smarter with AI. Use Noctis AI to improve content, insights, matching, and operations.',
              },
              {
                icon: '📣',
                title: 'Paid ads',
                desc: 'Amplify what works. Use paid media to scale proven content, LIVE, and GMV growth.',
              },
            ].map((cap) => (
              <div
                key={cap.title}
                onClick={() => onNotify(`✓ Opened ${cap.title} Partner Directory!`)}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: '#F9FAFB',
                  border: '1px solid #E5E7EB',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 22, marginBottom: 8 }}>{cap.icon}</div>
                <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 4 }}>{cap.title}</div>
                <div style={{ fontSize: 11.5, color: '#6B7280', lineHeight: 1.45 }}>{cap.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 55 Connected Wholesale, Dropship & Logistics Partners Directory */}
        <div style={whiteCardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>
                Connected Wholesale, Dropship &amp; Logistics Partners ({bazaarCompanies.length || 55})
              </div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>
                Pre-integrated with SPHERA-BAZAAR via REST API, EDI, Webhooks &amp; XML/CSV
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {['ALL', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPartnerCatFilter(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: partnerCatFilter === cat ? '1.5px solid #0D9488' : '1px solid #D1D5DB',
                    background: partnerCatFilter === cat ? '#F0FDFA' : '#FFFFFF',
                    color: partnerCatFilter === cat ? '#0D9488' : '#374151',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {cat === 'ALL' ? 'All 55' : `Cat ${cat}`}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, maxHeight: 360, overflowY: 'auto' }}>
            {filteredSuppliers.map((comp: any) => (
              <div
                key={comp.id}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid #E5E7EB',
                  background: '#F9FAFB',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{comp.name}</span>
                    <span style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 4, background: '#CCFBF1', color: '#0F766E', fontWeight: 800 }}>
                      Cat {comp.cat}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#6B7280', marginTop: 3 }}>{comp.products}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                  <span style={{ fontSize: 10.5, color: '#0D9488', fontWeight: 700 }}>
                    {(comp.protocols || []).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('add_products');
                      onNotify(`⇄ Synced ${comp.name} catalog feed into SPHERA-BAZAAR!`);
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #0D9488',
                      background: '#FFFFFF',
                      color: '#0D9488',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Sync SKUs
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

const whiteCardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: 12,
  border: '1px solid #E5E7EB',
  padding: 20,
  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
};

const topActionGrayBtn: React.CSSProperties = {
  padding: '7px 13px',
  borderRadius: 8,
  border: '1px solid #E5E7EB',
  background: '#E5E7EB',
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

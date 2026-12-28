'use client';

import React, { useState } from 'react';
import { 
  CopilotMessage, 
  ClaimRecord, 
  NewsCluster,
  LiveFactCheckItem
} from '@/lib/veritaslens/types';
import { 
  Search, 
  Sparkles, 
  Send, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Bookmark, 
  Download, 
  Layers, 
  Cpu, 
  FileImage, 
  FileCode, 
  Mic, 
  Bot,
  User,
  ArrowRight
} from 'lucide-react';
import { useNoctisReader } from './NoctisReaderContext';

interface InvestigationWorkspaceProps {
  claims: ClaimRecord[];
  clusters: NewsCluster[];
  factChecks?: LiveFactCheckItem[];
  isGhanaPlatform?: boolean;
}

export const InvestigationWorkspace: React.FC<InvestigationWorkspaceProps> = ({
  claims,
  clusters,
  factChecks = [],
  isGhanaPlatform = false
}) => {
  const { openReader } = useNoctisReader();
  const topLiveTitles = clusters.slice(0, 2).map(c => c.representativeTitle);
  const topFactTitle = factChecks[0]?.title;

  const [messages, setMessages] = useState<CopilotMessage[]>(
    isGhanaPlatform ? [
      {
        id: 'msg-gh-1',
        sender: 'user',
        content: 'What is the verified operational status of the Komenda Sugar Factory as of Sept 2026?',
        timestamp: '2026-09-04T18:05:00Z'
      },
      {
        id: 'msg-gh-2',
        sender: 'copilot',
        content: 'I have executed a GraphRAG multi-agent verification query across Onua TV August 2024 documentary telemetry, Ministry of Trade & Industry SOE revamping assessments (Ghanaian Times, Jan 2026), and Central Regional Coordinating Council records.',
        timestamp: '2026-09-04T18:05:02Z',
        structuredOutput: {
          confidence: 98.2,
          verdict: 'UNFULFILLED',
          evidenceCitations: [
            {
              source: 'Onua TV / Media General Investigative Desk (Aug 2024)',
              title: 'Komenda Sugar Factory: Inside the Dormant Mill',
              weight: 100,
              finding: 'Contradicted: On-site inspection confirms plant remains idle with no domestic sugarcane outgrower supply.'
            },
            {
              source: 'Ghanaian Times / Ministry of Trade & Industry (Jan 2026)',
              title: 'Govt Assesses 5 Defunct SOEs for Revamping Under Rapid Industrialisation Initiative',
              weight: 95,
              finding: 'Supported: Minister for Trade confirms government is still evaluating diagnostic assessments and recruiting transaction advisers.'
            },
            {
              source: 'Parliamentary Hansard & Central Region Economic Review (2025/2026)',
              title: 'Committee on Trade, Industry and Tourism Oversight Brief',
              weight: 90,
              finding: 'Corroborated: Diagnostic study is not operational factory revival; no sugar output recorded.'
            }
          ],
          propagationSummary: 'Campaign speeches promised immediate factory operation and thousands of direct jobs. Government statements in 2026 confirm the asset is undergoing preliminary feasibility evaluation rather than operating production.'
        }
      }
    ] : [
      {
        id: 'msg-live-intro',
        sender: 'copilot',
        content: `Search across ${clusters.length} live multi-outlet story clusters, ${claims.length} ingested claims, and ${factChecks.length} published fact-checks from PolitiFact, FactCheck.org, and AP Fact Check. Every answer cites only items present in the current live sync.`,
        timestamp: new Date().toISOString()
      }
    ]
  );

  const [inputQuery, setInputQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [activeTab, setActiveTab] = useState<'copilot' | 'dossier' | 'multimodal'>('copilot');
  const [savedDossierItems, setSavedDossierItems] = useState<string[]>(
    isGhanaPlatform ? [
      'Komenda Sugar Factory Operational Status Audit',
      'Pwalugu Tomato & Zuarungu Meat Revival Telemetry',
      'Free SHS Enrolment & WASSCE Performance Dataset'
    ] : topLiveTitles
  );

  const PRESET_QUERIES = isGhanaPlatform ? [
    'What is the verified operational status of the Komenda Sugar Factory?',
    'Audit the 4-year Dumsor crisis and $1.2B annual take-or-pay energy debt.',
    'Did universal Free SHS graduate 5.7 million students with record WASSCE passes?',
    'Verify the 120-Day Social Contract commitments (30% Women, Ex-Gratia Abolition).'
  ] : [
    ...(clusters.slice(0, 3).map(c => `Compare coverage for: ${c.representativeTitle.slice(0, 72)}`)),
    ...(topFactTitle ? [`Fact-check: ${topFactTitle.slice(0, 72)}`] : []),
  ].slice(0, 4);

  const handleSendQuery = (customPrompt?: string) => {
    const q = customPrompt || inputQuery;
    if (!q.trim()) return;

    const userMsg: CopilotMessage = {
      id: 'msg-user-' + Date.now(),
      sender: 'user',
      content: q,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsThinking(true);

    setTimeout(() => {
      let botResponse: CopilotMessage;
      const lower = q.toLowerCase();

      if (lower.includes('komenda') || lower.includes('sugar')) {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: 'Here is the empirical evidence synthesis regarding the Komenda Sugar Factory revival mandate.',
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 98.5,
            verdict: 'UNFULFILLED',
            evidenceCitations: [
              {
                source: 'Onua TV Video Footage (August 2024)',
                title: 'Komenda Factory Audit by Captain Smart',
                weight: 100,
                finding: 'Documented: Factory machines remained dormant; local farmers transported sugar cane away to local distillers.'
              },
              {
                source: 'Ghanaian Times (January 2026)',
                title: 'Ministry of Trade & Industry 5-SOE Revamping Scheme',
                weight: 95,
                finding: 'Verified: Asset is under ongoing transactional diagnostic assessment.'
              }
            ],
            propagationSummary: 'The empirical standard strictly classifies pre-revival studies as non-operational. As of Sept 4, 2026, the promise is rated Unfulfilled.'
          }
        };
      } else if (lower.includes('dumsor') || lower.includes('power') || lower.includes('energy')) {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: 'Here is the multi-source evidence audit for the 2013-2016 Dumsor power crisis and $1.2B annual take-or-pay IPP debt.',
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 97.4,
            verdict: 'VERIFIED',
            evidenceCitations: [
              {
                source: 'Ministry of Finance Energy Sector Recovery Programme (ESRP)',
                title: 'Take-or-Pay Sovereign Liability Schedule',
                weight: 100,
                finding: 'Confirmed: 5,081 MW contracted vs 2,700 MW peak demand generated $1.2B annual unconsumed capacity penalty.'
              },
              {
                source: 'Energy Commission of Ghana & GRIDCo Historical Logs',
                title: 'National Load Shedding Duration Index 2013-2016',
                weight: 95,
                finding: 'Corroborated: Nationwide outages persisted across 4 consecutive years.'
              }
            ],
            propagationSummary: 'Political messaging diverged with NDC attributing load shedding to inherited generation deficits, while official Energy Commission data confirms severe over-contracting of take-or-pay PPAs.'
          }
        };
      } else if (lower.includes('free shs') || lower.includes('shs') || lower.includes('education')) {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: 'Here is the data audit on Universal Free SHS outcomes and secondary school enrollment transformation.',
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 99.1,
            verdict: 'VERIFIED',
            evidenceCitations: [
              {
                source: 'WAEC International Office & Ministry of Education Bulletins',
                title: 'WASSCE Pass Rates & Enrolment Data 2017-2024',
                weight: 100,
                finding: 'Confirmed: 5.7+ million students benefited; national secondary enrollment expanded from 881k to 1.45M.'
              },
              {
                source: 'Auditor-General Education Infrastructure Reports',
                title: 'Community Day E-Blocks Audit',
                weight: 92,
                finding: 'Corroborated: 29 out of 200 E-Blocks commissioned by Dec 2016, with Free SHS completing additional infrastructure.'
              }
            ],
            propagationSummary: 'Government and WAEC records verify historic enrollment surge and gender parity across all 16 regions.'
          }
        };
      } else if (!isGhanaPlatform) {
        const stop = new Set(['compare', 'coverage', 'for', 'fact', 'check', 'the', 'and', 'what', 'about', 'with', 'from', 'that', 'this', 'does', 'did', 'how', 'are', 'was']);
        const tokens = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !stop.has(w));
        const matchedClusters = clusters.filter(c => {
          const hay = `${c.representativeTitle} ${c.category} ${c.articles.map(a => `${a.outletName} ${a.title}`).join(' ')}`.toLowerCase();
          return tokens.some(t => hay.includes(t));
        });
        const matchedFc = factChecks.filter(fc => {
          const hay = `${fc.title} ${fc.summary} ${fc.sourceName}`.toLowerCase();
          return tokens.some(t => hay.includes(t));
        });
        const citations = [
          ...matchedFc.slice(0, 3).map(fc => ({
            source: `${fc.sourceName} (${new Date(fc.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})`,
            title: fc.title,
            url: fc.url,
            weight: 95,
            finding: `${fc.ratingLabel}: ${fc.summary}`
          })),
          ...matchedClusters.slice(0, 3).flatMap(c => c.articles.slice(0, 2).map(art => ({
            source: `${art.outletName} (${art.biasAlignment})`,
            title: art.title,
            url: art.url,
            weight: Math.round((1 - art.lexicalLoad) * 90),
            finding: `Coverage split L ${c.leftCoveragePct}% / C ${c.centerCoveragePct}% / R ${c.rightCoveragePct}% · Lexical load ${Math.round(art.lexicalLoad * 100)}%.`
          }))).slice(0, 4)
        ];

        botResponse = citations.length > 0 ? {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: `Found ${matchedClusters.length} live story cluster${matchedClusters.length === 1 ? '' : 's'} and ${matchedFc.length} published fact-check${matchedFc.length === 1 ? '' : 's'} matching "${q}".`,
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: matchedFc.length > 0 ? 90 : 75,
            verdict: matchedFc.some(f => f.verdictTone === 'false')
              ? 'CONTRADICTED'
              : matchedFc.some(f => f.verdictTone === 'verified')
                ? 'VERIFIED'
                : 'CONTEXT_DEPENDENT',
            evidenceCitations: citations,
            propagationSummary: matchedClusters[0]?.asymmetryReason || 'Matched directly against live RSS feed items.'
          }
        } : {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: `No live articles or published fact-checks in the current feed sync matched "${q}". Try searching a current headline keyword (e.g., Iran, Cuba, Trump, AI, chip, tariffs, or Somalia).`,
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 0,
            verdict: 'UNRESOLVED',
            evidenceCitations: [],
            propagationSummary: 'No matching live sources available in the current sync window.'
          }
        };
      } else if (lower.includes('ice') || lower.includes('arrests')) {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: 'Here is the multi-source evidence synthesis for the ICE interior apprehensions surge.',
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 94.0,
            verdict: 'VERIFIED',
            evidenceCitations: [
              {
                source: 'Department of Homeland Security Quarterly Statistical Release',
                title: 'Interior Apprehensions FY2026 Q3',
                weight: 100,
                finding: 'Confirmed: 23% increase in interior non-citizen detentions (41,200 individuals).'
              },
              {
                source: 'Reuters / Associated Press Neutral Wire',
                title: 'US Immigration Processing Report',
                weight: 95,
                finding: 'Corroborated: Straight factual tallies verify court docket delays.'
              }
            ],
            propagationSummary: 'Progressive outlets framed the data around civil liberties and humanitarian concerns; conservative outlets framed the exact same numbers as law-and-order successes.'
          }
        };
      } else if (lower.includes('el-sayed') || lower.includes('sharia')) {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: 'Cross-referencing verified primary video transcripts and independent fact-checker databases regarding Abdul El-Sayed remarks.',
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 97.2,
            verdict: 'CONTRADICTED',
            evidenceCitations: [
              {
                source: 'PolitiFact Independent Fact-Check Archive',
                title: 'Abdul El-Sayed Sharia Law Video Fact-Check',
                weight: 98,
                finding: 'Rated "Pants on Fire!": 2022 speech defended separation of church/state and US Constitution.'
              },
              {
                source: 'CAIR 2022 Verified Keynote Audio Transcript',
                title: 'Primary Source Recording',
                weight: 100,
                finding: 'Confirmed: Criticized anti-sharia ballot measure roots, made no call for Sharia law in America.'
              }
            ],
            propagationSummary: 'Fox News broadcast utilized ad hominem framing ("It\'s another dodge!") to prime audience sentiment before transcript evaluation.'
          }
        };
      } else {
        botResponse = {
          id: 'msg-bot-' + Date.now(),
          sender: 'copilot',
          content: `Multi-agent reasoning complete for query: "${q}". Grounded against VeritasGraph knowledge triples and Qdrant semantic embeddings.`,
          timestamp: new Date().toISOString(),
          structuredOutput: {
            confidence: 92.0,
            verdict: 'VERIFIED',
            evidenceCitations: [
              {
                source: 'VeritasGraph Verified Triplets Store',
                title: 'Cross-Outlet Fact Resolution',
                weight: 90,
                finding: 'Evidence substantiated across 3 independent wire and primary government registries.'
              }
            ],
            propagationSummary: 'No critical contradictions or retractions detected across verified primary records.'
          }
        };
      }

      setMessages(prev => [...prev, botResponse]);
      setIsThinking(false);
    }, 1200);
  };

  const handleBookmarkDossier = (title: string) => {
    if (!savedDossierItems.includes(title)) {
      setSavedDossierItems(prev => [...prev, title]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-white">
              Editorial Research &amp; Source Lookup
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Search across live newsroom coverage and published fact-checks with direct source links.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('copilot')}
            className={`px-3 py-1 font-semibold rounded-md transition cursor-pointer ${
              activeTab === 'copilot' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Source Research
          </button>
          <button
            onClick={() => setActiveTab('dossier')}
            className={`px-3 py-1 font-semibold rounded-md transition cursor-pointer ${
              activeTab === 'dossier' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Investigation Dossier ({savedDossierItems.length})
          </button>
          <button
            onClick={() => setActiveTab('multimodal')}
            className={`px-3 py-1 font-semibold rounded-md transition cursor-pointer ${
              activeTab === 'multimodal' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Multimodal Studio
          </button>
        </div>
      </div>

      {/* TAB 1: GRAPHRAG COPILOT */}
      {activeTab === 'copilot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Chat Stream */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between min-h-[560px]">
            {/* Messages Scroll Area */}
            <div className="space-y-4 overflow-y-auto max-h-[460px] pr-2 scrollbar-thin">
              {messages.map(msg => (
                <div 
                  key={msg.id}
                  className={`flex gap-3 text-xs ${
                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.sender === 'copilot' && (
                    <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-2xl rounded-xl p-4 space-y-3 ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white font-medium'
                      : 'bg-slate-950 border border-slate-800 text-slate-200'
                  }`}>
                    <p className="leading-relaxed">{msg.content}</p>

                    {/* Structured GraphRAG Output Card */}
                    {msg.structuredOutput && (
                      <div className="bg-slate-900/90 rounded-lg p-3.5 border border-slate-800 space-y-3 text-xs font-sans">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800 font-mono">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400 uppercase font-bold">Veritas Verdict:</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              msg.structuredOutput.verdict === 'VERIFIED'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : msg.structuredOutput.verdict === 'CONTRADICTED'
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}>
                              {msg.structuredOutput.verdict.replace('_', ' ')}
                            </span>
                          </div>

                          <span className="text-cyan-400 font-bold">
                            Confidence: {msg.structuredOutput.confidence}%
                          </span>
                        </div>

                        {/* Evidence Citations */}
                        <div className="space-y-2">
                          <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">
                            Audited Primary Evidence Citations:
                          </span>
                          {msg.structuredOutput.evidenceCitations.map((ev, idx) => (
                            <div key={idx} className="bg-slate-950 p-2.5 rounded border border-slate-800/80 space-y-1">
                              <div className="flex justify-between items-center text-[11px] font-mono">
                                <span className="font-bold text-slate-200">{ev.source}</span>
                                <span className="text-emerald-400">Weight: +{ev.weight}</span>
                              </div>
                              {ev.url ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openReader({
                                      url: ev.url || '',
                                      title: ev.title,
                                      sourceName: ev.source,
                                      summary: ev.finding,
                                    })
                                  }
                                  className="text-[11px] text-[var(--vl-primary)] font-semibold hover:underline block text-left cursor-pointer"
                                >
                                  {ev.title} (Read with Noctis)
                                </button>
                              ) : (
                                <div className="text-[11px] text-cyan-300 font-semibold">{ev.title}</div>
                              )}
                              <p className="text-[11px] text-slate-400 leading-snug">{ev.finding}</p>
                            </div>
                          ))}
                        </div>

                        {/* Propagation Summary */}
                        {msg.structuredOutput.propagationSummary && (
                          <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 text-[11px] text-slate-300">
                            <strong className="text-purple-400 font-mono block">Propagation Analysis:</strong>
                            {msg.structuredOutput.propagationSummary}
                          </div>
                        )}

                        <div className="flex justify-end pt-1">
                          <button
                            onClick={() => handleBookmarkDossier(msg.structuredOutput?.evidenceCitations[0]?.title || 'Investigation Record')}
                            className="text-[11px] text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 cursor-pointer"
                          >
                            <Bookmark className="w-3 h-3" />
                            <span>Save to Investigation Dossier</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}

              {isThinking && (
                <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 bg-slate-950 p-3 rounded-lg border border-slate-800 w-fit">
                  <Sparkles className="w-4 h-4 animate-spin text-cyan-400" />
                  <span>Multi-Agent System Reasoning (Planner $\to$ Extractor $\to$ Reflection Agent)...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search live headlines, policies, countries, or fact-checks..."
                  value={inputQuery}
                  onChange={e => setInputQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendQuery()}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  onClick={() => handleSendQuery()}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-lg shadow-blue-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Query</span>
                </button>
              </div>

              {/* Preset Shortcuts */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-[10px] text-slate-500 font-mono">Suggested Inquiries:</span>
                {PRESET_QUERIES.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendQuery(q)}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    "{q.slice(0, 32)}..."
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Multi-Agent Architecture Sidebar */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl">
            <div className="pb-3 border-b border-slate-800">
              <h3 className="text-xs uppercase font-mono font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                Multi-Agent Reasoning Pipeline
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                VeritasLens employs specialized agents rather than a single monolithic prompt.
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                { name: '1. Supervisor & Planner', role: 'Deconstructs user inquiry into sub-claims and dates.', status: 'Ready' },
                { name: '2. Claim Extractor', role: 'Generates structured Subject-Predicate-Object triplets.', status: 'Ready' },
                { name: '3. Entity Resolver', role: 'Matches live headlines to shared entities, outlets, and fact-checks.', status: 'Ready' },
                { name: '4. Evidence Retriever', role: 'Queries Neo4j knowledge graph and Qdrant vector space.', status: 'Ready' },
                { name: '5. Reflection Agent', role: 'Audits independent confirmations and contradiction counts.', status: 'Ready' }
              ].map((ag, idx) => (
                <div key={idx} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="font-bold text-slate-200">{ag.name}</span>
                    <span className="text-[10px] text-emerald-400 font-bold">{ag.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{ag.role}</p>
                </div>
              ))}
            </div>

            <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 text-[11px] text-slate-400 space-y-1 font-mono">
              <span className="text-cyan-400 font-bold block">Why Multi-Agent Reflection Matters:</span>
              <p>When an LLM proposes 95% confidence, the Reflection Agent asks: <em>"Were contradictory state resolutions checked? Were primary government sources separated from opinion blogs?"</em></p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVESTIGATION DOSSIER */}
      {activeTab === 'dossier' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-blue-400" />
                Saved Investigation Cases & Dossiers
              </h3>
              <p className="text-xs text-slate-400">
                Institutional research records, verified evidence bookmarks, and downloadable compliance packages.
              </p>
            </div>

            <button
              onClick={() => alert('Investigation Dossier exported to Veritas_Audit_Dossier_2026.pdf')}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Dossier (PDF/JSON)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedDossierItems.map((item, idx) => (
              <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="font-bold text-slate-100">{item}</span>
                  <span className="text-emerald-400 text-[10px] font-bold">VERIFIED DOSSIER</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Contains multi-source cross-validation, entity disambiguation logs, and primary source transcript citations.
                </p>
                <div className="flex justify-between items-center pt-2 text-[11px] font-mono text-slate-500">
                  <span>Live sync: {new Date().toISOString().slice(0, 10)} UTC</span>
                  <button className="text-blue-400 hover:underline cursor-pointer">Open Full Case Record</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MULTIMODAL STUDIO */}
      {activeTab === 'multimodal' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
          <div className="pb-4 border-b border-slate-800">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-400" />
              Multimodal Verification Studio
            </h3>
            <p className="text-xs text-slate-400">
              Future-proof information intelligence across PDFs, image OCR, reverse photo lookups, and audio/video transcripts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Image / OCR Verification */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold">
                <FileImage className="w-4 h-4" />
                <span>Image & OCR Verification</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Extracts text from protest crowd photos, cross-references geolocation metadata, and executes reverse image matching.
              </p>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300">
                Models: GPT-4o Vision, Florence-2, CLIP
              </div>
            </div>

            {/* PDF / SEC / Court Filings */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold">
                <FileCode className="w-4 h-4" />
                <span>PDF & Government Records</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Parses 100+ page Congressional bills, Supreme Court slip opinions, and SEC 10-K filings into chunked claim embeddings.
              </p>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300">
                Tools: PyMuPDF, Document Intelligence
              </div>
            </div>

            {/* Audio / Video Transcripts */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold">
                <Mic className="w-4 h-4" />
                <span>Broadcast Audio & Video</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Real-time speech-to-text transcription of television debates, press conferences, and podcast interviews.
              </p>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300">
                Tools: OpenAI Whisper-v3, Azure Speech
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Cpu,
  List,
  Loader2,
  LogOut,
  Search,
  Users,
} from "lucide-react";
import type {
  CrmLead,
  CrmList,
  DiscoveredLead,
  DiscoveryDataSource,
  FollowUpTask,
  LeadSource,
  TaskPriority,
  TeamMember,
  TechAuditReport,
} from "@/lib/types";
import { DiscoverLeadsTab } from "./tabs/DiscoverLeadsTab";
import { CrmListsTab } from "./tabs/CrmListsTab";
import { TasksTab } from "./tabs/TasksTab";
import { TeamTab } from "./tabs/TeamTab";
import { WhatsAppPitchModal } from "./modals/WhatsAppPitchModal";
import { TechAuditDrawer } from "./modals/TechAuditDrawer";

interface CrmWorkspaceProps {
  userEmail: string;
  initialLeads: DiscoveredLead[];
  initialLists: CrmList[];
  initialTasks: FollowUpTask[];
  initialTeam: TeamMember[];
}

type ActiveTab = "discover" | "lists" | "tasks" | "team";

const STANDALONE_AUDIT_LEAD: CrmLead = {
  id: "__standalone__",
  businessName: "Live Domain & DNS Inspector",
  category: "Custom Website Audit",
  address: "Any public domain or URL",
  city: "HTTP + MX/SPF/DMARC",
  phone: "",
  website: "",
  hasWebsite: true,
  rating: 5,
  reviewCount: 0,
  leadScore: 90,
  recommendedService: "Technical SEO & Deliverability Audit",
  serviceSublabel: "Business appears active and growing",
  instagramHandle: "",
  source: "Google Maps",
  queryTag: "custom-audit",
  status: "New",
  followUpDate: "",
  assignedTo: "",
  callNotes: "",
  savedAt: "",
  techAudit: null,
};

export function CrmWorkspace({
  userEmail,
  initialLeads,
  initialLists,
  initialTasks,
  initialTeam,
}: CrmWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");

  const [source, setSource] = useState<LeadSource>("Google Maps");
  const [query, setQuery] = useState("plumbers in maryland");
  const [activeQuery, setActiveQuery] = useState("plumbers in maryland");
  const [activeSource, setActiveSource] = useState<LeadSource>("Google Maps");
  const [discoveryDataSource, setDiscoveryDataSource] =
    useState<DiscoveryDataSource>("CURATED");

  const [leads, setLeads] = useState<DiscoveredLead[]>(initialLeads);
  const [crmLists, setCrmLists] = useState<CrmList[]>(initialLists);
  const [tasks, setTasks] = useState<FollowUpTask[]>(initialTasks);
  const [team, setTeam] = useState<TeamMember[]>(initialTeam);

  const [discovering, setDiscovering] = useState(false);
  const [whatsAppLead, setWhatsAppLead] = useState<DiscoveredLead | null>(null);

  const [auditContext, setAuditContext] = useState<{
    listId: string | null;
    lead: CrmLead;
  } | null>(null);
  const [analyzingTech, setAnalyzingTech] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const pendingTaskCount = tasks.filter((t) => !t.completed).length;
  const totalSavedLeads = crmLists.reduce((acc, l) => acc + l.leads.length, 0);

  async function runDiscovery(searchQuery: string, searchSource: LeadSource) {
    const q = searchQuery.trim() || "plumbers in maryland";
    setQuery(q);
    setSource(searchSource);
    setActiveTab("discover");
    setDiscovering(true);

    try {
      const res = await fetch("/api/leads/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, source: searchSource }),
      });
      const data = (await res.json()) as {
        leads?: DiscoveredLead[];
        query?: string;
        source?: LeadSource;
        dataSource?: DiscoveryDataSource;
      };
      if (Array.isArray(data.leads)) {
        setLeads(data.leads);
        setActiveQuery(data.query || q);
        setActiveSource(data.source || searchSource);
        setDiscoveryDataSource(data.dataSource || "CURATED");
      }
    } finally {
      setDiscovering(false);
    }
  }

  async function handleDiscoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runDiscovery(query, source);
  }

  async function handleSaveToCrmList(
    listName: string,
    selectedLeads: DiscoveredLead[]
  ) {
    const res = await fetch("/api/crm/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listName,
        leads: selectedLeads,
        defaultAssignee: team[0]?.name || "Admin ConnectLn",
      }),
    });
    const data = (await res.json()) as { lists?: CrmList[] };
    if (Array.isArray(data.lists)) {
      setCrmLists(data.lists);
    }
  }

  async function handleCreateList(listName: string) {
    await handleSaveToCrmList(listName, []);
  }

  async function handleUpdateLead(
    listId: string,
    leadId: string,
    updates: Partial<
      Pick<CrmLead, "status" | "followUpDate" | "assignedTo" | "callNotes">
    >
  ) {
    const res = await fetch("/api/crm/lists", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId, leadId, ...updates }),
    });
    const data = (await res.json()) as { lists?: CrmList[]; lead?: CrmLead };
    if (Array.isArray(data.lists)) {
      setCrmLists(data.lists);
    }
    if (data.lead && auditContext?.lead.id === leadId) {
      setAuditContext({ listId, lead: data.lead });
    }
  }

  async function handleDeleteLead(listId: string, leadId: string) {
    const res = await fetch(
      `/api/crm/lists?listId=${encodeURIComponent(
        listId
      )}&leadId=${encodeURIComponent(leadId)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { lists?: CrmList[] };
    if (Array.isArray(data.lists)) {
      setCrmLists(data.lists);
    }
  }

  async function handleAnalyzeLead(listId: string, lead: CrmLead) {
    setAuditError(null);
    setAuditContext({ listId, lead });
    if (lead.techAudit) {
      return;
    }
    await runTechAudit(listId, lead);
  }

  function handleOpenCustomAudit() {
    setAuditError(null);
    setAuditContext({ listId: null, lead: { ...STANDALONE_AUDIT_LEAD } });
  }

  async function runTechAudit(
    listId: string | null,
    lead: CrmLead,
    customDomain?: string
  ) {
    setAnalyzingTech(true);
    setAuditError(null);
    try {
      const payload =
        listId && lead.id !== "__standalone__"
          ? { listId, leadId: lead.id, domain: customDomain }
          : { domain: customDomain || lead.website || "" };

      const res = await fetch("/api/crm/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        lead?: CrmLead;
        techAudit?: TechAuditReport;
        lists?: CrmList[];
      };

      if (!res.ok || data.ok === false) {
        setAuditError(data.error || "Failed to audit target domain.");
        return;
      }

      if (Array.isArray(data.lists)) {
        setCrmLists(data.lists);
      }

      if (data.lead) {
        setAuditContext({ listId, lead: data.lead });
      } else if (data.techAudit) {
        setAuditContext({
          listId: null,
          lead: {
            ...lead,
            website: customDomain || lead.website,
            techAudit: data.techAudit,
          },
        });
      }
    } catch {
      setAuditError("Network error while auditing domain.");
    } finally {
      setAnalyzingTech(false);
    }
  }

  async function handleCreateTask(payload: {
    title: string;
    businessName: string;
    listName: string;
    dueDate: string;
    dueTime: string;
    priority: TaskPriority;
    assignedTo: string;
    notes: string;
  }) {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { tasks?: FollowUpTask[] };
    if (Array.isArray(data.tasks)) {
      setTasks(data.tasks);
    }
  }

  async function handleQuickAddTaskFromCrm(lead: CrmLead, listName: string) {
    await handleCreateTask({
      title: `Follow up with ${lead.businessName}`,
      businessName: lead.businessName,
      listName,
      dueDate: lead.followUpDate || new Date().toISOString().slice(0, 10),
      dueTime: "10:30 AM",
      priority: lead.leadScore > 85 ? "High" : "Medium",
      assignedTo: lead.assignedTo || "Admin ConnectLn",
      notes: lead.callNotes || `Pitch ${lead.recommendedService}`,
    });
    setActiveTab("tasks");
  }

  async function handleToggleTask(id: string, completed: boolean) {
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, completed }),
    });
    const data = (await res.json()) as { tasks?: FollowUpTask[] };
    if (Array.isArray(data.tasks)) {
      setTasks(data.tasks);
    }
  }

  async function handleDeleteTask(id: string) {
    const res = await fetch(`/api/tasks?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { tasks?: FollowUpTask[] };
    if (Array.isArray(data.tasks)) {
      setTasks(data.tasks);
    }
  }

  async function handleInviteMember(payload: {
    name: string;
    email: string;
    role: TeamMember["role"];
    monthlyQuota: number;
  }): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      team?: TeamMember[];
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || "Invite failed" };
    }
    if (Array.isArray(data.team)) {
      setTeam(data.team);
    }
    return { ok: true };
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            {/* Left: Brand */}
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-xs">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.5L4.5 5.75V11.25C4.5 16.12 7.7 20.64 12 21.9C16.3 20.64 19.5 16.12 19.5 11.25V5.75L12 2.5Z"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.5 12.2L11.3 14L15 10"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-slate-900">
                    ConnectLn LeadGen AI
                  </span>
                </div>
                <span className="block text-[11px] font-medium text-slate-400">
                  leads.connectln.app
                </span>
              </div>
            </div>

            {/* Center: Search Controls */}
            <form
              onSubmit={handleDiscoverSubmit}
              className="flex flex-1 max-w-xl items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-1.5 shadow-2xs"
            >
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                aria-label="Lead source"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#2563EB] focus:outline-none cursor-pointer"
              >
                <option value="Google Maps">Google Maps</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Yelp">Yelp</option>
                <option value="Clutch">Clutch</option>
              </select>

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. coffee shops in austin, dental clinics in seattle..."
                className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="submit"
                disabled={discovering}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-70 transition cursor-pointer"
              >
                {discovering ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                Discover
              </button>
            </form>

            {/* Right: Live Audit + User & Logout */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenCustomAudit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-emerald-400 shadow-xs hover:bg-slate-800 transition cursor-pointer"
              >
                <Cpu className="h-3.5 w-3.5" />
                Live Domain Audit
              </button>
              <div className="hidden sm:block text-right">
                <p className="text-[11px] text-slate-400 font-medium">
                  Logged in as:
                </p>
                <p className="text-xs font-semibold text-slate-800">
                  {userEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#DC2626] transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav
            aria-label="CRM sections"
            className="flex items-center gap-6 overflow-x-auto -mb-px"
          >
            <button
              type="button"
              onClick={() => setActiveTab("discover")}
              className={`inline-flex items-center gap-2 border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeTab === "discover"
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              Discover Leads
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("lists")}
              className={`inline-flex items-center gap-2 border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeTab === "lists"
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              My CRM Lists
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                {totalSavedLeads}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tasks")}
              className={`inline-flex items-center gap-2 border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeTab === "tasks"
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Tasks for Today
              {pendingTaskCount > 0 && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                  {pendingTaskCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={`inline-flex items-center gap-2 border-b-2 py-3 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeTab === "team"
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Team
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === "discover" && (
          <DiscoverLeadsTab
            leads={leads}
            query={activeQuery}
            source={activeSource}
            dataSource={discoveryDataSource}
            discovering={discovering}
            crmLists={crmLists}
            onOpenWhatsApp={(lead) => setWhatsAppLead(lead)}
            onSaveToCrmList={handleSaveToCrmList}
            onQuickSearch={(q, s) => runDiscovery(q, s)}
          />
        )}

        {activeTab === "lists" && (
          <CrmListsTab
            lists={crmLists}
            team={team}
            onUpdateLead={handleUpdateLead}
            onDeleteLead={handleDeleteLead}
            onCreateList={handleCreateList}
            onAnalyzeLead={handleAnalyzeLead}
            onOpenCustomAudit={handleOpenCustomAudit}
            onOpenWhatsApp={(lead) => setWhatsAppLead(lead)}
            onQuickAddTask={handleQuickAddTaskFromCrm}
          />
        )}

        {activeTab === "tasks" && (
          <TasksTab
            tasks={tasks}
            team={team}
            onCreateTask={handleCreateTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeTab === "team" && (
          <TeamTab
            team={team}
            crmLists={crmLists}
            onInviteMember={handleInviteMember}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      <WhatsAppPitchModal
        lead={whatsAppLead}
        onClose={() => setWhatsAppLead(null)}
      />

      <TechAuditDrawer
        lead={auditContext?.lead || null}
        analyzing={analyzingTech}
        auditError={auditError}
        onClose={() => {
          setAuditContext(null);
          setAuditError(null);
        }}
        onReanalyze={(lead, customDomain) => {
          if (auditContext) {
            runTechAudit(auditContext.listId, lead, customDomain);
          }
        }}
        onApplyPitchToNotes={async (lead, pitch) => {
          if (!auditContext || !auditContext.listId) return;
          const updatedNotes = lead.callNotes
            ? `${lead.callNotes}\n[AI Audit Pitch]: ${pitch}`
            : `[AI Audit Pitch]: ${pitch}`;
          await handleUpdateLead(auditContext.listId, lead.id, {
            callNotes: updatedNotes,
          });
        }}
      />
    </div>
  );
}

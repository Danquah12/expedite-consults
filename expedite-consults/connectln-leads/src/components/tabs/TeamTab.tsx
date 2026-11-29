"use client";

import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Target,
  UserPlus,
  Users,
} from "lucide-react";
import type { CrmList, TeamMember } from "@/lib/types";

interface TeamTabProps {
  team: TeamMember[];
  crmLists: CrmList[];
  onInviteMember: (payload: {
    name: string;
    email: string;
    role: TeamMember["role"];
    monthlyQuota: number;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function TeamTab({ team, crmLists, onInviteMember }: TeamTabProps) {
  const [showInvite, setShowInvite] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Account Executive");
  const [monthlyQuota, setMonthlyQuota] = useState(12);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const allSavedLeads = crmLists.flatMap((l) => l.leads);
  const totalQuota = team.reduce((sum, m) => sum + m.monthlyQuota, 0);
  const totalWon = team.reduce((sum, m) => sum + m.wonDeals, 0);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const result = await onInviteMember({ name, email, role, monthlyQuota });
    if (!result.ok) {
      setError(result.error || "Unable to invite member.");
      return;
    }
    setSuccessMsg(`Invitation sent to ${name} (${email}).`);
    setName("");
    setEmail("");
    setShowInvite(false);
  }

  return (
    <div className="space-y-5">
      {/* Header + KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active Sales Reps
            </p>
            <p className="mt-1.5 text-3xl font-bold text-slate-900">
              {team.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              ConnectLn agency outreach seats
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Team Monthly Quota
            </p>
            <p className="mt-1.5 text-3xl font-bold text-[#2563EB]">
              {totalWon} / {totalQuota}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Closed deals vs monthly target
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
            <Target className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              CRM Leads Assigned
            </p>
            <p className="mt-1.5 text-3xl font-bold text-[#EA580C]">
              {allSavedLeads.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across {crmLists.length} active CRM list(s)
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
            <Award className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Team Directory &amp; Quotas
          </h2>
          <p className="text-xs text-slate-500">
            Assign CRM leads and track monthly agency close targets
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInvite((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Invite Team Member
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          {successMsg}
        </div>
      )}

      {/* Invite Form */}
      {showInvite && (
        <form
          onSubmit={handleInvite}
          className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">
            Invite Sales Rep to ConnectLn CRM
          </h3>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@connectln.app"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as TeamMember["role"])}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
              >
                <option value="Account Executive">Account Executive</option>
                <option value="SDR">SDR</option>
                <option value="Growth Strategist">Growth Strategist</option>
                <option value="Super Admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Deal Quota
              </label>
              <input
                type="number"
                min={1}
                value={monthlyQuota}
                onChange={(e) => setMonthlyQuota(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowInvite(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Send Invite
            </button>
          </div>
        </form>
      )}

      {/* Team Member Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {team.map((member) => {
          const assignedLeads = allSavedLeads.filter(
            (l) => l.assignedTo.toLowerCase() === member.name.toLowerCase()
          );
          const pipelineWon = assignedLeads.filter(
            (l) => l.status === "Won"
          ).length;
          const pct = Math.min(
            100,
            Math.round((member.wonDeals / Math.max(1, member.monthlyQuota)) * 100)
          );
          const initials = member.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <div
              key={member.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white shadow-2xs"
                    style={{ backgroundColor: member.avatarColor }}
                  >
                    {initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {member.name}
                      </h3>
                      {member.role === "Super Admin" && (
                        <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-500">
                      {member.role}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    member.status === "Active"
                      ? "bg-[#ECFDF5] text-[#10B981] border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {member.status}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span>{member.email}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 border border-slate-100 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">Assigned Leads</p>
                  <p className="text-base font-bold text-slate-900">
                    {assignedLeads.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Pipeline Won</p>
                  <p className="text-base font-bold text-[#10B981]">
                    {pipelineWon}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Monthly Quota</p>
                  <p className="text-base font-bold text-[#2563EB]">
                    {member.wonDeals}/{member.monthlyQuota}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">Quota Attainment</span>
                  <span className="text-[#2563EB]">{pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

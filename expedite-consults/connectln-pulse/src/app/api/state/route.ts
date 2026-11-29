import { NextResponse } from "next/server";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { AdminSettings, MarketingCampaign, ProjectStage, StudioProject } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json(db);
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      action?:
        | "markNotificationsRead"
        | "updateAdmin"
        | "updateProjectStage"
        | "addProject"
        | "toggleCampaign"
        | "addCampaign";
      admin?: Partial<AdminSettings>;
      projectId?: string;
      stage?: ProjectStage;
      progress?: number;
      project?: Partial<StudioProject>;
      campaignId?: string;
      campaign?: Partial<MarketingCampaign>;
    };

    const updated = await updateDatabase((db) => {
      if (body.action === "markNotificationsRead") {
        db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
      } else if (body.action === "updateAdmin" && body.admin) {
        db.admin = { ...db.admin, ...body.admin };
      } else if (body.action === "updateProjectStage" && body.projectId && body.stage) {
        db.projects = db.projects.map((p) =>
          p.id === body.projectId
            ? {
                ...p,
                stage: body.stage ?? p.stage,
                progress: typeof body.progress === "number" ? body.progress : p.progress,
                launchReadiness: body.stage === "Live" ? "Ready" : p.launchReadiness,
              }
            : p
        );
      } else if (body.action === "addProject" && body.project?.name) {
        const nextProject: StudioProject = {
          id: `proj-${Date.now()}`,
          name: body.project.name.trim(),
          client: body.project.client?.trim() || "ConnectLn Ecosystem",
          domainUrl: body.project.domainUrl?.trim() || "staging.connectln.app",
          stage: body.project.stage ?? "Discovery",
          progress: body.project.progress ?? 25,
          launchReadiness: "In Progress",
          lead: body.project.lead?.trim() || "Marcus Vance",
          targetLaunch: body.project.targetLaunch || "2026-12-15",
          summary: body.project.summary?.trim() || "New ConnectLn build initialized.",
        };
        db.projects.unshift(nextProject);
      } else if (body.action === "toggleCampaign" && body.campaignId) {
        db.campaigns = db.campaigns.map((c) =>
          c.id === body.campaignId
            ? { ...c, status: c.status === "Active" ? "Paused" : "Active" }
            : c
        );
      } else if (body.action === "addCampaign" && body.campaign?.name) {
        const nextCamp: MarketingCampaign = {
          id: `camp-${Date.now()}`,
          name: body.campaign.name.trim(),
          channel: body.campaign.channel ?? "Cold Email",
          status: "Active",
          leadsGenerated: 0,
          conversionRate: 0,
          monthlySpendUsd: Number(body.campaign.monthlySpendUsd) || 0,
          targetAudience: body.campaign.targetAudience?.trim() || "SaaS & web founders",
        };
        db.campaigns.unshift(nextCamp);
      }
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid state update." }, { status: 400 });
  }
}

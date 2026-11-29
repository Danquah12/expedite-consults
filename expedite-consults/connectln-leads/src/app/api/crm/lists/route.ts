import { NextRequest, NextResponse } from "next/server";
import { readDatabase, writeDatabase } from "@/lib/storage";
import type { CrmLead, DiscoveredLead, PipelineStatus } from "@/lib/types";

export async function GET() {
  const db = readDatabase();
  return NextResponse.json({ lists: db.crmLists });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      listName?: string;
      leads?: DiscoveredLead[];
      defaultAssignee?: string;
    };

    const listName = (body.listName || "").trim();
    if (!listName) {
      return NextResponse.json(
        { error: "List name is required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    let targetList = db.crmLists.find(
      (l) => l.name.toLowerCase() === listName.toLowerCase()
    );

    if (!targetList) {
      targetList = {
        id: `list-${Date.now()}`,
        name: listName,
        createdAt: new Date().toISOString(),
        leads: [],
      };
      db.crmLists.unshift(targetList);
    }

    const incoming = Array.isArray(body.leads) ? body.leads : [];
    const today = new Date().toISOString().slice(0, 10);
    let addedCount = 0;

    for (const item of incoming) {
      const exists = targetList.leads.some((existing) => existing.id === item.id);
      if (!exists) {
        const crmLead: CrmLead = {
          ...item,
          status: "New",
          followUpDate: today,
          assignedTo: body.defaultAssignee || "Admin ConnectLn",
          callNotes: "",
          savedAt: new Date().toISOString(),
          techAudit: null,
        };
        targetList.leads.unshift(crmLead);
        addedCount++;
      }
    }

    writeDatabase(db);
    return NextResponse.json({
      ok: true,
      addedCount,
      list: targetList,
      lists: db.crmLists,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save leads to CRM list." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      listId?: string;
      leadId?: string;
      status?: PipelineStatus;
      followUpDate?: string;
      assignedTo?: string;
      callNotes?: string;
    };

    if (!body.listId || !body.leadId) {
      return NextResponse.json(
        { error: "listId and leadId are required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const targetList = db.crmLists.find((l) => l.id === body.listId);
    if (!targetList) {
      return NextResponse.json({ error: "List not found." }, { status: 404 });
    }

    const targetLead = targetList.leads.find((l) => l.id === body.leadId);
    if (!targetLead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    if (body.status !== undefined) targetLead.status = body.status;
    if (body.followUpDate !== undefined) targetLead.followUpDate = body.followUpDate;
    if (body.assignedTo !== undefined) targetLead.assignedTo = body.assignedTo;
    if (body.callNotes !== undefined) targetLead.callNotes = body.callNotes;

    writeDatabase(db);
    return NextResponse.json({ ok: true, lead: targetLead, lists: db.crmLists });
  } catch {
    return NextResponse.json(
      { error: "Failed to update CRM lead." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const listId = searchParams.get("listId");
    const leadId = searchParams.get("leadId");

    if (!listId) {
      return NextResponse.json(
        { error: "listId is required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    if (leadId) {
      const targetList = db.crmLists.find((l) => l.id === listId);
      if (!targetList) {
        return NextResponse.json({ error: "List not found." }, { status: 404 });
      }
      targetList.leads = targetList.leads.filter((l) => l.id !== leadId);
    } else {
      db.crmLists = db.crmLists.filter((l) => l.id !== listId);
    }

    writeDatabase(db);
    return NextResponse.json({ ok: true, lists: db.crmLists });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete CRM entry." },
      { status: 500 }
    );
  }
}

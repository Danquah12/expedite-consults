import { NextResponse } from "next/server";
import { readDatabase, updateDatabase } from "@/lib/storage";
import type { TaskPriority, TaskStatus, TrackerTask } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({ tasks: db.tasks });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      project?: string;
      priority?: TaskPriority;
      status?: TaskStatus;
      dueDate?: string;
      assignee?: string;
    };

    const title = (body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }

    const newTask: TrackerTask = {
      id: `task-${Date.now()}`,
      title,
      project: (body.project ?? "").trim() || "ConnectLn Pulse",
      priority: body.priority ?? "Medium",
      status: body.status ?? "Todo",
      dueDate: body.dueDate || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
      assignee: (body.assignee ?? "").trim() || "Marcus Vance",
    };

    const updated = await updateDatabase((db) => {
      db.tasks.unshift(newTask);
    });

    return NextResponse.json({ task: newTask, tasks: updated.tasks }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid task payload." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      title?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Task id is required." }, { status: 400 });
    }

    const updated = await updateDatabase((db) => {
      db.tasks = db.tasks.map((task) => {
        if (task.id !== body.id) return task;
        return {
          ...task,
          status: body.status ?? task.status,
          priority: body.priority ?? task.priority,
          title: body.title?.trim() || task.title,
        };
      });
    });

    return NextResponse.json({ tasks: updated.tasks });
  } catch {
    return NextResponse.json({ error: "Invalid task update." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  let id = searchParams.get("id");

  if (!id) {
    try {
      const body = (await request.json()) as { id?: string };
      id = body.id ?? null;
    } catch {
      id = null;
    }
  }

  if (!id) {
    return NextResponse.json({ error: "Missing task id." }, { status: 400 });
  }

  const updated = await updateDatabase((db) => {
    db.tasks = db.tasks.filter((task) => task.id !== id);
  });

  return NextResponse.json({ tasks: updated.tasks });
}

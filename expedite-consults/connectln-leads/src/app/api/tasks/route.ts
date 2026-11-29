import { NextRequest, NextResponse } from "next/server";
import { readDatabase, writeDatabase } from "@/lib/storage";
import type { FollowUpTask, TaskPriority } from "@/lib/types";

export async function GET() {
  const db = readDatabase();
  return NextResponse.json({ tasks: db.tasks });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      title?: string;
      businessName?: string;
      listName?: string;
      dueDate?: string;
      dueTime?: string;
      priority?: TaskPriority;
      assignedTo?: string;
      notes?: string;
    };

    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Task title is required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const newTask: FollowUpTask = {
      id: `task-${Date.now()}`,
      title,
      businessName: (body.businessName || "General Prospect").trim(),
      listName: (body.listName || "plumbers in maryland").trim(),
      dueDate: body.dueDate || new Date().toISOString().slice(0, 10),
      dueTime: body.dueTime || "11:00 AM",
      priority: body.priority || "Medium",
      assignedTo: body.assignedTo || "Admin ConnectLn",
      completed: false,
      notes: (body.notes || "").trim(),
      createdAt: new Date().toISOString(),
    };

    db.tasks.unshift(newTask);
    writeDatabase(db);

    return NextResponse.json({ ok: true, task: newTask, tasks: db.tasks });
  } catch {
    return NextResponse.json(
      { error: "Failed to create task." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: string;
      completed?: boolean;
      priority?: TaskPriority;
      assignedTo?: string;
      dueDate?: string;
      notes?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Task id is required." }, { status: 400 });
    }

    const db = readDatabase();
    const task = db.tasks.find((t) => t.id === body.id);
    if (!task) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    if (body.completed !== undefined) task.completed = body.completed;
    if (body.priority !== undefined) task.priority = body.priority;
    if (body.assignedTo !== undefined) task.assignedTo = body.assignedTo;
    if (body.dueDate !== undefined) task.dueDate = body.dueDate;
    if (body.notes !== undefined) task.notes = body.notes;

    writeDatabase(db);
    return NextResponse.json({ ok: true, task, tasks: db.tasks });
  } catch {
    return NextResponse.json(
      { error: "Failed to update task." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Task id is required." }, { status: 400 });
    }

    const db = readDatabase();
    db.tasks = db.tasks.filter((t) => t.id !== id);
    writeDatabase(db);

    return NextResponse.json({ ok: true, tasks: db.tasks });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete task." },
      { status: 500 }
    );
  }
}

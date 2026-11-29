"use client";

import React, { useState } from "react";
import { Plus, Trash2, CheckCircle2, Circle, Clock } from "lucide-react";
import type { TaskPriority, TaskStatus, TrackerTask } from "@/lib/types";

interface TasksBoardProps {
  initialTasks: TrackerTask[];
}

const STATUS_OPTIONS: TaskStatus[] = ["Todo", "In Progress", "Blocked", "Done"];
const PRIORITY_OPTIONS: TaskPriority[] = ["Urgent", "High", "Medium", "Low"];

export default function TasksBoard({ initialTasks }: TasksBoardProps) {
  const [tasks, setTasks] = useState<TrackerTask[]>(initialTasks);
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("ConnectLn Pulse");
  const [priority, setPriority] = useState<TaskPriority>("High");
  const [assignee, setAssignee] = useState("Marcus Vance");
  const [filterStatus, setFilterStatus] = useState<TaskStatus | "All">("All");

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, project, priority, assignee, status: "Todo" }),
    });
    if (res.ok) {
      const data = (await res.json()) as { tasks: TrackerTask[] };
      setTasks(data.tasks);
      setTitle("");
    }
  };

  const handleUpdateStatus = async (id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { tasks: TrackerTask[] };
      setTasks(data.tasks);
    }
  };

  const handleDeleteTask = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    const res = await fetch(`/api/tasks?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { tasks: TrackerTask[] };
      setTasks(data.tasks);
    }
  };

  const visibleTasks =
    filterStatus === "All" ? tasks : tasks.filter((t) => t.status === filterStatus);

  const priorityBadge = (p: TaskPriority) => {
    switch (p) {
      case "Urgent":
        return "border-red-500/30 bg-red-500/10 text-red-400";
      case "High":
        return "border-amber-500/30 bg-amber-500/10 text-amber-400";
      case "Medium":
        return "border-sky-500/25 bg-sky-500/10 text-sky-400";
      default:
        return "border-[#262E3F] bg-[#0A0D13] text-zinc-400";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">My tasks</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Action items tied to uptime alerts, broken link remediation, and client milestones.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["All", ...STATUS_OPTIONS] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filterStatus === status
                  ? "border-[#2B3548] bg-[#161B28] text-zinc-50"
                  : "border-transparent text-zinc-400 hover:bg-[#11151F] hover:text-zinc-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Create Bar */}
      <form
        onSubmit={handleAddTask}
        className="grid gap-3 rounded-xl border border-[#1D2330] bg-[#11151F] p-4 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a priority task (e.g. Fix A11y contrast on fit.connectln.app)..."
          className="sm:col-span-5 rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/40 focus:outline-none"
        />
        <input
          type="text"
          value={project}
          onChange={(e) => setProject(e.target.value)}
          placeholder="Project"
          className="sm:col-span-2 rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="sm:col-span-2 rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
        >
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder="Assignee"
          className="sm:col-span-1 rounded-lg border border-[#262E3F] bg-[#0A0D13] px-2.5 py-2 text-xs text-zinc-100 focus:outline-none"
        />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Task
        </button>
      </form>

      {/* Task List */}
      <div className="overflow-hidden rounded-xl border border-[#1D2330] bg-[#11151F]">
        <div className="divide-y divide-[#1D2330]">
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#141925]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateStatus(task.id, task.status === "Done" ? "Todo" : "Done")
                  }
                  className="mt-0.5 shrink-0 text-zinc-400 hover:text-emerald-400"
                  aria-label="Toggle task completion"
                >
                  {task.status === "Done" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : task.status === "In Progress" ? (
                    <Clock className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-medium ${
                      task.status === "Done" ? "text-zinc-500 line-through" : "text-zinc-100"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    {task.project} · {task.assignee} · Due{" "}
                    <span className="font-mono">{task.dueDate}</span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${priorityBadge(
                    task.priority
                  )}`}
                >
                  {task.priority}
                </span>

                <select
                  value={task.status}
                  onChange={(e) => handleUpdateStatus(task.id, e.target.value as TaskStatus)}
                  className="rounded-lg border border-[#262E3F] bg-[#0A0D13] px-2.5 py-1 text-xs text-zinc-200 focus:outline-none"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleDeleteTask(task.id)}
                  className="rounded-md p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {visibleTasks.length === 0 && (
            <div className="py-10 text-center text-xs text-zinc-500">
              No tasks in this status view.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

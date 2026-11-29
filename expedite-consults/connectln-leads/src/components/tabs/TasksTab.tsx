"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { FollowUpTask, TaskPriority, TeamMember } from "@/lib/types";

interface TasksTabProps {
  tasks: FollowUpTask[];
  team: TeamMember[];
  onCreateTask: (payload: {
    title: string;
    businessName: string;
    listName: string;
    dueDate: string;
    dueTime: string;
    priority: TaskPriority;
    assignedTo: string;
    notes: string;
  }) => Promise<void>;
  onToggleTask: (id: string, completed: boolean) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}

type TaskFilter = "all" | "pending" | "completed" | "high";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  High: "border-red-200 bg-red-50 text-[#DC2626]",
  Medium: "border-orange-200 bg-orange-50 text-[#EA580C]",
  Low: "border-slate-200 bg-slate-100 text-slate-600",
};

export function TasksTab({
  tasks,
  team,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}: TasksTabProps) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [dueDate, setDueDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [dueTime, setDueTime] = useState("11:30 AM");
  const [priority, setPriority] = useState<TaskPriority>("High");
  const [assignedTo, setAssignedTo] = useState(
    team[0]?.name || "Admin ConnectLn"
  );
  const [notes, setNotes] = useState("");

  const filteredTasks = useMemo(() => {
    if (filter === "pending") return tasks.filter((t) => !t.completed);
    if (filter === "completed") return tasks.filter((t) => t.completed);
    if (filter === "high")
      return tasks.filter((t) => t.priority === "High" && !t.completed);
    return tasks;
  }, [tasks, filter]);

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateTask({
      title: title.trim(),
      businessName: businessName.trim() || "General Lead",
      listName: "plumbers in maryland",
      dueDate,
      dueTime,
      priority,
      assignedTo,
      notes: notes.trim(),
    });
    setTitle("");
    setBusinessName("");
    setNotes("");
    setShowForm(false);
  }

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Tasks for Today</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {pendingCount} pending follow-ups · {completedCount} completed today
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: `All (${tasks.length})` },
              { key: "pending", label: `Pending (${pendingCount})` },
              { key: "completed", label: `Completed (${completedCount})` },
              { key: "high", label: "High Priority" },
            ] as { key: TaskFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filter === item.key
                  ? "bg-[#2563EB] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Follow-up Task
          </button>
        </div>
      </div>

      {/* New Task Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">
            Schedule Follow-up Task
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Task Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Call owner with SEO audit deck"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Alpha Plumbing"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign To
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                {team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Time Slot
              </label>
              <input
                type="text"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                placeholder="11:30 AM"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Call / Outreach Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key talking points or deliverables..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Task Cards */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            No follow-up tasks in this view. Click{" "}
            <span className="font-semibold text-[#2563EB]">
              New Follow-up Task
            </span>{" "}
            to add one.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-white p-4 shadow-2xs transition ${
                task.completed
                  ? "border-slate-200/80 bg-slate-50/70 opacity-75"
                  : "border-slate-200 hover:border-blue-200"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id, !task.completed)}
                  aria-label={
                    task.completed ? "Mark task pending" : "Mark task complete"
                  }
                  className="mt-0.5 text-slate-400 hover:text-[#10B981] cursor-pointer"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-sm font-semibold ${
                        task.completed
                          ? "line-through text-slate-500"
                          : "text-slate-900"
                      }`}
                    >
                      {task.title}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLES[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="font-semibold text-[#2563EB]">
                      {task.businessName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {task.dueDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {task.dueTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                      {task.assignedTo}
                    </span>
                  </div>

                  {task.notes && (
                    <p className="mt-1.5 text-xs text-slate-600">{task.notes}</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-red-50 hover:text-[#DC2626] transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

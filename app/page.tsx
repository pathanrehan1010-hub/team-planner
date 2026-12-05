"use client";

import { useCallback, useEffect, useState } from "react";

type Status = "To do" | "Doing" | "Done";
type Space = "Personal" | "Team";
type Role = "Owner" | "Member" | "Guest";

type Task = {
  id: number;
  title: string;
  dueDate: string;
  status: Status;
};

type SavedTasks = {
  personal: Task[];
  team: Task[];
};

// API TESTING SWITCH
// true = Always show API error
// false = Normal 20% random failure
const FORCE_API_FAILURE = false;

// DEFAULT PERSONAL TASKS
const defaultPersonal: Task[] = [
  {
    id: 1,
    title: "Complete portfolio website",
    dueDate: "2026-12-06",
    status: "Doing",
  },
  {
    id: 2,
    title: "Learn TypeScript basics",
    dueDate: "2026-12-07",
    status: "To do",
  },
  {
    id: 3,
    title: "Update project documentation",
    dueDate: "2026-12-05",
    status: "Done",
  },
];

// DEFAULT TEAM TASKS
const defaultTeam: Task[] = [
  {
    id: 4,
    title: "Prepare team project plan",
    dueDate: "2026-12-07",
    status: "Doing",
  },
  {
    id: 5,
    title: "Review design concepts",
    dueDate: "2026-12-08",
    status: "To do",
  },
];

// FAKE API FUNCTION
async function fakeApiGetTasks(): Promise<SavedTasks> {
  // 1 SECOND DELAY
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // API FAILURE TEST
  if (FORCE_API_FAILURE || Math.random() < 0.2) {
    throw new Error(
      "Something went wrong. Please try again."
    );
  }

  const savedPersonal = localStorage.getItem(
    "team-planner-personal"
  );

  const savedTeam = localStorage.getItem(
    "team-planner-team"
  );

  const personal: unknown = savedPersonal
    ? JSON.parse(savedPersonal)
    : defaultPersonal;

  const team: unknown = savedTeam
    ? JSON.parse(savedTeam)
    : defaultTeam;

  if (!Array.isArray(personal) || !Array.isArray(team)) {
    throw new Error("Invalid task data. Please retry.");
  }

  return {
    personal: personal as Task[],
    team: team as Task[],
  };
}

export default function Home() {
  const [space, setSpace] = useState<Space>("Personal");
  const [role, setRole] = useState<Role>("Owner");

  const [personalTasks, setPersonalTasks] =
    useState<Task[]>(defaultPersonal);

  const [teamTasks, setTeamTasks] =
    useState<Task[]>(defaultTeam);

  const [loaded, setLoaded] = useState(false);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<Status>("To do");

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [message, setMessage] = useState("");

  // FAKE API LOAD AND RETRY
  const loadTasks = useCallback(async () => {
    setApiLoading(true);
    setApiError("");

    try {
      const data = await fakeApiGetTasks();

      setPersonalTasks(data.personal);
      setTeamTasks(data.team);

      setLoaded(true);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Failed to load tasks."
      );
    } finally {
      setApiLoading(false);
    }
  }, []);

  // INITIAL API REQUEST
  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  // SAVE TASKS TO LOCAL STORAGE
  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(
        "team-planner-personal",
        JSON.stringify(personalTasks)
      );

      localStorage.setItem(
        "team-planner-team",
        JSON.stringify(teamTasks)
      );
    } catch (error) {
      console.error("Saving error:", error);
      setMessage(
        "Unable to save data. Check browser storage."
      );
    }
  }, [personalTasks, teamTasks, loaded]);

  // CURRENT SPACE TASKS
  const tasks =
    space === "Personal"
      ? personalTasks
      : teamTasks;

  // UPDATE TASKS
  const updateTasks = (updated: Task[]) => {
    if (space === "Personal") {
      setPersonalTasks(updated);
    } else {
      setTeamTasks(updated);
    }
  };

  // RESET FORM
  const resetForm = () => {
    setTitle("");
    setDueDate("");
    setStatus("To do");
    setEditingId(null);
  };

  // ADD AND EDIT TASK
  const handleSubmit = (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!loaded || apiLoading) return;

    if (role === "Guest") {
      setMessage("Guests can only view tasks.");
      return;
    }

    if (!title.trim() || !dueDate) {
      setMessage(
        "Please enter task title and due date."
      );
      return;
    }

    if (editingId !== null) {
      updateTasks(
        tasks.map((task) =>
          task.id === editingId
            ? {
                ...task,
                title: title.trim(),
                dueDate,
                status,
              }
            : task
        )
      );

      setMessage("Task updated successfully!");
    } else {
      if (tasks.length >= 5) {
        setMessage(
          "Upgrade required! Maximum 5 tasks allowed."
        );
        return;
      }

      updateTasks([
        ...tasks,
        {
          id: Date.now(),
          title: title.trim(),
          dueDate,
          status,
        },
      ]);

      setMessage("Task added successfully!");
    }

    resetForm();
  };

  // EDIT TASK
  const editTask = (task: Task) => {
    if (role === "Guest") {
      setMessage("Guests can only view tasks.");
      return;
    }

    setEditingId(task.id);
    setTitle(task.title);
    setDueDate(task.dueDate);
    setStatus(task.status);
    setMessage("");
  };

  // DELETE TASK
  const deleteTask = (id: number) => {
    if (role !== "Owner") {
      setMessage("Only Owner can delete tasks.");
      return;
    }

    updateTasks(
      tasks.filter((task) => task.id !== id)
    );

    setMessage("Task deleted successfully!");
  };

  // COMPLETE TASK
  const completeTask = (id: number) => {
    if (role === "Guest") {
      setMessage("Guests can only view tasks.");
      return;
    }

    updateTasks(
      tasks.map((task) =>
        task.id === id
          ? { ...task, status: "Done" }
          : task
      )
    );

    setMessage("Task completed successfully!");
  };

  // TASK STATISTICS
  const completed = tasks.filter(
    (task) => task.status === "Done"
  ).length;

  const pending = tasks.filter(
    (task) => task.status === "To do"
  ).length;

  const doing = tasks.filter(
    (task) => task.status === "Doing"
  ).length;

  // LOADING AND ERROR SCREEN
  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-5">

        <div className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">

          {apiLoading ? (
            <>
              <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

              <h2 className="text-xl font-bold">
                Loading Team Planner
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Please wait while we load your tasks...
              </p>
            </>
          ) : (
            <>
              <div className="mb-4 text-4xl">
                ⚠️
              </div>

              <h2 className="text-xl font-bold text-red-600">
                Failed to Load Tasks
              </h2>

              <p className="mt-3 text-sm text-slate-500">
                {apiError}
              </p>

              <button
                onClick={() => void loadTasks()}
                className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                ↻ Retry
              </button>
            </>
          )}

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">

      {/* SIDEBAR */}
      <aside className="w-full border-b bg-white p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">

        <h1 className="text-2xl font-bold text-indigo-600">
          ◈ TeamPlanner
        </h1>

        <p className="mb-5 mt-7 text-xs font-bold text-slate-400">
          WORKSPACE
        </p>

        {/* SPACE SWITCH */}
        <div className="flex gap-2 md:flex-col">

          {(["Personal", "Team"] as const).map((item) => (
            <button
              key={item}
              onClick={() => {
                setSpace(item);
                resetForm();
                setMessage("");
              }}
              className={`rounded-xl p-3 text-left ${
                space === item
                  ? "bg-indigo-100 font-semibold text-indigo-700"
                  : "hover:bg-slate-100"
              }`}
            >
              {item === "Personal" ? "◉" : "◈"}{" "}
              {item} Space
            </button>
          ))}

        </div>

        {/* ROLE SELECTOR */}
        <div className="mt-8">

          <label className="mb-2 block text-sm font-semibold">
            Select Role
          </label>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role);
              resetForm();
              setMessage("");
            }}
            className="w-full rounded-xl border p-3"
          >
            <option value="Owner">Owner</option>
            <option value="Member">Member</option>
            <option value="Guest">Guest</option>
          </select>

        </div>

        <div className="mt-8 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-700">
          Organize your work and achieve your goals!
        </div>

      </aside>

      {/* MAIN DASHBOARD */}
      <main className="min-w-0 flex-1 p-5 md:p-10">

        {/* HEADER */}
        <header className="mb-8">

          <p className="text-sm text-slate-400">
            Workspace / {space}
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            {space} Dashboard
          </h2>

          <p className="mt-2 text-slate-500">
            Manage your tasks and track your progress.
          </p>

        </header>

        {/* STATISTICS */}
        <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">

          {[
            {
              name: "Total Tasks",
              value: tasks.length,
              icon: "📋",
            },
            {
              name: "To Do",
              value: pending,
              icon: "📝",
            },
            {
              name: "Doing",
              value: doing,
              icon: "⏳",
            },
            {
              name: "Done",
              value: completed,
              icon: "✅",
            },
          ].map((item) => (

            <div
              key={item.name}
              className="rounded-2xl border bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">
                {item.icon} {item.name}
              </p>

              <h3 className="mt-3 text-3xl font-bold">
                {item.value}
              </h3>
            </div>

          ))}

        </section>

        {/* TASK MANAGEMENT */}
        <section className="mt-8 rounded-2xl border bg-white p-5 shadow-sm md:p-7">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h3 className="text-xl font-bold">
                Task Management
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                {tasks.length} of 5 tasks used
              </p>
            </div>

            <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
              {space} Space
            </span>

          </div>

          {/* MESSAGE */}
          {message && (
            <div className="mb-5 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
              {message}
            </div>
          )}

          {/* ADD TASK FORM */}
          {role !== "Guest" && (

            <form
              onSubmit={handleSubmit}
              className="mb-8 space-y-4 rounded-xl bg-slate-50 p-4"
            >

              <h4 className="font-semibold">
                {editingId !== null
                  ? "Edit Task"
                  : "Add New Task"}
              </h4>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter task title"
                className="w-full rounded-xl border bg-white p-3 outline-none focus:border-indigo-500"
                maxLength={100}
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">

                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border bg-white p-3"
                  required
                />

                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as Status)
                  }
                  className="w-full rounded-xl border bg-white p-3"
                >
                  <option value="To do">To do</option>
                  <option value="Doing">Doing</option>
                  <option value="Done">Done</option>
                </select>

              </div>

              <div className="flex flex-wrap gap-3">

                <button
                  type="submit"
                  disabled={apiLoading}
                  className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {editingId !== null
                    ? "Update Task"
                    : "Add Task"}
                </button>

                {editingId !== null && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border px-5 py-3"
                  >
                    Cancel
                  </button>
                )}

              </div>

            </form>

          )}

          {/* TASK LIST */}
          <div className="space-y-3">

            {tasks.length === 0 ? (

              <div className="rounded-xl border border-dashed p-8 text-center">

                <div className="mb-3 text-4xl">
                  📭
                </div>

                <h4 className="font-semibold">
                  No tasks yet
                </h4>

                <p className="mt-2 text-sm text-slate-400">
                  Add your first task to get started!
                </p>

              </div>

            ) : (

              tasks.map((task) => (

                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
                >

                  <div className="min-w-0 flex-1">

                    <h4 className="break-words font-semibold">
                      {task.title}
                    </h4>

                    <p className="mt-1 text-xs text-slate-400">
                      Due: {task.dueDate}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        task.status === "Done"
                          ? "bg-green-100 text-green-700"
                          : task.status === "Doing"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {task.status}
                    </span>

                  </div>

                  {role !== "Guest" && (

                    <div className="flex flex-wrap gap-2">

                      <button
                        onClick={() => editTask(task)}
                        className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700"
                      >
                        Edit
                      </button>

                      {task.status !== "Done" && (
                        <button
                          onClick={() => completeTask(task.id)}
                          className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700"
                        >
                          Complete
                        </button>
                      )}

                      {role === "Owner" && (
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                        >
                          Delete
                        </button>
                      )}

                    </div>

                  )}

                </div>

              ))

            )}

          </div>

        </section>

        <footer className="mt-8 text-center text-xs text-slate-400">
          TeamPlanner © 2026
        </footer>

      </main>
    </div>
  );
}
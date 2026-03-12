"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getUserCourses, createCourse, joinCourse } from "@/lib/courses";

interface Course {
  id: string;
  name: string;
  join_code: string;
  created_at: string;
}

export default function DashboardPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function loadCourses() {
    setError(null);
    try {
      const data = await getUserCourses();
      setCourses((data as unknown as Course[]) ?? []);
    } catch {
      setError("Failed to load courses. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">My Courses</h1>
        <div className="flex gap-3">
          <button
            onClick={() => { setShowCreate(true); setShowJoin(false); }}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
          >
            Create Course
          </button>
          <button
            onClick={() => { setShowJoin(true); setShowCreate(false); }}
            className="rounded-md border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-200 transition-colors"
          >
            Join Course
          </button>
        </div>
      </div>

      {showCreate && (
        <CreateCourseForm
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); loadCourses(); }}
        />
      )}

      {showJoin && (
        <JoinCourseForm
          onClose={() => setShowJoin(false)}
          onJoined={() => { setShowJoin(false); loadCourses(); }}
        />
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse rounded-lg border border-gray-200 dark:border-gray-700 p-5">              <div className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="mt-3 h-4 w-1/3 rounded bg-gray-100 dark:bg-gray-600" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-6 text-center">
          <p className="text-red-700 dark:text-red-400">{error}</p>
          <button onClick={() => { setLoading(true); loadCourses(); }} className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">Retry</button>
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400 text-lg">No courses yet</p>
          <p className="text-gray-400 dark:text-gray-500 mt-1">Create a course or join one with a code.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/course/${course.id}`}
              className="block rounded-lg border border-gray-200 dark:border-gray-700 dark:bg-gray-800/30 p-5 hover:border-gray-400 dark:hover:border-gray-500 hover:shadow-sm transition-all"
            >
              <h2 className="text-lg font-semibold">{course.name}</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Join code: <span className="font-mono font-medium text-gray-700 dark:text-gray-300">{course.join_code}</span>
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Create Course Form ─── */

function CreateCourseForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const course = await createCourse(name);
      setCreatedCode(course.join_code);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create course");
    } finally {
      setLoading(false);
    }
  }

  if (createdCode) {
    return (
      <div className="mb-6 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-5">
        <p className="font-medium text-green-800 dark:text-green-300">Course created!</p>
        <p className="mt-1 text-sm text-green-700 dark:text-green-400">
          Share this join code with your classmates:
        </p>
        <p className="mt-2 text-2xl font-mono font-bold text-green-900 dark:text-green-200">{createdCode}</p>
        <button
          onClick={onCreated}
          className="mt-3 rounded-md bg-green-700 px-4 py-1.5 text-sm text-white hover:bg-green-800"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Create a new course</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">&times;</button>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Course name (e.g. CS101)"
          className="flex-1 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/* ─── Join Course Form ─── */

function JoinCourseForm({
  onClose,
  onJoined,
}: {
  onClose: () => void;
  onJoined: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await joinCourse(code);
      onJoined();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid join code");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Join a course</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">&times;</button>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          type="text"
          required
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="6-character code"
          className="w-36 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 px-3 py-2 text-sm font-mono uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        <button
          type="submit"
          disabled={loading || code.length < 1}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {loading ? "Joining..." : "Join"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

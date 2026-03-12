"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getCourseDocuments, addDocument } from "@/lib/documents";
import { normalizePdfUrl } from "@/lib/pdf-utils";
import { createClient } from "@/lib/supabase-client";

interface Document {
  id: string;
  title: string;
  pdf_url: string;
  created_at: string;
}

interface Course {
  id: string;
  name: string;
  join_code: string;
}

export default function CoursePage() {
  const params = useParams();
  const courseId = params.courseId as string;
  const [documents, setDocuments] = useState<Document[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddDoc, setShowAddDoc] = useState(false);

  async function loadData() {
    setError(null);
    try {
      const supabase = createClient();
      const { data: courseData } = await supabase
        .from("courses")
        .select("id, name, join_code")
        .eq("id", courseId)
        .single();
      if (courseData) setCourse(courseData);

      const docs = await getCourseDocuments(courseId);
      setDocuments(docs ?? []);
    } catch {
      setError("Failed to load course data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-2">
        <Link href="/dashboard" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
          ← Back to Dashboard
        </Link>
      </div>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">{course?.name ?? "Course"}</h1>
          {course && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Join code: <span className="font-mono font-medium text-gray-700 dark:text-gray-300">{course.join_code}</span>
            </p>
          )}
        </div>
        <button
          onClick={() => setShowAddDoc(true)}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
        >
          Add Document
        </button>
      </div>

      {showAddDoc && (
        <AddDocumentForm
          courseId={courseId}
          onClose={() => setShowAddDoc(false)}
          onAdded={() => { setShowAddDoc(false); loadData(); }}
        />
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 px-5 py-4">
              <div>
                <div className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-700" />
                <div className="mt-2 h-3 w-24 rounded bg-gray-100 dark:bg-gray-600" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-6 text-center">
          <p className="text-red-700 dark:text-red-400">{error}</p>
          <button onClick={() => { setLoading(true); loadData(); }} className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">Retry</button>
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400 text-lg">No documents yet</p>
          <p className="text-gray-400 dark:text-gray-500 mt-1">Add a PDF document to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <Link
              key={doc.id}
              href={`/course/${courseId}/doc/${doc.id}`}
              className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 dark:bg-gray-800/30 px-5 py-4 hover:border-gray-400 dark:hover:border-gray-500 hover:shadow-sm transition-all"
            >
              <div>
                <h2 className="font-semibold">{doc.title}</h2>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  Added {new Date(doc.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className="text-gray-400 dark:text-gray-500">→</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Add Document Form ─── */

function AddDocumentForm({
  courseId,
  onClose,
  onAdded,
}: {
  courseId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [title, setTitle] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const normalizedUrl = normalizePdfUrl(pdfUrl);
      await addDocument(courseId, title, normalizedUrl);
      onAdded();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add document");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Add a document</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">&times;</button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document title (e.g. Lecture 3 Notes)"
          className="w-full rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        <input
          type="url"
          required
          value={pdfUrl}
          onChange={(e) => setPdfUrl(e.target.value)}
          placeholder="PDF URL (Google Drive, Moodle, or direct link)"
          className="w-full rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Adding..." : "Add Document"}
          </button>
        </div>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import SidePanel from "@/components/SidePanel";
import LanguageSelector from "@/components/LanguageSelector";
import { createClient } from "@/lib/supabase-client";
import {
  DEFAULT_ANNOTATION_COLOR,
  type AnnotationDraft,
} from "@/lib/annotations";

const PDFViewer = dynamic(() => import("@/components/PDFViewer"), { ssr: false });

interface DocData {
  id: string;
  title: string;
  pdf_url: string;
  course_id: string;
}

interface CourseData {
  id: string;
  name: string;
}

export default function DocViewerPage() {
  const params = useParams();
  const courseId = params.courseId as string;
  const docId = params.docId as string;

  const [doc, setDoc] = useState<DocData | null>(null);
  const [course, setCourse] = useState<CourseData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [preferredLang, setPreferredLang] = useState("en");
  const [annotationMode, setAnnotationMode] = useState(false);
  const [annotationColor, setAnnotationColor] = useState<string>(DEFAULT_ANNOTATION_COLOR);
  const [annotationDraft, setAnnotationDraft] = useState<AnnotationDraft | null>(null);
  const [annotationRefreshKey, setAnnotationRefreshKey] = useState(0);
  const [highlightedExplanationId, setHighlightedExplanationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  function handleAnnotationColorChange(color: string) {
    setAnnotationColor(color);
    setAnnotationDraft((currentDraft) =>
      currentDraft ? { ...currentDraft, color } : currentDraft
    );
  }

  function handleAnnotationDraftChange(draft: AnnotationDraft | null) {
    setAnnotationDraft(draft);
    setAnnotationMode(false);
  }

  function clearAnnotationDraft() {
    setAnnotationDraft(null);
  }

  useEffect(() => {
    async function loadData() {
      try {
        const [{ data: docData }, { data: courseData }] = await Promise.all([
          supabase.from("documents").select("*").eq("id", docId).single(),
          supabase.from("courses").select("id, name").eq("id", courseId).single(),
        ]);
        if (docData) setDoc(docData);
        if (courseData) setCourse(courseData);

        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("preferred_language")
            .eq("id", user.id)
            .single();
          if (profile?.preferred_language) {
            setPreferredLang(profile.preferred_language);
          }
        }
      } catch {
        setError("Failed to load document. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [supabase, courseId, docId]);

  useEffect(() => {
    setAnnotationDraft((currentDraft) =>
      currentDraft?.pageNumber === currentPage ? currentDraft : null
    );
    setHighlightedExplanationId(null);
  }, [currentPage]);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-2">
        <Link
          href={`/course/${courseId}`}
          className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
        >
          ← Back
        </Link>
        {course && (
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {course.name}
          </span>
        )}
        {doc && (
          <>
            <span className="text-gray-300 dark:text-gray-600">/</span>
            <span className="text-sm text-gray-600 dark:text-gray-400">{doc.title}</span>
          </>
        )}
        <button
          type="button"
          onClick={() => {
            setAnnotationMode((currentMode) => !currentMode);
            setAnnotationDraft(null);
          }}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            annotationMode
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          {annotationMode ? "Cancel annotation" : "Annotate"}
        </button>
        {annotationDraft && (
          <button
            type="button"
            onClick={clearAnnotationDraft}
            className="rounded-md border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            Clear selection
          </button>
        )}
        <div className="ml-auto">
          <LanguageSelector
            onChange={(lang) => setPreferredLang(lang)}
          />
        </div>
      </div>

      {/* Split layout — stacks vertically on mobile */}
      {error ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-6 text-center">
            <p className="text-red-700 dark:text-red-400">{error}</p>
            <Link href={`/course/${courseId}`} className="mt-3 inline-block rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">Back to Course</Link>
          </div>
        </div>
      ) : loading ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 dark:border-gray-700 border-t-black dark:border-t-white" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading document...</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
          {/* PDF Viewer — left / top panel */}
          <div className="flex-1 overflow-auto border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-4 md:border-b-0 md:border-r">
            {doc ? (
              <PDFViewer
                url={doc.pdf_url}
                documentId={docId}
                annotationMode={annotationMode}
                annotationColor={annotationColor}
                annotationDraft={annotationDraft}
                refreshKey={annotationRefreshKey}
                onAnnotationDraftChange={handleAnnotationDraftChange}
                onAnnotationHoverChange={setHighlightedExplanationId}
                onPageChange={(page) => setCurrentPage(page)}
              />
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center mt-12">No document found.</p>
            )}
          </div>

          {/* Side Panel — right / bottom panel */}
          <div className="h-[50vh] flex-shrink-0 overflow-auto md:h-auto md:w-96">
            {doc ? (
              <SidePanel
                documentId={docId}
                pageNumber={currentPage}
                preferredLanguage={preferredLang}
                annotationMode={annotationMode}
                annotationDraft={annotationDraft}
                annotationColor={annotationColor}
                highlightedExplanationId={highlightedExplanationId}
                onAnnotationColorChange={handleAnnotationColorChange}
                onClearAnnotation={clearAnnotationDraft}
                onExplanationsChanged={() =>
                  setAnnotationRefreshKey((currentKey) => currentKey + 1)
                }
              />
            ) : (
              <div className="p-4 text-gray-500 dark:text-gray-400">No document found.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

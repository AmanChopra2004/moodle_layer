import { createClient } from "./supabase-client";

export async function addDocument(
  courseId: string,
  title: string,
  pdfUrl: string
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("documents")
    .insert({
      course_id: courseId,
      title,
      pdf_url: pdfUrl,
      added_by: user.id,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getCourseDocuments(courseId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

export async function getDocument(docId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", docId)
    .single();

  if (error) throw error;
  return data;
}

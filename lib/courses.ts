import { createClient } from "./supabase-client";

function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const array = new Uint8Array(6);
  crypto.getRandomValues(array);
  for (let i = 0; i < 6; i++) {
    code += chars[array[i] % chars.length];
  }
  return code;
}

export async function createCourse(name: string) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const joinCode = generateJoinCode();

  // Insert the course (without .select() since RLS read requires enrollment)
  const { error: courseError } = await supabase
    .from("courses")
    .insert({
      name,
      join_code: joinCode,
      created_by: user.id,
    });

  if (courseError) throw courseError;

  // Look up the course we just created by join_code using RPC to bypass RLS
  // First, auto-enroll the creator so we can then read the course
  const { data: courseId } = await supabase.rpc("join_course_by_code", {
    p_join_code: joinCode,
  });

  if (!courseId) throw new Error("Failed to enroll in created course");

  // Now we're enrolled, so we can read the course
  const { data: course, error: readError } = await supabase
    .from("courses")
    .select()
    .eq("id", courseId)
    .single();

  if (readError) throw readError;

  return course;
}

export async function joinCourse(joinCode: string) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  // Use the RPC function defined in schema.sql
  const { data, error } = await supabase.rpc("join_course_by_code", {
    p_join_code: joinCode.toUpperCase().trim(),
  });

  if (error) throw error;

  return data as string; // returns course_id
}

export async function getUserCourses() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id, courses(id, name, join_code, created_at)")
    .eq("user_id", user.id)
    .order("enrolled_at", { ascending: false });

  if (error) throw error;

  // Supabase returns courses as a single object for each enrollment (many-to-one)
  // but the type system may infer it as an array. We flatten and cast accordingly.
  return (data ?? [])
    .map((enrollment) => enrollment.courses)
    .flat()
    .filter(Boolean);
}

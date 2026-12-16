"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { ProjectCategory } from "@/types";

const projectMemberRoles = new Set(["creative", "reviewer", "client"]);

export interface ProjectFormState {
  error?: string;
  success?: boolean;
}

const validCategories = new Set<ProjectCategory>([
  "campaign",
  "branding",
  "social_media",
  "web",
  "packaging",
  "photography",
  "other",
]);

function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function readProjectFields(formData: FormData) {
  const name = readText(formData, "name");
  const description = readText(formData, "description") || null;
  const rawCategory = readText(formData, "category");
  const rawDueDate = readText(formData, "dueDate");

  if (!name) return { error: "Ingresá el nombre del Project." } as const;
  if (rawCategory && !validCategories.has(rawCategory as ProjectCategory)) {
    return { error: "Elegí una categoría válida." } as const;
  }
  if (rawDueDate && !isValidDate(rawDueDate)) {
    return { error: "Ingresá una fecha válida." } as const;
  }

  return {
    values: {
      name,
      description,
      category: rawCategory ? (rawCategory as ProjectCategory) : null,
      dueDate: rawDueDate || null,
    },
  } as const;
}

function readMemberAssignments(formData: FormData) {
  const userIds = formData.getAll("memberIds");
  if (userIds.some((value) => typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))) {
    return { error: "La selección de miembros no es válida." } as const;
  }
  const assignments = userIds.map((value) => {
    const userId = value as string;
    const role = readText(formData, `memberRole_${userId}`) || "creative";
    return { userId, role };
  });
  if (assignments.some((assignment) => !projectMemberRoles.has(assignment.role))) {
    return { error: "Elegí un rol válido para cada miembro." } as const;
  }
  if (new Set(assignments.map((assignment) => assignment.userId)).size !== assignments.length) {
    return { error: "No repitas un miembro en el Project." } as const;
  }
  return { values: assignments } as const;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function revalidateProjectViews(projectId?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/projects");
  if (projectId) revalidatePath(`/projects/${projectId}`);
}

export async function createProjectAction(
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const parsed = readProjectFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const assignments = readMemberAssignments(formData);
  if ("error" in assignments) return { error: assignments.error };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Tu sesión venció. Iniciá sesión nuevamente." };

  const { data: projectId, error } = await supabase.rpc("create_project_with_members", {
    p_name: parsed.values.name,
    p_description: parsed.values.description,
    p_category: parsed.values.category,
    p_due_date: parsed.values.dueDate,
    p_member_assignments: assignments.values,
  });

  if (error || typeof projectId !== "string") {
    return { error: "No se pudo crear el Project. Revisá los datos e intentá de nuevo." };
  }

  revalidateProjectViews(projectId);
  redirect(`/projects/${projectId}`);
}

export async function updateProjectAction(
  projectId: string,
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const parsed = readProjectFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const assignments = readMemberAssignments(formData);
  if ("error" in assignments) return { error: assignments.error };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Tu sesión venció. Iniciá sesión nuevamente." };

  const { error } = await supabase.rpc("update_project_with_members", {
    p_project_id: projectId,
    p_name: parsed.values.name,
    p_description: parsed.values.description,
    p_category: parsed.values.category,
    p_due_date: parsed.values.dueDate,
    p_member_assignments: assignments.values,
  });

  if (error) {
    return { error: "No se pudo guardar el Project. Puede que ya no tengas acceso." };
  }

  revalidateProjectViews(projectId);
  redirect(`/projects/${projectId}`);
}

export async function transitionProjectStatusAction(
  projectId: string,
  previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  void previousState;
  const targetStatus = formData.get("targetStatus");
  if (targetStatus !== "completed" && targetStatus !== "archived") {
    return { error: "La transición solicitada no es válida." };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Tu sesión venció. Iniciá sesión nuevamente." };

  const { error } = await supabase.rpc("transition_project_status", {
    p_project_id: projectId,
    p_target_status: targetStatus,
  });

  if (error) {
    return { error: "No se pudo cambiar el estado del Project." };
  }

  revalidateProjectViews(projectId);
  return { success: true };
}

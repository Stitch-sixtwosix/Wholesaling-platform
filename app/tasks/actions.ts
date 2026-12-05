"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

function str(v: FormDataEntryValue | null): string | undefined {
  const s = (v as string | null)?.trim();
  return s ? s : undefined;
}
function dateOf(v: FormDataEntryValue | null): Date | undefined {
  const s = (v as string | null)?.trim();
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function createTask(formData: FormData) {
  const { orgId } = await requireUser();
  const title = str(formData.get("title"));
  if (!title) throw new Error("Title is required");

  // Linked records must belong to this organization (ids come from the form and can be edited).
  const leadId = str(formData.get("leadId"));
  const dealId = str(formData.get("dealId"));
  const ownerId = str(formData.get("ownerId"));
  if (leadId && !(await prisma.lead.findFirst({ where: { id: leadId, orgId }, select: { id: true } }))) {
    throw new Error("Lead not found");
  }
  if (dealId && !(await prisma.deal.findFirst({ where: { id: dealId, orgId }, select: { id: true } }))) {
    throw new Error("Deal not found");
  }
  if (ownerId && !(await prisma.user.findFirst({ where: { id: ownerId, orgId }, select: { id: true } }))) {
    throw new Error("Owner not found");
  }

  await prisma.task.create({
    data: {
      orgId,
      title,
      description: str(formData.get("description")),
      priority: str(formData.get("priority")) ?? "medium",
      status: str(formData.get("status")) ?? "open",
      dueDate: dateOf(formData.get("dueDate")),
      leadId,
      dealId,
      ownerId,
    },
  });

  revalidatePath("/tasks");
}

export async function toggleTask(taskId: string, done: boolean) {
  const { orgId } = await requireUser();
  await prisma.task.updateMany({
    where: { id: taskId, orgId },
    data: done
      ? { status: "done", completedAt: new Date() }
      : { status: "open", completedAt: null },
  });
  revalidatePath("/tasks");
}

export async function updateTaskStatus(taskId: string, status: string) {
  const { orgId } = await requireUser();
  await prisma.task.updateMany({
    where: { id: taskId, orgId },
    data: { status, completedAt: status === "done" ? new Date() : null },
  });
  revalidatePath("/tasks");
}

export async function deleteTask(taskId: string) {
  const { orgId } = await requireUser();
  await prisma.task.deleteMany({ where: { id: taskId, orgId } });
  revalidatePath("/tasks");
}

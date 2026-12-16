"use client";

import { useMemo, useState } from "react";

import { Select } from "@/components/ui";

import type { ProjectMemberSummary, WorkspaceMemberOption } from "../types";

const assignableRoles = [
  { value: "creative", label: "Creative" },
  { value: "reviewer", label: "Reviewer" },
  { value: "client", label: "Client" },
] as const;

type Assignment = { userId: string; role: (typeof assignableRoles)[number]["value"] };

export function ProjectMembersField({
  currentUserId,
  creatorId,
  members,
  workspaceMembers,
}: {
  currentUserId: string;
  creatorId: string;
  members: ProjectMemberSummary[];
  workspaceMembers: WorkspaceMemberOption[];
}) {
  const fixedMembers = members.filter((member) => member.role === "owner" || member.userId === creatorId);
  const initialAssignments = members.filter((member) => member.role !== "owner" && member.userId !== creatorId);
  const selectableMembers = workspaceMembers.filter((member) => !fixedMembers.some((owner) => owner.userId === member.id));
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments.map(({ userId, role }) => ({ userId, role: role as Assignment["role"] })));
  const selectedById = useMemo(() => new Map(assignments.map((assignment) => [assignment.userId, assignment.role])), [assignments]);

  function toggleMember(userId: string, checked: boolean) {
    setAssignments((previous) => checked
      ? [...previous, { userId, role: "creative" }]
      : previous.filter((assignment) => assignment.userId !== userId));
  }

  function changeRole(userId: string, role: Assignment["role"]) {
    setAssignments((previous) => previous.map((assignment) => assignment.userId === userId ? { ...assignment, role } : assignment));
  }

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1.5 text-[13px] leading-4 font-semibold text-text-primary">Members</legend>
      <p className="type-caption text-text-tertiary">Project owners stay assigned automatically. Choose Workspace members and a Project role.</p>
      {fixedMembers.map((member) => (
        <div key={member.userId} className="flex items-center justify-between gap-3 bg-background-subtle px-3 py-2">
          <span className="type-label-small truncate text-text-primary">{member.fullName}{member.userId === currentUserId ? " (you)" : ""}</span>
          <span className="type-metadata capitalize text-text-tertiary">{member.role === "owner" ? "Owner" : `${member.role} · added automatically`}</span>
        </div>
      ))}
      <div className="max-h-52 divide-y divide-border-subtle overflow-y-auto bg-background-base">
        {selectableMembers.map((member) => {
          const role = selectedById.get(member.id);
          return (
            <div key={member.id} className="flex min-h-12 items-center gap-3 px-3 py-2">
              <input
                type="checkbox"
                name="memberIds"
                value={member.id}
                checked={role !== undefined}
                onChange={(event) => toggleMember(member.id, event.target.checked)}
                className="size-4 accent-accent-default focus-visible:outline-2 focus-visible:outline-border-focus"
                aria-label={`Add ${member.fullName} to this Project`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate type-label-small text-text-primary">{member.fullName}{member.id === currentUserId ? " (you)" : ""}</span>
                <span className="type-metadata capitalize text-text-tertiary">Workspace {member.workspaceRole}</span>
              </span>
              <Select
                aria-label={`Project role for ${member.fullName}`}
                className="border-border-default bg-surface-1 text-xs"
                containerClassName="w-[116px] shrink-0"
                disabled={role === undefined}
                inputSize="sm"
                name={`memberRole_${member.id}`}
                options={assignableRoles}
                value={role ?? "creative"}
                onValueChange={(value) => changeRole(member.id, value as Assignment["role"])}
              />
            </div>
          );
        })}
        {selectableMembers.length === 0 ? <p className="p-3 type-caption text-text-tertiary">No other Workspace members are available yet.</p> : null}
      </div>
    </fieldset>
  );
}

export type CustomField = {
  id: string;
  label: string;
  value: string;
  sortOrder?: number;
};

export const SOW_STATUSES = [
  "Draft",
  "In Review",
  "Pending Signature",
  "Signed",
  "Active",
  "Completed",
  "Cancelled",
] as const;

export type SowStatus = (typeof SOW_STATUSES)[number];

export const PROJECT_STATUSES = ["Active", "On Hold", "Completed", "Archived"] as const;

export const MILESTONE_STATUSES = ["Pending", "In Progress", "Done", "Skipped"] as const;

export const DELIVERABLE_STATUSES = ["Pending", "In Progress", "Delivered", "Accepted"] as const;

export function parseCustomFields(raw: string): CustomField[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f): f is CustomField =>
        typeof f === "object" &&
        f !== null &&
        typeof f.id === "string" &&
        typeof f.label === "string" &&
        typeof f.value === "string"
    );
  } catch {
    return [];
  }
}

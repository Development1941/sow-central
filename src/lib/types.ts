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

export const TECHNOLOGY_OPTIONS = [
  ".NET",
  "Java",
  "Node.js",
  "Python",
  "React",
  "Angular",
  "Power BI",
  "Other",
] as const;

export const DATABASE_OPTIONS = [
  "SQL Server",
  "PostgreSQL",
  "MySQL",
  "Oracle",
  "MongoDB",
  "Azure SQL",
  "Other",
] as const;

export const CLIENT_OPTIONS = ["Joshua", "Rakhee/Brian"] as const;

/** Single business requirement text. Supports legacy JSON-array storage. */
export function parseBusinessRequirement(raw: string): string {
  const value = (raw || "").trim();
  if (!value || value === "[]") return "";
  if (value.startsWith("[")) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const first = parsed.find(
          (item): item is string => typeof item === "string" && item.trim().length > 0
        );
        return first?.trim() || "";
      }
    } catch {
      // treat as plain text
    }
  }
  return value;
}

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

export type EmployeeStatus = "active" | "deployed" | "on_leave" | "offline";

// ─────────────────────────────────────────────
// Access control
// ─────────────────────────────────────────────

export type Role = "super_admin" | "admin" | "manager" | "employee";

export type Permission =
  | "dashboard.view"
  | "personnel.view"
  | "personnel.create"
  | "personnel.edit"
  | "personnel.delete"
  | "regions.view"
  | "regions.create"
  | "regions.edit"
  | "regions.delete"
  | "posts.view"
  | "posts.create"
  | "posts.delete"
  | "projects.view"
  | "projects.create"
  | "projects.edit"
  | "tasks.view"
  | "tasks.create"
  | "tasks.edit"
  | "tasks.delete"
  | "chat.view"
  | "chat.send"
  | "reports.view"
  | "history.view"
  | "profile.view"
  | "profile.edit";

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string; // job title, e.g. "Backend Engineer"
  access_role: Role;
  assignment: string;
  region_id: string;
  status: EmployeeStatus;
  stack: string[];
  joined_date: string; // ISO date
}

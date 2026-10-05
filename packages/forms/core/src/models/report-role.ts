/** How someone stands to a report: its author writes it, a reviewer comments on it and moves it along, a viewer only reads it. */
export type ReportRole = "author" | "reviewer" | "viewer";

/** What a role is called where it is shown: "Author", "Reviewer", "Viewer". */
export function describeRole(role: ReportRole): string {
    return role.charAt(0).toUpperCase() + role.slice(1);
}

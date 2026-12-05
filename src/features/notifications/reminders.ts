/** Pure SMS reminder rules — no network, no database. */

export type ReminderKind = "before" | "due" | "after";

export interface TemplateValues {
  [key: string]: string;
}

export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, "");

  if (/^\+2547\d{8}$/.test(digits)) return digits;
  if (/^2547\d{8}$/.test(digits)) return `+${digits}`;
  if (/^07\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;

  throw new Error("Invalid Kenyan phone number");
}

export function daysBetween(dueDate: string, asOf: string): number {
  const due = new Date(`${dueDate}T00:00:00Z`).getTime();
  const current = new Date(`${asOf}T00:00:00Z`).getTime();
  return Math.round((current - due) / 86_400_000);
}

export function reminderKind(
  dueDate: string,
  asOf: string,
  daysBefore: number,
  daysAfter: number,
): ReminderKind | null {
  const diff = daysBetween(dueDate, asOf);
  if (diff === 0) return "due";
  if (diff < 0 && -diff <= daysBefore) return "before";
  if (diff > 0 && diff <= daysAfter) return "after";
  return null;
}

export function renderSmsTemplate(template: string, values: TemplateValues): string {
  const rendered = template.replace(/\{(\w+)\}/g, (_match, key: string) => values[key] ?? "");
  return rendered.slice(0, 160);
}

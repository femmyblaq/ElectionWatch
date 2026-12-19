
import type { AgentReport } from "@/types/report";
import { getAgentAssignments } from "@/hooks/lib/api/assignments";

const STORAGE_KEY = "electionwatch_agent_reports";

function readReports(): AgentReport[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as AgentReport[]) : [];
  } catch {
    return [];
  }
}

function saveReports(reports: AgentReport[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

export async function getAgentReports(
  agentId: string
): Promise<AgentReport[]> {
  return readReports()
    .filter((report) => report.agentId === agentId)
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() -
        new Date(a.submittedAt).getTime()
    );
}

export async function getAllReports(): Promise<AgentReport[]> {
  return readReports().sort(
    (a, b) =>
      new Date(b.submittedAt).getTime() -
      new Date(a.submittedAt).getTime()
  );
}

export type CreateAgentReportPayload = Omit<
  AgentReport,
  "id" | "status" | "submittedAt" | "agentName" |
  "pollingUnitName" | "pollingUnitCode" | "electionName"
>;

export async function createAgentReport(
  payload: CreateAgentReportPayload,
  agentName: string
): Promise<AgentReport> {
  if (typeof window === "undefined") {
    throw new Error("Reports can only be submitted in the browser.");
  }

  const assignments = await getAgentAssignments(payload.agentId);

  const assignment = assignments.find(
    (item) => item.id === payload.assignmentId
  );

  if (!assignment) {
    throw new Error(
      "This polling-unit assignment does not belong to your account."
    );
  }

  if (!payload.title.trim()) {
    throw new Error("A report title is required.");
  }

  if (payload.reportType === "RESULT" && !payload.resultData) {
    throw new Error("Result information is required.");
  }

  if (payload.reportType === "INCIDENT" && !payload.incidentData) {
    throw new Error("Incident information is required.");
  }

  const report: AgentReport = {
    ...payload,
    id: `RPT-${crypto.randomUUID()}`,
    agentName,
    pollingUnitName: assignment.pollingUnitName,
    pollingUnitCode: assignment.pollingUnitCode,
    electionName: assignment.electionName,
    status: "SUBMITTED",
    submittedAt: new Date().toISOString(),
  };

  saveReports([...readReports(), report]);

  return report;
}

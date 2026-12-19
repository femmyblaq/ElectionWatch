
export type AgentReportType = "RESULT" | "INCIDENT";

export type ReportStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "ACCEPTED"
  | "REJECTED"
  | "REQUIRES_CORRECTION";

export type PartyResult = {
  partyName: string;
  votes: number;
};

export type ResultReportData = {
  accreditedVoters: number;
  votesCast: number;
  validVotes: number;
  rejectedBallots: number;
  partyResults: PartyResult[];
};

export type IncidentCategory =
  | "VIOLENCE"
  | "VOTER_INTIMIDATION"
  | "BALLOT_IRREGULARITY"
  | "RESULT_DISPUTE"
  | "MISSING_MATERIALS"
  | "ACCESS_RESTRICTION"
  | "OTHER";

export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type IncidentReportData = {
  category: IncidentCategory;
  severity: IncidentSeverity;
  incidentDateTime: string;
  description: string;
};

export type AgentReport = {
  id: string;
  assignmentId: string;
  agentId: string;
  agentName: string;
  pollingUnitName: string;
  pollingUnitCode: string;
  electionName: string;
  reportType: AgentReportType;
  title: string;
  status: ReportStatus;
  submittedAt: string;
  resultData?: ResultReportData;
  incidentData?: IncidentReportData;
  attachmentNames: string[];
  reviewerComment?: string;
};

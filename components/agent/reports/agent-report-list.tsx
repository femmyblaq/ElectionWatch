
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

import { getCurrentAgent } from "@/hooks/lib/api/auth";
import { getAgentReports } from "@/hooks/lib/api/reports";
import type { AgentReport, ReportStatus } from "@/types/report";

const statusStyles: Record<ReportStatus, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700",
  UNDER_REVIEW: "bg-amber-50 text-amber-700",
  ACCEPTED: "bg-green-50 text-green-700",
  REJECTED: "bg-red-50 text-red-700",
  REQUIRES_CORRECTION: "bg-orange-50 text-orange-700",
};

const statusLabels: Record<ReportStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  REQUIRES_CORRECTION: "Correction required",
};

function StatusIcon({ status }: { status: ReportStatus }) {
  if (status === "ACCEPTED") {
    return <CheckCircle2 size={15} />;
  }

  if (status === "REJECTED") {
    return <XCircle size={15} />;
  }

  if (status === "REQUIRES_CORRECTION") {
    return <AlertCircle size={15} />;
  }

  return <Clock3 size={15} />;
}

export default function AgentReportList() {
  const [reports, setReports] = useState<AgentReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const agent = getCurrentAgent();

      if (!agent) {
        setLoading(false);
        return;
      }

      const result = await getAgentReports(agent.id);
      setReports(result);
      setLoading(false);
    }

    load();
  }, []);

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Reporting
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            My Reports
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review the reports you have submitted and their status.
          </p>
        </div>

        <Link
          href="/agent/reports/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus size={17} />
          Create report
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading your reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <FileText size={26} />
          </div>

          <h2 className="mt-4 font-semibold text-slate-900">
            No reports submitted yet
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Once you submit an election result or incident report,
            you will be able to track it here.
          </p>

          <Link
            href="/agent/reports/new"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            Submit your first report
            <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4">
            <p className="text-sm font-semibold text-slate-800">
              Submitted reports ({reports.length})
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {reports.map((report) => (
              <article
                key={report.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                    <FileText size={20} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-slate-900">
                      {report.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {report.pollingUnitName} · {report.pollingUnitCode}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                      <span>{report.id}</span>
                      <span>·</span>
                      <span>
                        {report.reportType === "RESULT"
                          ? "Result report"
                          : "Incident report"}
                      </span>
                      <span>·</span>
                      <span>
                        {new Date(report.submittedAt).toLocaleString()}
                      </span>
                    </div>

                    {report.reviewerComment && (
                      <p className="mt-2 text-xs text-slate-600">
                        Reviewer: {report.reviewerComment}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ${statusStyles[report.status]}`}
                >
                  <StatusIcon status={report.status} />
                  {statusLabels[report.status]}
                </span>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

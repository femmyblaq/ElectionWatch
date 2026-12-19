
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import AgentSidebar from "@/components/agent/agent-sidebar";
import AgentHeader from "@/components/agent/agent-header";
import AgentReportForm from "@/components/agent/reports/agent-report-form";

import { getCurrentAgent } from "@/hooks/lib/api/auth";
import type { AgentUser } from "@/types/agent";

export default function NewAgentReportPage() {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentAgent = getCurrentAgent();

    if (!currentAgent) {
      router.replace("/signin");
      return;
    }

    if (currentAgent.applicationStatus !== "APPROVED") {
      router.replace("/agent/application-status");
      return;
    }

    setAgent(currentAgent);
    setLoading(false);
  }, [router]);

  if (loading || !agent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading report form...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <AgentSidebar />

      <div className="min-w-0 flex-1">
        <AgentHeader fullName={agent.fullName} email={agent.email} />

        <main className="mx-auto max-w-4xl p-5 sm:p-8">
          <Link
            href="/agent/reports"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft size={17} />
            Back to reports
          </Link>

          <div className="mb-7 mt-6">
            <p className="text-sm font-medium text-blue-700">
              Election reporting
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Create a report
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Submit election observations and polling-unit result
              information associated with your assignments.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <AgentReportForm />
          </div>
        </main>
      </div>
    </div>
  );
}

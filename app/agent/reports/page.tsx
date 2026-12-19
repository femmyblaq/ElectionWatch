
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import AgentSidebar from "@/components/agent/agent-sidebar";
import AgentHeader from "@/components/agent/agent-header";
import AgentReportList from "@/components/agent/reports/agent-report-list";
import { getCurrentAgent } from "@/hooks/lib/api/auth";
import type { AgentUser } from "@/types/agent";

export default function AgentReportsPage() {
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
        <p className="text-sm text-slate-500">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <AgentSidebar />

      <div className="min-w-0 flex-1">
        <AgentHeader fullName={agent.fullName} email={agent.email} />

        <main className="mx-auto max-w-7xl p-5 sm:p-8">
          <AgentReportList />
        </main>
      </div>
    </div>
  );
}

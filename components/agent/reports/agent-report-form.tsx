
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
} from "lucide-react";

import { getCurrentAgent } from "@/hooks/lib/api/auth";
import { getAgentAssignments } from "@/hooks/lib/api/assignments";
import { createAgentReport } from "@/hooks/lib/api/reports";

import type { AgentAssignment } from "@/types/assignment";
import type {
  AgentReportType,
  PartyResult,
} from "@/types/report";

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
];

export default function AgentReportForm() {
  const router = useRouter();

  const [assignments, setAssignments] = useState<AgentAssignment[]>([]);
  const [agent, setAgent] = useState<ReturnType<typeof getCurrentAgent>>(null);

  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [reportType, setReportType] =
    useState<AgentReportType>("RESULT");

  const [assignmentId, setAssignmentId] = useState("");
  const [title, setTitle] = useState("");

  const [accreditedVoters, setAccreditedVoters] = useState("");
  const [votesCast, setVotesCast] = useState("");
  const [validVotes, setValidVotes] = useState("");
  const [rejectedBallots, setRejectedBallots] = useState("");

  const [partyResults, setPartyResults] = useState<PartyResult[]>([
    { partyName: "", votes: 0 },
  ]);

  const [category, setCategory] = useState("OTHER");
  const [severity, setSeverity] = useState("MEDIUM");
  const [incidentDateTime, setIncidentDateTime] = useState("");
  const [description, setDescription] = useState("");

  const [attachments, setAttachments] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadAssignments() {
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

      try {
        const result = await getAgentAssignments(currentAgent.id);
        setAssignments(result);
      } catch {
        setError("Unable to load your polling-unit assignments.");
      } finally {
        setLoadingAssignments(false);
      }
    }

    loadAssignments();
  }, [router]);

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  function addParty() {
    setPartyResults((previous) => [
      ...previous,
      { partyName: "", votes: 0 },
    ]);
  }

  function removeParty(index: number) {
    setPartyResults((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function updateParty(
    index: number,
    field: keyof PartyResult,
    value: string | number
  ) {
    setPartyResults((previous) =>
      previous.map((party, i) =>
        i === index ? { ...party, [field]: value } : party
      )
    );
  }

  function handleAttachments(files: FileList | null) {
    setError("");
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length + attachments.length > 5) {
      setError("You can attach a maximum of five files.");
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
        setError("Attachments must be JPG, PNG or PDF files.");
        return;
      }

      if (file.size > MAX_ATTACHMENT_SIZE) {
        setError("Each attachment must be 10 MB or smaller.");
        return;
      }
    }

    setAttachments((previous) => [...previous, ...selected]);
  }

  function removeAttachment(index: number) {
    setAttachments((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!agent) {
      setError("Your agent session could not be found.");
      return;
    }

    const assignment = assignments.find(
      (item) => item.id === assignmentId
    );

    if (!assignment) {
      setError("Select one of your assigned polling units.");
      return;
    }

    if (!title.trim()) {
      setError("Enter a report title.");
      return;
    }

    try {
      setSubmitting(true);

      let resultData;
      let incidentData;

      if (reportType === "RESULT") {
        const accredited = Number(accreditedVoters);
        const cast = Number(votesCast);
        const valid = Number(validVotes);
        const rejected = Number(rejectedBallots);

        const partyTotal = partyResults.reduce(
          (total, party) => total + Number(party.votes),
          0
        );

        if (
          !Number.isInteger(accredited) ||
          !Number.isInteger(cast) ||
          !Number.isInteger(valid) ||
          !Number.isInteger(rejected) ||
          accredited < 0 ||
          cast < 0 ||
          valid < 0 ||
          rejected < 0
        ) {
          throw new Error("Enter valid non-negative whole numbers.");
        }

        if (cast > accredited) {
          throw new Error(
            "Votes cast cannot exceed accredited voters."
          );
        }

        if (valid + rejected !== cast) {
          throw new Error(
            "Valid votes plus rejected ballots must equal votes cast."
          );
        }

        if (partyResults.some((party) => !party.partyName.trim())) {
          throw new Error("Enter a party name for every result row.");
        }

        if (partyResults.some(
          (party) =>
            !Number.isInteger(Number(party.votes)) ||
            Number(party.votes) < 0
        )) {
          throw new Error("Party votes must be non-negative whole numbers.");
        }

        if (partyTotal !== valid) {
          throw new Error(
            "The total party votes must equal the valid votes."
          );
        }

        resultData = {
          accreditedVoters: accredited,
          votesCast: cast,
          validVotes: valid,
          rejectedBallots: rejected,
          partyResults: partyResults.map((party) => ({
            partyName: party.partyName.trim().toUpperCase(),
            votes: Number(party.votes),
          })),
        };
      } else {
        if (!description.trim() || !incidentDateTime) {
          throw new Error(
            "Enter the incident description and date/time."
          );
        }

        incidentData = {
          category,
          severity,
          incidentDateTime,
          description: description.trim(),
        };
      }

      await createAgentReport(
        {
          agentId: agent.id,
          assignmentId,
          reportType,
          title: title.trim(),
          resultData,
        //   incidentData,
          attachmentNames: attachments.map((file) => file.name),
        },
        agent.fullName
      );

      setSuccess("Your report has been submitted successfully.");

      window.setTimeout(() => {
        router.push("/agent/reports");
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your report."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingAssignments) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading your polling-unit assignments...
      </div>
    );
  }

  if (assignments.length === 0) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-7 text-center">
        <MapPin size={28} className="mx-auto text-amber-700" />
        <h2 className="mt-3 font-semibold text-slate-900">
          No polling unit assigned
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          You need an administrator to assign a polling unit before
          you can submit an election report.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Assignment */}
      <section className="space-y-4">
        <h2 className="font-semibold text-slate-900">
          1. Select your assignment
        </h2>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Assigned polling unit
          </label>

          <select
            required
            value={assignmentId}
            onChange={(event) => setAssignmentId(event.target.value)}
            className={inputClass}
          >
            <option value="">Select an assigned polling unit</option>

            {assignments.map((assignment) => (
              <option key={assignment.id} value={assignment.id}>
                {assignment.pollingUnitName} — {assignment.pollingUnitCode}
                {" · "}
                {assignment.electionName}
              </option>
            ))}
          </select>
        </div>

        {assignmentId && (
          <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            {(() => {
              const selected = assignments.find(
                (item) => item.id === assignmentId
              );

              return selected ? (
                <>
                  <p className="font-semibold">
                    {selected.pollingUnitName}
                  </p>
                  <p className="mt-1 text-blue-800">
                    {selected.address}, {selected.ward}, {selected.lga},{" "}
                    {selected.state}
                  </p>
                  <p className="mt-1 text-xs text-blue-700">
                    {selected.electionName}
                  </p>
                </>
              ) : null;
            })()}
          </div>
        )}
      </section>

      {/* Report type */}
      <section className="space-y-4 border-t border-slate-100 pt-6">
        <h2 className="font-semibold text-slate-900">
          2. Report information
        </h2>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Report type
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                value: "RESULT" as const,
                label: "Polling-unit result",
                description: "Submit recorded election figures.",
              },
              {
                value: "INCIDENT" as const,
                label: "Election incident",
                description: "Report an event or irregularity.",
              },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setReportType(option.value)}
                className={`rounded-xl border p-4 text-left transition ${
                  reportType === option.value
                    ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">
                  {option.label}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {option.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Report title
          </label>
          <input
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={
              reportType === "RESULT"
                ? "e.g. Polling-unit result submission"
                : "e.g. Report of voting disruption"
            }
            className={inputClass}
          />
        </div>
      </section>

      {/* Result fields */}
      {reportType === "RESULT" && (
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="font-semibold text-slate-900">
            3. Result figures
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                label: "Accredited voters",
                value: accreditedVoters,
                setter: setAccreditedVoters,
              },
              {
                label: "Total votes cast",
                value: votesCast,
                setter: setVotesCast,
              },
              {
                label: "Valid votes",
                value: validVotes,
                setter: setValidVotes,
              },
              {
                label: "Rejected ballots",
                value: rejectedBallots,
                setter: setRejectedBallots,
              },
            ].map((field) => (
              <div key={field.label}>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  {field.label}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={field.value}
                  onChange={(event) => field.setter(event.target.value)}
                  className={inputClass}
                  placeholder="0"
                />
              </div>
            ))}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                Party results
              </h3>

              <button
                type="button"
                onClick={addParty}
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus size={16} />
                Add party
              </button>
            </div>

            <div className="space-y-3">
              {partyResults.map((party, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[1fr_110px_40px] items-end gap-2"
                >
                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Party name
                    </label>
                    <input
                      required
                      value={party.partyName}
                      onChange={(event) =>
                        updateParty(index, "partyName", event.target.value)
                      }
                      placeholder="Party name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Votes
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={party.votes}
                      onChange={(event) =>
                        updateParty(
                          index,
                          "votes",
                          Number(event.target.value)
                        )
                      }
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={partyResults.length === 1}
                    onClick={() => removeParty(index)}
                    aria-label="Remove party"
                    className="mb-1 rounded-lg p-3 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
            Check the figures against the official polling-unit result
            documentation before submitting. The platform will validate
            the totals, but this does not independently verify the result.
          </p>
        </section>
      )}

      {/* Incident fields */}
      {reportType === "INCIDENT" && (
        <section className="space-y-5 border-t border-slate-100 pt-6">
          <h2 className="font-semibold text-slate-900">
            3. Incident details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Incident category
              </label>

              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={inputClass}
              >
                <option value="VIOLENCE">Violence</option>
                <option value="VOTER_INTIMIDATION">Voter intimidation</option>
                <option value="BALLOT_IRREGULARITY">Ballot irregularity</option>
                <option value="RESULT_DISPUTE">Result dispute</option>
                <option value="MISSING_MATERIALS">Missing election materials</option>
                <option value="ACCESS_RESTRICTION">Access restriction</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Severity
              </label>

              <select
                value={severity}
                onChange={(event) => setSeverity(event.target.value)}
                className={inputClass}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Incident date and time
            </label>
            <input
              required
              type="datetime-local"
              value={incidentDateTime}
              onChange={(event) =>
                setIncidentDateTime(event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Incident description
            </label>
            <textarea
              required
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what happened. Include relevant observations and avoid assumptions."
              className={inputClass}
            />
          </div>
        </section>
      )}

      {/* Attachments */}
      <section className="space-y-4 border-t border-slate-100 pt-6">
        <h2 className="font-semibold text-slate-900">
          4. Supporting documents
        </h2>

        <p className="text-sm leading-6 text-slate-500">
          Attach supporting photographs or PDF documents. Video evidence
          is submitted separately through the Video Evidence section.
        </p>

        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition hover:border-blue-400">
          <UploadCloud size={26} className="text-blue-700" />
          <span className="mt-3 text-sm font-semibold text-slate-800">
            Choose supporting files
          </span>
          <span className="mt-1 text-xs text-slate-500">
            JPG, PNG or PDF · Maximum 10 MB each · Up to 5 files
          </span>

          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.pdf"
            className="hidden"
            onChange={(event) => {
              handleAttachments(event.target.files);
              event.target.value = "";
            }}
          />
        </label>

        {attachments.length > 0 && (
          <div className="space-y-2">
            {attachments.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FileText size={17} className="shrink-0 text-blue-700" />
                  <span className="truncate text-sm text-slate-700">
                    {file.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="p-2 text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${file.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs leading-5 text-slate-400">
          Demo mode stores filenames only. The actual files are not
          uploaded or retained. Do not attach real sensitive voter
          information to the demo.
        </p>
      </section>

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-6 sm:flex-row">
        <button
          type="button"
          onClick={() => router.push("/agent/reports")}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Submitting report...
            </>
          ) : (
            <>
              <FileText size={17} />
              Submit report
            </>
          )}
        </button>
      </div>
    </form>
  );
}

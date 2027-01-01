export const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8001/api/v1" : "/api/v1";

export type GrammarIssue = {
  source: string;
  stage: "original" | "language_tool_draft";
  text: string;
  offset: number;
  length: number;
  message: string;
  suggestions: string[];
};

export type GrammarResult = {
  original: string;
  language_tool_draft: string;
  corrected: string;
  issues: GrammarIssue[];
};

function isIssue(value: unknown): value is GrammarIssue {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.source === "string" &&
    (item.stage === "original" || item.stage === "language_tool_draft") &&
    typeof item.text === "string" && typeof item.offset === "number" &&
    typeof item.length === "number" && typeof item.message === "string" &&
    Array.isArray(item.suggestions) &&
    item.suggestions.every((s: unknown) => typeof s === "string");
}

export async function checkGrammar(text: string): Promise<GrammarResult> {
  const input = text.trim();
  if (!input) throw new Error("Enter a sentence first.");
  if (input.length > 1500) {
    throw new Error("Please check up to 1500 characters at a time.");
  }
  let response: Response;
  try {
    response = await fetch(API_BASE + "/grammar", {
      method: "POST",
      signal: AbortSignal.timeout(90000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input }),
    });
  } catch {
    throw new Error("Cannot connect to the grammar backend. Check that port 8001 is running.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = data as { detail?: unknown } | null;
    throw new Error(typeof error?.detail === "string"
      ? error.detail + " Check the backend terminal."
      : "Grammar API returned " + response.status);
  }
  if (typeof data !== "object" || data === null) {
    throw new Error("Invalid grammar report from the backend.");
  }
  const result = data as Record<string, unknown>;
  if (typeof result.original !== "string" ||
      typeof result.language_tool_draft !== "string" ||
      typeof result.corrected !== "string" ||
      !Array.isArray(result.issues) || !result.issues.every(isIssue)) {
    throw new Error("Invalid grammar report. Check that the updated backend is running.");
  }
  return {
    original: result.original,
    language_tool_draft: result.language_tool_draft,
    corrected: result.corrected,
    issues: result.issues,
  };
}

// Preserve compatibility with the earlier, unused AiCoachPanel component.
export async function getAIFeedback(text: string): Promise<string> {
  return (await checkGrammar(text)).corrected;
}

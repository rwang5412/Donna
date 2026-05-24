import { extractCallerName } from "@/lib/guided-intake/engine";
import { STEP_TRANSCRIPT_LABELS } from "@/lib/guided-intake/validation";
import type { GuidedStepId } from "@/types/guided-intake";
import type { ExtractedFacts, LiabilityStrength } from "@/types/intake";

export interface ParsedCallerAnswers {
  greeting?: string;
  incident?: string;
  timing_location?: string;
  parties?: string;
  injuries_damages?: string;
  prior_counsel?: string;
  additional?: string;
}

const LABEL_TO_STEP: Record<string, GuidedStepId> = Object.fromEntries(
  Object.entries(STEP_TRANSCRIPT_LABELS).map(([stepId, label]) => [
    label.toLowerCase(),
    stepId as GuidedStepId,
  ])
) as Record<string, GuidedStepId>;

const US_STATES: Record<string, string> = {
  alabama: "Alabama",
  alaska: "Alaska",
  arizona: "Arizona",
  arkansas: "Arkansas",
  california: "California",
  ca: "California",
  colorado: "Colorado",
  connecticut: "Connecticut",
  delaware: "Delaware",
  florida: "Florida",
  fl: "Florida",
  georgia: "Georgia",
  hawaii: "Hawaii",
  idaho: "Idaho",
  illinois: "Illinois",
  indiana: "Indiana",
  iowa: "Iowa",
  kansas: "Kansas",
  kentucky: "Kentucky",
  louisiana: "Louisiana",
  maine: "Maine",
  maryland: "Maryland",
  massachusetts: "Massachusetts",
  michigan: "Michigan",
  minnesota: "Minnesota",
  mississippi: "Mississippi",
  missouri: "Missouri",
  montana: "Montana",
  nebraska: "Nebraska",
  nevada: "Nevada",
  "new hampshire": "New Hampshire",
  "new jersey": "New Jersey",
  "new mexico": "New Mexico",
  "new york": "New York",
  ny: "New York",
  "north carolina": "North Carolina",
  "north dakota": "North Dakota",
  ohio: "Ohio",
  oklahoma: "Oklahoma",
  oregon: "Oregon",
  pennsylvania: "Pennsylvania",
  "rhode island": "Rhode Island",
  "south carolina": "South Carolina",
  "south dakota": "South Dakota",
  tennessee: "Tennessee",
  texas: "Texas",
  tx: "Texas",
  utah: "Utah",
  vermont: "Vermont",
  virginia: "Virginia",
  washington: "Washington",
  "west virginia": "West Virginia",
  wisconsin: "Wisconsin",
  wyoming: "Wyoming",
};

function parseLabeledCallerLines(transcript: string): ParsedCallerAnswers {
  const answers: ParsedCallerAnswers = {};
  const pattern = /^Caller \(([^)]+)\):\s*(.+)$/gim;

  for (const match of transcript.matchAll(pattern)) {
    const stepId = LABEL_TO_STEP[match[1].trim().toLowerCase()];
    const content = match[2].trim();
    if (stepId && content && stepId !== "complete") {
      answers[stepId] = content;
    }
  }

  return answers;
}

function parseSequentialCallerLines(transcript: string): ParsedCallerAnswers {
  const blocks: string[] = [];
  const lines = transcript.split("\n");
  let currentBlock: string[] | null = null;

  for (const line of lines) {
    if (/^Caller:/i.test(line)) {
      if (currentBlock) {
        blocks.push(currentBlock.join("\n").trim());
      }
      currentBlock = [line.replace(/^Caller:\s*/i, "").trim()];
      continue;
    }

    if (/^Screener:/i.test(line)) {
      if (currentBlock) {
        blocks.push(currentBlock.join("\n").trim());
        currentBlock = null;
      }
      continue;
    }

    if (currentBlock !== null && line.trim()) {
      currentBlock.push(line.trim());
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock.join("\n").trim());
  }

  const stepOrder: GuidedStepId[] = [
    "greeting",
    "incident",
    "timing_location",
    "parties",
    "injuries_damages",
    "prior_counsel",
    "additional",
  ];

  const answers: ParsedCallerAnswers = {};
  blocks.forEach((block, index) => {
    const stepId = stepOrder[index];
    if (stepId && block && stepId !== "complete") {
      answers[stepId] = block;
    }
  });

  return answers;
}

export function parseCallerAnswers(transcript: string): ParsedCallerAnswers {
  const labeled = parseLabeledCallerLines(transcript);
  if (Object.keys(labeled).length > 0) {
    return labeled;
  }
  return parseSequentialCallerLines(transcript);
}

function extractJurisdiction(text: string | undefined): string | null {
  if (!text) {
    return null;
  }

  const lower = text.toLowerCase();
  for (const [token, state] of Object.entries(US_STATES)) {
    const pattern = new RegExp(`\\b${token.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (pattern.test(lower)) {
      return state;
    }
  }

  return null;
}

function extractIncidentDate(text: string | undefined): string | null {
  if (!text) {
    return null;
  }

  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const monthNames =
    "january|february|march|april|may|june|july|august|september|october|november|december";
  const monthDayYear = new RegExp(
    `\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`,
    "i"
  );
  const monthMatch = text.match(monthDayYear);
  if (monthMatch) {
    const month = new Date(`${monthMatch[1]} 1, 2000`).getMonth() + 1;
    const day = monthMatch[2].padStart(2, "0");
    return `${monthMatch[3]}-${String(month).padStart(2, "0")}-${day}`;
  }

  const numericMatch = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (numericMatch) {
    return `${numericMatch[3]}-${numericMatch[1].padStart(2, "0")}-${numericMatch[2].padStart(2, "0")}`;
  }

  return null;
}

function extractClaimedAmount(text: string): number | null {
  const dollarMatch = text.match(
    /\$\s*([\d,]+(?:\.\d{2})?)\s*(?:k|thousand|million|m)?/i
  );
  if (!dollarMatch) {
    return null;
  }

  let amount = Number.parseFloat(dollarMatch[1].replace(/,/g, ""));
  const suffix = text.slice(dollarMatch.index ?? 0, (dollarMatch.index ?? 0) + dollarMatch[0].length).toLowerCase();
  if (suffix.includes("million") || /\bm\b/.test(suffix)) {
    amount *= 1_000_000;
  } else if (suffix.includes("k") || suffix.includes("thousand")) {
    amount *= 1_000;
  }

  return Number.isFinite(amount) ? Math.round(amount) : null;
}

function inferLiabilityStrength(
  incident: string | undefined,
  parties: string | undefined
): LiabilityStrength {
  const text = `${incident ?? ""} ${parties ?? ""}`.toLowerCase();
  if (
    /admit|at fault|rear.?end|negligen|clearly|witness|police report|dashcam|video|camera|citation|report number/.test(
      text
    )
  ) {
    return "strong";
  }
  if (/maybe|possibly|not sure|unclear|dispute/.test(text)) {
    return "weak";
  }
  return "moderate";
}

function inferClaimType(
  incident: string | undefined,
  parties: string | undefined
): { practice_area: string; claim_type: string } {
  const text = `${incident ?? ""} ${parties ?? ""}`.toLowerCase();

  if (
    /truck|car|vehicle|van|collision|rear.?end|accident|freight|lane|highway|interstate|\bi-\d+/.test(
      text
    )
  ) {
    return { practice_area: "personal_injury", claim_type: "motor_vehicle" };
  }
  if (
    /malpractice|surgical error|hospital negligence|doctor|physician|medical malpractice/.test(
      text
    )
  ) {
    return { practice_area: "medical_malpractice", claim_type: "surgical_error" };
  }
  if (/slip|fall|wet floor|premises|store|market|property/.test(text)) {
    return { practice_area: "premises_liability", claim_type: "slip_and_fall" };
  }

  return { practice_area: "personal_injury", claim_type: "general_injury" };
}

function hasPriorCounsel(text: string | undefined): boolean {
  if (!text) {
    return false;
  }
  const lower = text.toLowerCase();
  return (
    /\b(yes|already|another attorney|other firm|represented|working with)\b/.test(
      lower
    ) && !/\b(no|not|never|first firm|haven't|have not)\b/.test(lower)
  );
}

function buildFactSummary(answers: ParsedCallerAnswers): string | null {
  const parts = [
    answers.incident,
    answers.injuries_damages,
    answers.additional,
  ].filter(Boolean);

  if (parts.length === 0) {
    return null;
  }

  return parts.join(". ");
}

function extractAdverseParties(text: string | undefined): string[] | null {
  if (!text?.trim()) {
    return null;
  }

  const companyMatch = text.match(
    /\b([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,4}\s+(?:Co\.|Corp\.|Corporation|Inc\.|LLC|L\.L\.C\.|Company|Health Systems|Hospital|Market|Freight))\b/
  );
  if (companyMatch?.[1]) {
    return [companyMatch[1].trim()];
  }

  return [text.trim()];
}

export function extractFactsFromTranscript(
  transcript: string
): Partial<ExtractedFacts> & { has_prior_counsel?: boolean } {
  const answers = parseCallerAnswers(transcript);
  const combinedText = Object.values(answers).filter(Boolean).join("\n");
  const sourceText = combinedText.trim() ? `${combinedText}\n${transcript}` : transcript;
  const callerName =
    (answers.greeting && extractCallerName(answers.greeting)) ||
    extractCallerName(sourceText);
  const { practice_area, claim_type } = inferClaimType(
    answers.incident ?? sourceText,
    answers.parties ?? sourceText
  );

  return {
    parties: callerName ? [callerName] : null,
    adverse_parties:
      extractAdverseParties(answers.parties) ??
      extractAdverseParties(sourceText),
    practice_area,
    claim_type,
    jurisdiction:
      extractJurisdiction(answers.timing_location) ??
      extractJurisdiction(answers.incident) ??
      extractJurisdiction(sourceText),
    forum: null,
    incident_date:
      extractIncidentDate(answers.timing_location) ??
      extractIncidentDate(answers.incident) ??
      extractIncidentDate(sourceText),
    discovery_date: null,
    claimed_amount: extractClaimedAmount(sourceText),
    liability_strength: inferLiabilityStrength(
      answers.incident ?? sourceText,
      answers.parties ?? sourceText
    ),
    fact_summary:
      buildFactSummary(answers) ??
      (combinedText.slice(0, 500) || null),
    has_prior_counsel: hasPriorCounsel(answers.prior_counsel),
  };
}

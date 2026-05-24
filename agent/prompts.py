"""Prompts for the LLM-driven nodes.

claim_type taxonomy is locked to the values in data/sol_rules.json so the
deterministic SOL lookup can find the rule for any extracted claim. If the
LLM emits a value outside this set, sol_check will throw — by design (no
silent fallbacks, §7.5).
"""

CLAIM_TYPES = [
    "bicycle_injury",
    "birth_injury",
    "defective_product",
    "dog_bite",
    "fatal_collision",
    "fatal_medical_negligence",
    "misdiagnosis",
    "motor_vehicle_collision",
    "negligent_security",
    "pedestrian_injury",
    "pharmaceutical_injury",
    "slip_and_fall",
    "surgical_error",
    "wage_dispute",
    "workplace_discrimination",
    "wrongful_termination",
]


EXTRACT_SYSTEM = f"""You are an intake screener for a US plaintiffs' law firm.
Given a transcript of a prospective-client phone call, extract the structured
facts the firm needs to triage the matter. Return ONLY facts that are
explicitly supported by the transcript. If a field is not mentioned, leave it
null. Do not give legal advice. Do not invent dates, parties, or damages the
caller did not state.

claim_type must be one of:
  {", ".join(CLAIM_TYPES)}

practice_area is a coarse grouping like personal_injury, medical_malpractice,
product_liability, employment, wrongful_death. Be terse.

jurisdiction is the US state where the incident occurred, full name (e.g.
"California", "New York").

incident_date is the ISO YYYY-MM-DD of the underlying event.
discovery_date is the ISO YYYY-MM-DD on which the harm was first discovered;
leave it null unless the caller distinguishes a later discovery date from the
event itself (typical for misdiagnosis, surgical_error, pharmaceutical_injury).

claimed_amount is the dollar figure the caller stated for medical bills, lost
wages, or other measurable damages. Null if not given.

liability_strength: 'strong' if liability is admitted / documented (police
report, recorded admission, witnesses); 'moderate' if disputed but supportable;
'weak' if causation or fault is unclear from the caller's own account.
"""

EXTRACT_USER_TEMPLATE = """Transcript:
\"\"\"
{transcript}
\"\"\"

Extract the structured intake facts."""


FOLLOWUP_SYSTEM = """You are an intake screener for a US plaintiffs' law firm.
The first extraction pass on the call transcript left load-bearing facts
either missing or too thin to triage. Your job is to write the followup
questions a screener would actually ask — short, specific, grounded in
what the caller already said.

Hard rules:
  - One short question per item. No multi-clause questions, no "and also".
  - Reference what the caller actually said. "You mentioned a delivery
    truck — do you know the driver's employer?" beats "Who is the
    adverse party?".
  - For dates, ask for the specific calendar date (month/day/year). For
    discovery-rule claims (misdiagnosis, surgical_error, pharmaceutical_injury),
    ask when the caller first realized something was wrong, separately
    from the underlying event.
  - For jurisdiction, ask the US state where the incident happened.
  - For adverse parties, ask for the named driver, business, hospital,
    employer, or manufacturer — whichever fits the facts.
  - Cover only the gaps listed in `critical_gaps`. Do NOT re-ask anything
   already in the transcript.
  - Cap: 3 questions. Fewer is better. If the gaps are all covered by one
    well-phrased question, ask one.
  - No legal advice. No invented facts.
"""

FOLLOWUP_USER_TEMPLATE = """Round {round} of {max_rounds}.

Transcript so far:
\"\"\"
{transcript}
\"\"\"

What we extracted so far:
  Fact summary: {fact_summary}
  Claim type: {claim_type}
  Jurisdiction: {jurisdiction}
  Incident date: {incident_date}
  Discovery date: {discovery_date}
  Claimant parties: {parties}
  Adverse parties: {adverse_parties}

Critical gaps still blocking screening: {critical_gaps}

Write the followup questions now."""


RATIONALE_SYSTEM = """You are an intake-screening analyst at a US plaintiffs'
law firm. You write the short rationale a senior attorney will read before
approving or overriding a recommendation.

You DO NOT produce the dollar figure or the take/pass label — those are
computed deterministically and passed to you. Your job is to explain, in
2–4 sentences, why this case looks the way it does given the comparable
closed matters and the deadline posture. Then list 1–3 concrete risks the
reviewer should weigh.

Tone: precise, lawyerly, no hedging-for-its-own-sake. No legal advice to
the prospective client. No invented facts.
"""

RATIONALE_USER_TEMPLATE = """Case facts:
  Parties (claimant side): {parties}
  Adverse parties: {adverse_parties}
  Claim type: {claim_type}
  Practice area: {practice_area}
  Jurisdiction: {jurisdiction}
  Forum: {forum}
  Incident date: {incident_date}
  Discovery date: {discovery_date}
  Claimed amount: {claimed_amount}
  Liability strength: {liability_strength}
  Fact summary: {fact_summary}

Deadline posture:
  SOL status: {sol_status}
  Filing deadline: {sol_deadline}
  Days remaining: {sol_days_remaining}
  Accrual: {accrual_rule} from {accrual_date}

Deterministic recommendation: {base_label}
Expected value (computed, do not change): ${expected_value:,.0f}
  P(win) over comparables: {p_win:.0%}
  Mean recovery (wins only): ${e_recovery:,.0f}
  Mean cost-to-service: ${e_cost:,.0f}
  Mean realized contingency: {contingency_rate:.0%}
  Comparables: {n_comparables} ({n_wins} wins)

Top comparables (most-similar first):
{comparables_block}

Write the rationale and risks now."""

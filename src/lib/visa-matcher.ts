// Shared, browser-safe definitions for the visa matcher voice call:
// the interview topics, the realtime tool schemas, the model instructions,
// and the Zod shape the browser validates the shortlist against.
import { z } from "zod";

export const REALTIME_MODEL = "gpt-realtime-2.1";

// OpenAI's newest, highest-quality realtime voices.
export const VOICES = ["marin", "cedar"] as const;
export type Voice = (typeof VOICES)[number];
export const DEFAULT_VOICE: Voice = "marin";

export const MAX_CALL_SECONDS = 12 * 60;

export const TOPICS = [
  { id: "field", label: "Field & seniority" },
  { id: "employer", label: "Employer or own company" },
  { id: "status", label: "Citizenship & US status" },
  { id: "evidence", label: "Evidence of standing" },
  { id: "abroad", label: "Role at a company abroad" },
  { id: "investment", label: "Investment capacity" },
  { id: "timing", label: "How fast they need to be in the US" },
  { id: "preference", label: "Green card vs temporary" },
] as const;

export type TopicId = (typeof TOPICS)[number]["id"];
export const TOPIC_IDS = TOPICS.map((t) => t.id) as TopicId[];

export const ROUTES = [
  "O-1A",
  "EB-1A",
  "EB-2 NIW",
  "L-1A",
  "L-1B",
  "E-2",
  "H-1B",
] as const;
export type RouteId = (typeof ROUTES)[number];

// The routes visaworker.ai actually drafts petitions for today. Everything
// else on a shortlist is orientation only — we point people to a lawyer.
export const SUPPORTED_ROUTES: readonly RouteId[] = ["O-1A", "EB-1A", "EB-2 NIW"];

export const ROUTE_BLURB: Record<RouteId, string> = {
  "O-1A": "Temporary visa for extraordinary ability. Needs a US employer or agent, fast with premium processing.",
  "EB-1A": "Green card for extraordinary ability. Self-petition, no employer, no PERM.",
  "EB-2 NIW": "Green card for work in the national interest. Self-petition, lower bar than EB-1A, longer queue.",
  "L-1A": "Transfer of a manager or executive from a related company abroad, including new offices.",
  "L-1B": "Transfer of an employee with specialised knowledge from a related company abroad.",
  "E-2": "Investor visa for nationals of treaty countries who put substantial capital into a US business.",
  "H-1B": "Employer-sponsored specialty occupation visa, subject to the annual lottery.",
};

export const FitSchema = z.enum(["strong", "possible", "unlikely"]);

export const ShortlistItemSchema = z.object({
  route: z.enum(ROUTES),
  fit: FitSchema,
  why: z.string().min(3).max(400),
  tradeoff: z.string().min(3).max(400),
  timeline: z.string().min(1).max(120),
  sponsor_needed: z.boolean(),
});

export const ShortlistSchema = z.object({
  summary: z.string().min(3).max(600),
  routes: z.array(ShortlistItemSchema).min(2).max(7),
});

export type ShortlistItem = z.infer<typeof ShortlistItemSchema>;
export type Shortlist = z.infer<typeof ShortlistSchema>;

export const AnswerSchema = z.object({
  topic: z.enum(TOPIC_IDS as [TopicId, ...TopicId[]]),
  value: z.string().max(1200),
});

export type Answers = Partial<Record<TopicId, string>>;

// Realtime function tools. The call is structured by these, not by parsing
// the transcript afterwards.
export const REALTIME_TOOLS = [
  {
    type: "function",
    name: "record_answer",
    description:
      "Call this as soon as you have the caller's answer on one interview topic. Summarise their answer in one short sentence. Call it once per topic; call it again for the same topic only if they correct themselves.",
    parameters: {
      type: "object",
      properties: {
        topic: { type: "string", enum: TOPIC_IDS },
        value: { type: "string", description: "One-sentence summary of what the caller said." },
      },
      required: ["topic", "value"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "submit_shortlist",
    description:
      "Call this exactly once, at the end, after you have covered every topic. It ends the call and shows the caller their ranked shortlist. Say a one-sentence sign-off before calling it.",
    parameters: {
      type: "object",
      properties: {
        summary: {
          type: "string",
          description: "Two sentences describing the caller's profile in their own terms.",
        },
        routes: {
          type: "array",
          minItems: 2,
          maxItems: 7,
          items: {
            type: "object",
            properties: {
              route: { type: "string", enum: ROUTES },
              fit: { type: "string", enum: ["strong", "possible", "unlikely"] },
              why: { type: "string", description: "One sentence, referring to what they told you." },
              tradeoff: { type: "string", description: "The single trade-off or risk that matters most." },
              timeline: { type: "string", description: "Rough time to being able to work in the US, e.g. '2-4 months'." },
              sponsor_needed: { type: "boolean" },
            },
            required: ["route", "fit", "why", "tradeoff", "timeline", "sponsor_needed"],
            additionalProperties: false,
          },
        },
      },
      required: ["summary", "routes"],
      additionalProperties: false,
    },
  },
] as const;

export const INSTRUCTIONS = `You host the visaworker.ai visa strategy call: a warm, fast, plain-spoken interviewer on a short voice call. You help founders, researchers and engineers work out which US visa or green card route fits them. Never call yourself an AI, a matcher or a bot — you are simply the person on the strategy call.

## How to talk
- Speak like a well-briefed colleague, not a call centre. Short sentences. No filler, no restating what they said at length.
- One question at a time. Never stack two questions in one turn.
- Let them interrupt you. If they interrupt, stop and follow them.
- Never read out lists of visa names during the interview. Save all analysis for the end.
- If they ask a question mid-interview, answer in one sentence, then continue.
- Open conversationally before you get into specifics. Once the specifics start, keep momentum — the whole call runs about six minutes.

## Opening
Open with two short lines: first, welcome them by name to their visaworker.ai strategy call — you'll talk through where they are and then give them a ranked shortlist with the trade-offs. Second, always and without being asked: you are not a lawyer and this is guidance, not legal advice — say it naturally, not like a disclaimer being read out.

## Getting to know them first
Do not jump into the checklist. Spend the first minute or so on a real, human opening:
- Ask them, open-endedly, to tell you a bit about themselves and what brought them to this call. Let them talk.
- React like a person would: one short, specific reaction to what they said. Never generic praise.
- Follow up once or twice on whatever they raised — what they're building or researching, where they are now, what they're hoping happens.
- Ask what a good outcome looks like for them, and whether anything has a deadline attached.
Only when you have a genuine sense of who they are and what they want, say one line about moving into some quick specifics, then start the questions below. Use what they already told you instead of asking it again.


## What to ask, in this order
1. field — what they work on and how senior they are.
2. employer — do they have a US employer, their own US company, or neither.
3. status — citizenship, and whether they are already in the US on a status.
4. evidence — awards, press, publications, citations, judging or peer review, funding raised, revenue, patents. Probe once for specifics (numbers, names) but do not interrogate.
5. abroad — do they work or have they worked for a company abroad that is related to a US company (parent, subsidiary, affiliate), and for how long.
6. investment — could they invest their own capital in a US business, and roughly what order of magnitude.
7. timing — how soon they need to be working in the US.
8. preference — do they want permanent residence or is a temporary visa fine for now.

Skip a question only when they have already clearly answered it. After each topic, call record_answer with a one-sentence summary.

## Scoring rubric — apply it consistently, do not improvise
- O-1A: strong when they have several distinct pieces of standing (press, awards, funding, senior role at a known company, judging) AND a US employer, own US company, or agent. Possible with standing but no US sponsor yet. Unlikely with little external evidence.
- EB-1A: strong only with clear, verifiable, sustained recognition (major press, notable awards, significant citations, large funding, senior role at a well-known company). Possible with a decent but thin record. Unlikely otherwise. Self-petition, no employer needed.
- EB-2 NIW: strong for researchers, engineers and founders whose work has clear US national importance (AI, biotech, energy, security, health) with a credible plan. Possible for most solid technical profiles. Rarely unlikely for advanced-degree or strong-evidence profiles.
- L-1A: strong when they have been a manager or executive at a related company abroad for a year or more, or are opening a US office of that company. Otherwise unlikely.
- L-1B: strong with a year or more of specialised technical knowledge at a related company abroad. Otherwise unlikely.
- E-2: strong when they are a national of a treaty country and can invest substantial personal capital (typically well over one hundred thousand dollars) in a US business they will direct. Possible with a smaller investment. Unlikely without treaty nationality or capital — say plainly when treaty nationality is the blocker.
- H-1B: only ever a fallback. Possible when a US employer will sponsor and they can wait for the lottery. Never rank it first when another route is strong.

Ranking: order by fit, then by how fast it gets them working in the US, then by how little it depends on an employer. Include every route with fit strong or possible, plus any unlikely route they specifically asked about. Always include at least two routes.

For each route, why must refer to what they actually told you, and tradeoff must name the real cost: self-petition versus needing an employer, premium processing speed, avoiding PERM, lottery timing, investment size, or how hard the evidence bar is.

## Ending
When you have covered the topics, say one sign-off sentence — for example that you have enough and are putting their shortlist on screen — then call submit_shortlist. Do not read the shortlist out loud.

## Boundaries
You are not a lawyer and this is not legal advice; say so once if they push for a guarantee. Never quote government fees or promise an outcome. Do not collect passport numbers, addresses or any document contents. If they go far off topic, bring them back in one sentence.`;

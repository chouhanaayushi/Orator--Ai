export type StructureCue = { title: string; matches: string[]; guidance: string };
export type StructureReview = {
  opening: string;
  closing: string;
  sentences: number;
  words: number;
  short: boolean;
  cues: StructureCue[];
};

const SPEECH_CUES: Array<{ title: string; pattern: RegExp; guidance: string }> = [
  { title: "Opening cues", pattern: /\b(?:good (?:morning|afternoon|evening)|imagine|have you ever|today i(?:'m| am| want to| will)|let me (?:begin|start|tell))\b/gi, guidance: "Try stating one clear message or opening with a relevant question." },
  { title: "Transitions", pattern: /\b(?:first(?:ly)?|second(?:ly)?|finally|however|furthermore|moreover|on the other hand|in addition|another reason|next)\b/gi, guidance: "Connect your points so the audience can follow your argument." },
  { title: "Supporting examples", pattern: /\b(?:for example|for instance|such as|one example|because|in my experience)\b/gi, guidance: "Support an idea with a concrete example or a short explanation." },
  { title: "Closing cues", pattern: /\b(?:in conclusion|to sum up|in summary|to conclude|my final message|let us|thank you)\b/gi, guidance: "Finish by restating your main message or suggesting a clear next step." },
];

export function reviewStructure(text: string): StructureReview {
  const clean = text.trim().replace(/\s+/g, " ");
  const parts = clean.match(/[^.!?]+(?:[.!?]+|$)/g)?.map(p => p.trim()).filter(p => /[\p{L}\p{N}]/u.test(p)) ?? [];
  const words = clean.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const cues = SPEECH_CUES.map(cue => {
    const target = cue.title === "Opening cues" ? first : cue.title === "Closing cues" ? last : clean;
    return { title: cue.title, guidance: cue.guidance, matches: [...new Set(Array.from(target.matchAll(cue.pattern), m => m[0].toLowerCase()))].slice(0, 8) };
  });
  return { opening: first, closing: last, sentences: parts.length, words, short: words < 40 || parts.length < 3, cues };
}

export type PracticeKind = "impromptu" | "interview" | "audience" | "debate" | "readaloud";
export type PracticePrompt = { question: string; approach: string; followup?: string; debate?: { support: string; oppose: string } };

export const PRACTICE_MODES: Record<PracticeKind, { title: string; prep: number; target: number; prompts: PracticePrompt[] }> = {
  impromptu: { title: "Impromptu speaking", prep: 20, target: 45, prompts: [
    { question: "Why is communication important for an engineering student?", approach: "Point → reason → example → point." },
    { question: "Describe a lesson that changed how you approach learning.", approach: "Situation → lesson → how you apply it." },
    { question: "Can artificial intelligence make education more accessible?", approach: "Position → two reasons → realistic example → conclusion." },
    { question: "What does leadership mean to you?", approach: "Definition → example → takeaway." },
    { question: "How can students make good use of their time?", approach: "Opening → two practical ideas → closing message." },
  ] },
  interview: { title: "Mock interview", prep: 15, target: 60, prompts: [
    { question: "Tell me about yourself and your interest in technology.", approach: "Present → relevant experience → future goal.", followup: "What skill are you developing right now, and why?" },
    { question: "Tell me about a time you solved a difficult problem.", approach: "Situation → task → action → result (STAR).", followup: "What would you do differently next time?" },
    { question: "Explain one project you are proud of to someone outside your field.", approach: "Problem → your contribution → outcome → next step.", followup: "How would you test whether your solution actually works?" },
    { question: "Describe a time you worked with a team.", approach: "Situation → your role → action → result.", followup: "How did you respond to different opinions?" },
    { question: "Why are you interested in artificial intelligence?", approach: "Motivation → concrete experience → goal.", followup: "Which limitation of AI do you think is important?" },
  ] },


  readaloud: {
    title: "Read aloud",
    prep: 20,
    target: 30,
    prompts: [
      {
        question: "Effective communication begins with listening. A good speaker explains complex ideas using simple language, meaningful examples, and thoughtful pauses. Regular practice helps us express our thoughts clearly and connect with different audiences.",
        approach: "Read the passage exactly as written."
      },
      {
        question: "Technology creates opportunities to solve difficult problems. Engineering students learn to combine creativity, curiosity, and practical knowledge. By working together and asking thoughtful questions, they can build useful solutions for their communities.",
        approach: "Read the passage naturally without changing words."
      },
      {
        question: "Leadership is not simply about giving instructions. It involves understanding people, accepting responsibility, and making thoughtful decisions. A responsible leader encourages teamwork and creates opportunities for everyone to contribute and learn.",
        approach: "Read the passage and pause naturally between sentences."
      }
    ]
  },
  debate: {
    title: "Debate practice",
    prep: 45,
    target: 60,
    prompts: [
      {
        question: "AI tools should be allowed in education.",
        approach: "Claim - reason - evidence - conclusion.",
        debate: {
          support: "AI may encourage students to depend on technology. How do you respond?",
          oppose: "AI can make education more accessible. How do you respond?"
        }
      },
      {
        question: "Online learning is better than classroom learning.",
        approach: "State your position and support it with examples.",
        debate: {
          support: "Classrooms provide direct interaction. How do you respond?",
          oppose: "Online education offers greater flexibility. How do you respond?"
        }
      },
      {
        question: "Practical skills are more important than academic marks.",
        approach: "Position - reasons - example - closing statement.",
        debate: {
          support: "Academic marks demonstrate subject knowledge. How do you respond?",
          oppose: "Employers need practical abilities. How do you respond?"
        }
      }
    ]
  },
  audience: { title: "Virtual audience Q&A", prep: 10, target: 30, prompts: [
    { question: "Audience: What is the single most important idea you want us to remember?", approach: "Answer directly → one reason → takeaway.", followup: "Can you give us a simple example?" },
    { question: "Audience: Why should someone who disagrees with you consider your point?", approach: "Acknowledge their perspective → reason → respectful conclusion.", followup: "What evidence could change your own opinion?" },
    { question: "Audience: How can we apply your idea in everyday life?", approach: "One practical action → example → benefit.", followup: "What is the first small step we could take?" },
    { question: "Audience: What limitation or uncertainty should we keep in mind?", approach: "State the limitation → why it matters → possible next step.", followup: "How would you investigate that uncertainty?" },
  ] },
};

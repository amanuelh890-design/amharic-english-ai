export type CEFRLevel = "pre_a1" | "a1" | "a2" | "b1" | "b2" | "c1_c2";

export type TeachingMode =
  | "learning"
  | "conversation"
  | "pronunciation"
  | "grammar"
  | "vocabulary"
  | "listening"
  | "examination"
  | "revision";

export interface LevelSummary {
  cefr_level: CEFRLevel;
  title: string;
  title_am: string;
  description: string;
  lesson_count: number;
}

export interface VocabularyItem {
  english: string;
  amharic: string;
  pronunciation_guide: string;
  example_en: string;
  example_am: string;
}

export interface ExerciseItem {
  id: string;
  exercise_type: string;
  prompt_en: string;
  prompt_am: string;
  expected_answer: string;
}

export interface Lesson {
  id: string;
  cefr_level: CEFRLevel;
  order: number;
  title: string;
  title_am: string;
  summary: string;
  objectives: string[];
  vocabulary: VocabularyItem[];
  exercises: ExerciseItem[];
}

export interface TutorChatResponse {
  model: string;
  cefr_level: CEFRLevel;
  mode: TeachingMode;
  reply: string;
}

export interface GrammarMistake {
  original: string;
  correction: string;
  reason_en: string;
  reason_am: string;
}

export interface GrammarCheckResponse {
  has_errors: boolean;
  original_sentence: string;
  corrected_sentence: string;
  mistakes: GrammarMistake[];
  rule_summary_en: string;
  rule_summary_am: string;
  extra_examples: string[];
  practice_prompt_en: string;
  practice_prompt_am: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export function fetchLevels(): Promise<LevelSummary[]> {
  return apiFetch<LevelSummary[]>("/api/v1/curriculum/levels");
}

export function fetchLessonsByLevel(level: CEFRLevel): Promise<Lesson[]> {
  return apiFetch<Lesson[]>(`/api/v1/curriculum/levels/${level}/lessons`);
}

export function sendTutorMessage(payload: {
  message: string;
  cefr_level: CEFRLevel;
  mode: TeachingMode;
  lesson_topic?: string;
  student_name?: string;
}): Promise<TutorChatResponse> {
  return apiFetch<TutorChatResponse>("/api/v1/tutor/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function checkGrammar(payload: {
  sentence: string;
  cefr_level: CEFRLevel;
}): Promise<GrammarCheckResponse> {
  return apiFetch<GrammarCheckResponse>("/api/v1/assessment/grammar", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface PronunciationCoachResponse {
  target_text: string;
  syllable_breakdown: string;
  simple_pronunciation_guide: string;
  mouth_tongue_tips_en: string;
  mouth_tongue_tips_am: string;
  common_amharic_speaker_pitfall: string;
  qualitative_feedback_en: string;
  qualitative_feedback_am: string;
  practice_drill: string;
}

export function coachPronunciation(payload: {
  target_text: string;
  spoken_attempt?: string;
  cefr_level: CEFRLevel;
}): Promise<PronunciationCoachResponse> {
  return apiFetch<PronunciationCoachResponse>("/api/v1/assessment/pronunciation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

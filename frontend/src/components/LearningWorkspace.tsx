"use client";

import { useEffect, useState } from "react";
import LiveVoiceTutor from "@/components/LiveVoiceTutor";
import {
  CEFRLevel,
  GrammarCheckResponse,
  Lesson,
  LevelSummary,
  TeachingMode,
  checkGrammar,
  fetchLessonsByLevel,
  fetchLevels,
  sendTutorMessage,
} from "@/lib/api";

const TEACHING_MODES: { value: TeachingMode; label: string }[] = [
  { value: "learning", label: "Learning Mode" },
  { value: "conversation", label: "Conversation Mode" },
  { value: "pronunciation", label: "Pronunciation Mode" },
  { value: "grammar", label: "Grammar Mode" },
  { value: "vocabulary", label: "Vocabulary Mode" },
  { value: "listening", label: "Listening Mode" },
  { value: "examination", label: "Examination Mode" },
  { value: "revision", label: "Revision Mode" },
];

interface ChatEntry {
  role: "student" | "teacher";
  text: string;
}

export default function LearningWorkspace() {
  const [levels, setLevels] = useState<LevelSummary[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>("pre_a1");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [mode, setMode] = useState<TeachingMode>("learning");

  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [grammarInput, setGrammarInput] = useState("");
  const [grammarResult, setGrammarResult] =
    useState<GrammarCheckResponse | null>(null);
  const [grammarLoading, setGrammarLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLevels()
      .then((data) => setLevels(data))
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    fetchLessonsByLevel(selectedLevel)
      .then((data) => {
        setLessons(data);
        setSelectedLesson(data[0] || null);
      })
      .catch((err: Error) => setError(err.message));
  }, [selectedLevel]);

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    setError(null);
    setChatHistory((prev) => [...prev, { role: "student", text: trimmed }]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await sendTutorMessage({
        message: trimmed,
        cefr_level: selectedLevel,
        mode,
        lesson_topic: selectedLesson?.title,
      });
      setChatHistory((prev) => [...prev, { role: "teacher", text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach tutor.");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleCheckGrammar(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = grammarInput.trim();
    if (!trimmed) return;

    setError(null);
    setGrammarLoading(true);
    try {
      const res = await checkGrammar({
        sentence: trimmed,
        cefr_level: selectedLevel,
      });
      setGrammarResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Grammar check failed.");
    } finally {
      setGrammarLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              AI English Teacher for Amharic Speakers
            </h1>
            <p className="text-sm text-slate-600">
              ለአማርኛ ተናጋሪዎች የተዘጋጀ የእንግሊዝኛ መምህር
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              aria-label="CEFR Level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as CEFRLevel)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
            >
              {levels.map((lvl) => (
                <option key={lvl.cefr_level} value={lvl.cefr_level}>
                  {lvl.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Teaching Mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as TeachingMode)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
            >
              {TEACHING_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-4 max-w-6xl px-6">
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left Column: Curriculum & Flashcards */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold">Lessons</h2>
            {lessons.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                No starter lessons for this level yet. Try Pre-A1 or A1.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {lessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setSelectedLesson(lesson)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      selectedLesson?.id === lesson.id
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-medium text-slate-900">
                      {lesson.order}. {lesson.title}
                    </div>
                    <div className="text-xs text-slate-600">
                      {lesson.title_am}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedLesson && (
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold">
                Vocabulary Cards — {selectedLesson.title}
              </h3>
              <div className="mt-3 space-y-3">
                {selectedLesson.vocabulary.map((item) => (
                  <div
                    key={item.english}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-blue-700">
                        {item.english}
                      </span>
                      <span className="text-xs text-slate-500">
                        {item.pronunciation_guide}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-800">
                      {item.amharic}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {item.example_en} — {item.example_am}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Live Voice + AI Tutor Chat + Grammar Checker */}
        <section className="space-y-6 lg:col-span-7">
          <LiveVoiceTutor cefrLevel={selectedLevel} mode={mode} lessonTopic={selectedLesson?.title} />
          <div className="flex flex-col rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold">
              Bilingual AI Tutor ({mode.toUpperCase()})
            </h2>
            <p className="text-xs text-slate-500">
              Topic: {selectedLesson ? selectedLesson.title : "General Practice"}
            </p>

            <div className="mt-4 h-72 space-y-3 overflow-y-auto rounded-lg border bg-slate-50 p-4">
              {chatHistory.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Ask your teacher anything in English or Amharic (e.g.,
                  &quot;Teach me how to say Good morning&quot;).
                </p>
              ) : (
                chatHistory.map((entry, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg p-3 text-sm whitespace-pre-wrap ${
                      entry.role === "student"
                        ? "ml-8 bg-blue-600 text-white"
                        : "mr-8 border bg-white text-slate-800"
                    }`}
                  >
                    {entry.text}
                  </div>
                ))
              )}
              {chatLoading && (
                <p className="text-xs text-slate-500">Teacher is typing...</p>
              )}
            </div>

            <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type in English or Amharic..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold">Grammar Checker</h2>
            <form onSubmit={handleCheckGrammar} className="mt-3 flex gap-2">
              <input
                type="text"
                value={grammarInput}
                onChange={(e) => setGrammarInput(e.target.value)}
                placeholder="Try: She go to school every day."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={grammarLoading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {grammarLoading ? "Checking..." : "Check"}
              </button>
            </form>

            {grammarResult && (
              <div className="mt-4 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
                <div>
                  <span className="font-semibold">Corrected: </span>
                  {grammarResult.corrected_sentence}
                </div>
                <div>
                  <span className="font-semibold">Rule (EN): </span>
                  {grammarResult.rule_summary_en}
                </div>
                <div>
                  <span className="font-semibold">Rule (AM): </span>
                  {grammarResult.rule_summary_am}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}


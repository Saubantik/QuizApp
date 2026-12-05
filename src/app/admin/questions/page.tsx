"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Download, ChevronLeft, ChevronRight } from "lucide-react";
import { formatLabel } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Textarea } from "@/components/ui/primitives";

interface CategoryOption {
  id: string;
  name: string;
}

interface QuestionRow {
  id: string;
  code: string;
  questionText: string;
  explanation?: string | null;
  difficulty: string;
  questionType: string;
  publicationStatus: string;
  version: number;
  category: { id: string; name: string };
}

export default function AdminQuestionsPage() {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionRow | null>(null);
  const [editText, setEditText] = useState("");
  const [editDifficulty, setEditDifficulty] = useState("MEDIUM");
  const [editExplanation, setEditExplanation] = useState("");
  const [editChangeNote, setEditChangeNote] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [importJson, setImportJson] = useState(
    '[\n  {\n    "categorySlug": "computer-science",\n    "difficulty": "EASY",\n    "questionType": "SINGLE_CHOICE",\n    "questionText": "Which data structure follows LIFO order?",\n    "options": [{"id":"A","text":"Queue"},{"id":"B","text":"Stack"}],\n    "correctAnswer": "B",\n    "explanation": "A Stack follows Last-In, First-Out (LIFO)."\n  }\n]'
  );
  const [importSummary, setImportSummary] = useState<string | null>(null);

  const [form, setForm] = useState({
    categoryId: "",
    difficulty: "MEDIUM",
    questionType: "SINGLE_CHOICE",
    questionText: "",
    optA: "",
    optB: "",
    optC: "",
    optD: "",
    correctAnswer: "A",
    explanation: "",
    maxMarks: "1",
    negativeMarks: "0",
  });

  const loadQuestions = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) params.set("q", search);
    if (categoryFilter) params.set("categoryId", categoryFilter);
    if (difficultyFilter) params.set("difficulty", difficultyFilter);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/admin/questions?${params.toString()}`);
    const json = await res.json();
    if (res.ok) {
      setQuestions(json.data.questions);
      setTotal(json.data.total);
    }
  }, [page, search, categoryFilter, difficultyFilter, statusFilter]);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.categories) {
          setCategories(j.data.categories);
          if (j.data.categories[0]) {
            setForm((f) => ({ ...f, categoryId: f.categoryId || j.data.categories[0].id }));
          }
        }
      });
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const isChoice =
      form.questionType === "SINGLE_CHOICE" ||
      form.questionType === "MULTIPLE_CHOICE" ||
      form.questionType === "CODE_BASED";

    const options = isChoice
      ? [
          { id: "A", text: form.optA },
          { id: "B", text: form.optB },
          { id: "C", text: form.optC },
          { id: "D", text: form.optD },
        ].filter((o) => o.text.trim())
      : form.questionType === "TRUE_FALSE"
        ? [
            { id: "true", text: "True" },
            { id: "false", text: "False" },
          ]
        : null;

    const correctAnswer =
      form.questionType === "MULTIPLE_CHOICE"
        ? form.correctAnswer.split(",").map((s) => s.trim())
        : form.questionType === "NUMERICAL"
          ? Number(form.correctAnswer)
          : form.correctAnswer;

    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: form.categoryId,
        difficulty: form.difficulty,
        questionType: form.questionType,
        questionText: form.questionText,
        options,
        correctAnswer,
        explanation: form.explanation,
        maxMarks: Number(form.maxMarks),
        negativeMarks: Number(form.negativeMarks),
        publicationStatus: "PUBLISHED",
        reviewStatus: "APPROVED",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Failed to create question.");
      return;
    }
    toast.success(`Question ${json.data.question.code} created & published.`);
    setShowForm(false);
    setForm((f) => ({ ...f, questionText: "", optA: "", optB: "", optC: "", optD: "", explanation: "" }));
    void loadQuestions();
  }

  async function togglePublish(q: QuestionRow) {
    const next = q.publicationStatus === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED";
    const res = await fetch(`/api/admin/questions/${q.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicationStatus: next }),
    });
    if (res.ok) {
      toast.success(`Question ${formatLabel(next).toLowerCase()}.`);
      void loadQuestions();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Independent Question Bank</h1>
          <p className="text-sm text-muted-foreground">
            Manage, version, and publish curated assessment questions ({total.toLocaleString()} total).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.location.assign("/api/admin/questions/export?format=csv")}
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.location.assign("/api/admin/questions/export?format=xlsx")}
          >
            <Download className="h-3.5 w-3.5" /> Export XLSX
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowImport((v) => !v)}>
            {showImport ? "Close Import" : "Bulk Import JSON"}
          </Button>
          <Button size="sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Close Form" : "+ Add Question"}
          </Button>
        </div>
      </div>

      {showImport ? (
        <Card>
          <CardHeader>
            <CardTitle>Bulk Question Import (JSON with Dry-Run Validation)</CardTitle>
            <CardDescription>
              Imported questions are saved as drafts pending review until approved and published.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={8}
              className="font-mono text-xs"
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
            {importSummary ? (
              <p className="rounded-md bg-muted p-2.5 text-xs">{importSummary}</p>
            ) : null}
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(importJson);
                    const res = await fetch("/api/admin/questions/import", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ dryRun: true, questions: parsed }),
                    });
                    const json = await res.json();
                    if (!res.ok) {
                      toast.error(json?.error?.message ?? "Dry-run failed.");
                      return;
                    }
                    setImportSummary(
                      `Dry-run: ${json.data.validCount}/${json.data.totalSubmitted} valid, ${json.data.errors.length} error(s).`
                    );
                  } catch {
                    toast.error("Invalid JSON syntax.");
                  }
                }}
              >
                Dry-Run Validate
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(importJson);
                    const res = await fetch("/api/admin/questions/import", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ dryRun: false, questions: parsed }),
                    });
                    const json = await res.json();
                    if (!res.ok) {
                      toast.error(json?.error?.message ?? "Import failed.");
                      return;
                    }
                    toast.success(`Imported ${json.data.insertedCount} question(s) for review.`);
                    setImportSummary(
                      `Inserted ${json.data.insertedCount} question(s); ${json.data.errors.length} skipped due to validation errors.`
                    );
                    void loadQuestions();
                  } catch {
                    toast.error("Invalid JSON syntax.");
                  }
                }}
              >
                Commit Import
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Create New Question</CardTitle>
            <CardDescription>
              Saved directly to the independent question bank with automatic version 1 snapshot.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Difficulty</Label>
                  <Select
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  >
                    {["BEGINNER", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
                      <option key={d} value={d}>{formatLabel(d)}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Question Type</Label>
                  <Select
                    value={form.questionType}
                    onChange={(e) => setForm({ ...form, questionType: e.target.value })}
                  >
                    {[
                      "SINGLE_CHOICE",
                      "MULTIPLE_CHOICE",
                      "TRUE_FALSE",
                      "FILL_BLANK",
                      "SHORT_ANSWER",
                      "NUMERICAL",
                      "DESCRIPTIVE",
                      "CODE_BASED",
                    ].map((t) => (
                      <option key={t} value={t}>{formatLabel(t)}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Question Text</Label>
                <Textarea
                  required
                  value={form.questionText}
                  onChange={(e) => setForm({ ...form, questionText: e.target.value })}
                  placeholder="Enter the educational question..."
                />
              </div>

              {(form.questionType === "SINGLE_CHOICE" ||
                form.questionType === "MULTIPLE_CHOICE" ||
                form.questionType === "CODE_BASED") ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input placeholder="Option A" value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} required />
                  <Input placeholder="Option B" value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} required />
                  <Input placeholder="Option C" value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} />
                  <Input placeholder="Option D" value={form.optD} onChange={(e) => setForm({ ...form, optD: e.target.value })} />
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Correct Answer (e.g. A, A,B, true, or 42)</Label>
                  <Input
                    required
                    value={form.correctAnswer}
                    onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Marks</Label>
                  <Input
                    type="number"
                    step="0.25"
                    value={form.maxMarks}
                    onChange={(e) => setForm({ ...form, maxMarks: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Negative Marks</Label>
                  <Input
                    type="number"
                    step="0.25"
                    value={form.negativeMarks}
                    onChange={(e) => setForm({ ...form, negativeMarks: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Detailed Explanation</Label>
                <Textarea
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                  placeholder="Explain why the answer is correct..."
                />
              </div>

              <Button type="submit">Save &amp; Publish Question</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Question Records</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search code or text..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-52"
            />
            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-48"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value);
                setPage(1);
              }}
              className="w-36"
            >
              <option value="">All Levels</option>
              {["BEGINNER", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
                <option key={d} value={d}>
                  {formatLabel(d)}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-36"
            >
              <option value="">All Statuses</option>
              {["PUBLISHED", "DRAFT", "UNPUBLISHED", "ARCHIVED"].map((s) => (
                <option key={s} value={s}>
                  {formatLabel(s)}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Question</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Difficulty</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {questions.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs">{q.code}</td>
                    <td className="max-w-md py-2.5 pr-3">
                      <p className="line-clamp-2">{q.questionText}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatLabel(q.questionType)} · v{q.version}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3 text-xs">{q.category.name}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="outline">{formatLabel(q.difficulty)}</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={q.publicationStatus === "PUBLISHED" ? "success" : "secondary"}>
                        {formatLabel(q.publicationStatus)}
                      </Badge>
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingQuestion(q);
                            setEditText(q.questionText);
                            setEditDifficulty(q.difficulty);
                            setEditExplanation(q.explanation ?? "");
                            setEditChangeNote("");
                          }}
                        >
                          Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => togglePublish(q)}>
                          {q.publicationStatus === "PUBLISHED" ? "Unpublish" : "Publish"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {total > pageSize ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
              <span>
                Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of{" "}
                {total.toLocaleString()} questions
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </Button>
                <span className="px-2 font-medium text-foreground">
                  Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page * pageSize >= total}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(editingQuestion)}
        onClose={() => setEditingQuestion(null)}
        title={
          editingQuestion
            ? `Edit Question ${editingQuestion.code} (creates v${editingQuestion.version + 1})`
            : "Edit Question"
        }
        description="Edits preserve historical attempt snapshots by creating a new question version."
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditingQuestion(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={savingEdit || editText.trim().length < 5}
              onClick={async () => {
                if (!editingQuestion) return;
                setSavingEdit(true);
                try {
                  const res = await fetch(`/api/admin/questions/${editingQuestion.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      questionText: editText.trim(),
                      difficulty: editDifficulty,
                      explanation: editExplanation.trim(),
                      changeNote: editChangeNote.trim() || "Edited from Question Bank UI",
                    }),
                  });
                  if (res.ok) {
                    toast.success(`Updated ${editingQuestion.code} to v${editingQuestion.version + 1}.`);
                    setEditingQuestion(null);
                    void loadQuestions();
                  } else {
                    toast.error("Failed to update question.");
                  }
                } finally {
                  setSavingEdit(false);
                }
              }}
            >
              {savingEdit ? "Saving..." : "Save New Version"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Question Text</Label>
            <Textarea
              rows={4}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={editDifficulty} onChange={(e) => setEditDifficulty(e.target.value)}>
                {["BEGINNER", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
                  <option key={d} value={d}>
                    {formatLabel(d)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Version Change Note (optional)</Label>
              <Input
                placeholder="e.g. Clarified wording and explanation"
                value={editChangeNote}
                onChange={(e) => setEditChangeNote(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Detailed Explanation</Label>
            <Textarea
              rows={3}
              value={editExplanation}
              onChange={(e) => setEditExplanation(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

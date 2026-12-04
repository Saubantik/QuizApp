"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RotateCw } from "lucide-react";
import { formatAnswerValue, formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

interface FlashcardItem {
  questionId: string;
  category: string;
  difficulty: string;
  questionText: string;
  options?: Array<{ id: string; text: string }> | null;
  correctAnswer: unknown;
  explanation: string | null;
  intervalDays: number;
}

export default function UserRevisionPage() {
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  async function load() {
    const res = await fetch("/api/user/revision");
    const json = await res.json();
    if (res.ok) {
      setCards(json.data.cards);
      setIndex(0);
      setRevealed(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const card = cards[index];

  async function rate(rating: 1 | 2 | 3 | 4) {
    if (!card) return;
    const res = await fetch("/api/user/revision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: card.questionId, rating }),
    });
    const json = await res.json();
    if (res.ok) {
      toast.success(`Scheduled next review in ${json.data.intervalDays} day(s).`);
      setRevealed(false);
      if (index + 1 < cards.length) {
        setIndex((i) => i + 1);
      } else {
        void load();
      }
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revision &amp; Spaced Repetition</h1>
        <p className="text-sm text-muted-foreground">
          Smart flashcards scheduled with spaced repetition to strengthen long-term recall.
        </p>
      </div>

      {!card ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Loading flashcard queue...
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Badge>{card.category}</Badge>
                <Badge variant="outline">{formatLabel(card.difficulty)}</Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                Card {index + 1} of {cards.length}
              </span>
            </div>
            <CardTitle className="pt-3 text-lg leading-relaxed">{card.questionText}</CardTitle>
            <CardDescription>Think of your answer, then reveal and rate your recall.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!revealed ? (
              <Button onClick={() => setRevealed(true)}>
                <RotateCw className="h-4 w-4" /> Reveal Answer &amp; Explanation
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-success/30 bg-success/10 p-4 text-sm">
                  <p className="font-semibold text-success">
                    Answer: {formatAnswerValue(card.correctAnswer, card.options)}
                  </p>
                  {card.explanation ? (
                    <p className="mt-2 text-xs text-foreground">{card.explanation}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <Button variant="destructive" size="sm" onClick={() => rate(1)}>Again</Button>
                  <Button variant="outline" size="sm" onClick={() => rate(2)}>Hard</Button>
                  <Button variant="secondary" size="sm" onClick={() => rate(3)}>Good</Button>
                  <Button variant="success" size="sm" onClick={() => rate(4)}>Easy</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

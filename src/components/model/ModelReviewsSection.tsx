"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ThumbsUp, X } from "lucide-react";

export interface ModelReviewItem {
  id: string;
  userName: string;
  title: string;
  body: string;
  ownershipMonths: number;
  kmDriven: number;
  reportedMileage: number | null;
  helpful: number;
  ratings: Record<string, number>;
  createdAt: string;
}

export function ModelReviewsSection({
  modelId,
  expertScore,
  expertScores,
  pros,
  cons,
  verdict,
  reviewList,
  onReviewsChange,
}: {
  modelId: string;
  expertScore: number | null;
  expertScores: Record<string, number>;
  pros: string[];
  cons: string[];
  verdict: string | null;
  reviewList: ModelReviewItem[];
  onReviewsChange: React.Dispatch<React.SetStateAction<ModelReviewItem[]>>;
}) {
  const router = useRouter();
  const [reviewSort, setReviewSort] = useState<"helpful" | "latest" | "positive" | "critical">("helpful");
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revMileage, setRevMileage] = useState("");
  const [revRating, setRevRating] = useState(0);
  const [revSubmitted, setRevSubmitted] = useState(false);
  const [revError, setRevError] = useState("");

  const sortedReviews = useMemo(() => {
    const avg = (r: ModelReviewItem) => {
      const vals = Object.values(r.ratings);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 4;
    };
    const copy = [...reviewList];
    if (reviewSort === "helpful") return copy.sort((a, b) => b.helpful - a.helpful);
    if (reviewSort === "positive") return copy.sort((a, b) => avg(b) - avg(a));
    if (reviewSort === "critical") return copy.sort((a, b) => avg(a) - avg(b));
    return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [reviewList, reviewSort]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError("");
    if (!revRating) {
      setRevError("Please choose a star rating.");
      return;
    }
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId,
        title: revTitle,
        body: revBody,
        reportedMileage: revMileage ? Number(revMileage) : undefined,
        ratings: { design: revRating, performance: revRating, comfort: revRating, mileage: revRating, value: revRating, service: revRating },
      }),
    });
    if (res.ok) {
      setRevSubmitted(true);
      setRevTitle("");
      setRevBody("");
      setRevMileage("");
      setRevRating(0);
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (data.loginRequired) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + "#reviews")}`);
      return;
    }
    setRevError(data.error || "Could not submit your review. Please try again.");
  };

  const markHelpful = async (reviewId: string) => {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "helpful", reviewId }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      onReviewsChange((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, helpful: typeof data.helpful === "number" ? data.helpful : r.helpful + 1 } : r))
      );
    }
  };

  return (
    <>
      {/* Expert Review */}
      <section id="expert" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl">Sorts Vahan Expert Verdict</h2>
          {expertScore && (
            <span className="rounded-[14px] bg-cobalt text-white px-3 py-1.5 font-display font-extrabold text-sm">
              {expertScore}/10
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(expertScores).map(([cat, score]) => (
            <div key={cat} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold capitalize">
                <span>{cat}</span>
                <span>{score}/10</span>
              </div>
              <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                <div className="h-full bg-cobalt rounded-full" style={{ width: `${(score / 10) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-[14px] bg-success/10 p-4 space-y-2">
            <div className="font-bold text-success uppercase">Pros</div>
            {pros.map((p, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <Check className="w-4 h-4 text-success shrink-0" />
                <span>{p}</span>
              </div>
            ))}
          </div>
          <div className="rounded-[14px] bg-danger/10 p-4 space-y-2">
            <div className="font-bold text-danger uppercase">Cons</div>
            {cons.map((c, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <X className="w-4 h-4 text-danger shrink-0" />
                <span>{c}</span>
              </div>
            ))}
          </div>
        </div>

        {verdict && <p className="text-sm text-muted italic">&ldquo;{verdict}&rdquo;</p>}
      </section>

      {/* User Reviews */}
      <section id="reviews" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl">Owner Reviews ({reviewList.length})</h2>
          <select
            value={reviewSort}
            onChange={(e) => setReviewSort(e.target.value as typeof reviewSort)}
            aria-label="Sort owner reviews"
            className="h-9 px-3 rounded-lg bg-surface-2 border border-border text-xs"
          >
            <option value="helpful">Most Helpful</option>
            <option value="latest">Latest</option>
            <option value="positive">Most Positive</option>
            <option value="critical">Most Critical</option>
          </select>
        </div>

        {sortedReviews.length === 0 ? (
          <p className="text-xs text-muted">No owner reviews yet. Be the first owner to share your experience below.</p>
        ) : (
          <div className="space-y-3">
            {sortedReviews.map((r) => (
              <div key={r.id} className="rounded-[14px] bg-surface-2 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm">{r.title}</div>
                  <button
                    type="button"
                    onClick={() => markHelpful(r.id)}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-cobalt"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> Helpful ({r.helpful})
                  </button>
                </div>
                <p className="text-xs text-muted">{r.body}</p>
                <div className="text-xs text-muted flex flex-wrap gap-3">
                  <span>By {r.userName}</span>
                  <span>{r.ownershipMonths} months owned</span>
                  <span>{r.kmDriven.toLocaleString("en-IN")} km driven</span>
                  {r.reportedMileage && <span className="text-cobalt font-semibold">{r.reportedMileage} kmpl</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={submitReview} className="border-t border-border pt-4 space-y-3 text-xs">
          <div className="font-bold text-sm">Write an Owner Review</div>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={revRating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRevRating(n)}
                className={`text-xl leading-none ${n <= revRating ? "text-amber-500" : "text-muted"}`}
              >
                ★
              </button>
            ))}
            <span className="ml-2 text-muted">{revRating ? `${revRating}/5` : "Tap to rate"}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review headline"
              className="h-10 px-3 rounded-lg bg-surface-2 border border-border"
            />
            <input
              type="number"
              step="0.1"
              value={revMileage}
              onChange={(e) => setRevMileage(e.target.value)}
              placeholder="Real-world mileage (kmpl)"
              className="h-10 px-3 rounded-lg bg-surface-2 border border-border"
            />
          </div>
          <textarea
            required
            value={revBody}
            onChange={(e) => setRevBody(e.target.value)}
            rows={3}
            placeholder="Share your ownership experience..."
            className="w-full p-3 rounded-lg bg-surface-2 border border-border"
          />
          {revSubmitted && (
            <p className="text-success font-semibold">Review submitted for moderation! It will appear once approved.</p>
          )}
          {revError && <p className="text-danger font-semibold">{revError}</p>}
          <button type="submit" className="rounded-lg bg-cobalt text-white px-5 py-2.5 font-bold">
            Submit Review
          </button>
        </form>
      </section>
    </>
  );
}

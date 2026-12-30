import { useState } from "react";
import type { ProblemWithAttempts } from "../lib/database";
import { RATINGS, ratingColor, ratingOutcome } from "../lib/ratings";

interface RatingButtonsProps {
    problem: ProblemWithAttempts;
    onRate: (problemId: string, rating: number) => void;
}

/** A single tab stop: arrow keys move between ratings, so long lists stay quick to tab through */
export default function RatingButtons({ problem, onRate }: RatingButtonsProps) {
    const [tabStop, setTabStop] = useState(1);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const last = RATINGS.length;
        let next: number;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (tabStop % last) + 1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = ((tabStop - 2 + last) % last) + 1;
        else if (e.key === "Home") next = 1;
        else if (e.key === "End") next = last;
        else return;
        e.preventDefault();
        (e.currentTarget.children[next - 1] as HTMLElement).focus();
    };

    return (
        <div
            className="rating-buttons"
            role="toolbar"
            aria-label={`Rate ${problem.problem_name}`}
            onKeyDown={handleKeyDown}
        >
            {RATINGS.map(({ value, meaning }) => {
                const description = `${meaning}. ${ratingOutcome(problem, value)}.`;
                return (
                    <button
                        key={value}
                        type="button"
                        tabIndex={value === tabStop ? 0 : -1}
                        onFocus={() => setTabStop(value)}
                        onClick={() => onRate(problem.id, value)}
                        title={description}
                        aria-label={`${value}: ${description}`}
                        className="rating-btn"
                        style={{ "--rating-color": ratingColor(value) } as React.CSSProperties}
                    >
                        {value}
                    </button>
                );
            })}
        </div>
    );
}

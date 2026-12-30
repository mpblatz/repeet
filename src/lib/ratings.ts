import type { ProblemWithAttempts } from "./database";

// Each rating is also the number of days until the problem comes back
export const RATINGS = [
    { value: 1, meaning: "Couldn't solve" },
    { value: 2, meaning: "Significant struggle" },
    { value: 3, meaning: "Minor struggle" },
    { value: 4, meaning: "Solved smoothly" },
    { value: 5, meaning: "Perfect solve" },
];

export const ratingColor = (rating: number): string => `var(--rating-${rating})`;

/**
 * Whether rating this problem a 5 now would master it (or keep it mastered)
 */
export const isMasteryAttempt = (problem: ProblemWithAttempts): boolean =>
    problem.status === "mastered" || (problem.status === "active" && problem.consecutive_fives >= 1);

/**
 * What happens to a problem when it gets this rating, e.g. "Back in 3 days"
 */
export const ratingOutcome = (problem: ProblemWithAttempts, rating: number): string => {
    if (rating === 5 && isMasteryAttempt(problem)) {
        return problem.status === "mastered" ? "Stays mastered" : "Mastered";
    }
    return rating === 1 ? "Back tomorrow" : `Back in ${rating} days`;
};

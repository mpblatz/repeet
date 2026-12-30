import { formatRelativeDate, isDue, type ProblemWithAttempts } from "../lib/database";
import ProblemTable, { type ProblemHandlers } from "./ProblemTable";
import RatingLegend from "./RatingLegend";

interface ReviewListProps extends ProblemHandlers {
    problems: ProblemWithAttempts[];
    auditProblem: ProblemWithAttempts | null;
    queueCount: number;
    onOpenQueue: () => void;
}

export default function ReviewList({ problems, auditProblem, queueCount, onOpenQueue, ...handlers }: ReviewListProps) {
    const due = [...(auditProblem ? [auditProblem] : []), ...problems.filter(isDue)];
    const upcoming = problems.filter((p) => !isDue(p));
    const next = upcoming[0];

    return (
        <>
            {due.length === 0 && (
                <div className="nothing-due">
                    <p>
                        Nothing due today.
                        {next?.next_review_date &&
                            ` ${next.problem_name} is next, due ${formatRelativeDate(next.next_review_date).toLowerCase()}.`}
                    </p>
                    {queueCount > 0 && (
                        <button type="button" className="btn btn-primary" onClick={onOpenQueue}>
                            Start a new problem from your queue
                        </button>
                    )}
                </div>
            )}

            <RatingLegend />
            <ProblemTable
                columns={[
                    "name",
                    "difficulty",
                    "topic",
                    "lastAttempt",
                    "lastRating",
                    "due",
                    "rate",
                    "actions",
                ]}
                groups={[
                    { label: "Due", problems: due },
                    { label: "Upcoming", problems: upcoming },
                ]}
                auditId={auditProblem?.id}
                {...handlers}
            />
        </>
    );
}

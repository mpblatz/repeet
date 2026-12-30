import { useEffect, useRef, type ReactNode } from "react";
import { ExternalLinkIcon, StarIcon } from "lucide-react";
import { formatRelativeDate, getLastAttempt, type ProblemWithAttempts } from "../lib/database";
import { isMasteryAttempt, ratingColor } from "../lib/ratings";
import RatingButtons from "./RatingButtons";
import RowActions from "./RowActions";

export interface ProblemHandlers {
    onRate: (problemId: string, rating: number) => void;
    onDelete: (problemId: string) => void;
    onEdit: (problem: ProblemWithAttempts) => void;
}

type ColumnKey =
    | "position"
    | "name"
    | "difficulty"
    | "topic"
    | "lastAttempt"
    | "mastered"
    | "lastRating"
    | "due"
    | "rate"
    | "actions";

interface Column {
    label: string;
    className?: string;
    render: (problem: ProblemWithAttempts, context: ProblemHandlers & { auditId?: string }) => ReactNode;
}

const formatDate = (date: string | null | undefined) =>
    date &&
    new Date(date).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "2-digit",
    });

const COLUMNS: Record<ColumnKey, Column> = {
    position: { label: "#", className: "cell-mono", render: (p) => p.queue_position },
    name: {
        label: "Problem",
        render: (p, { auditId }) => (
            <>
                {p.problem_link ? (
                    <a href={p.problem_link} target="_blank" rel="noopener noreferrer" className="problem-link">
                        {p.problem_name}
                        <ExternalLinkIcon size={12} aria-hidden="true" />
                    </a>
                ) : (
                    p.problem_name
                )}
                {p.id === auditId && (
                    <span
                        className="audit-tag"
                        title="A surprise check on a problem you've mastered. Below 5 puts it back in review."
                    >
                        Audit
                    </span>
                )}
                {p.status === "active" && isMasteryAttempt(p) && (
                    <span title="Rate this 5 again to master it" role="img" aria-label="Rate this 5 again to master it">
                        <StarIcon size={13} className="mastery-star" />
                    </span>
                )}
            </>
        ),
    },
    difficulty: {
        label: "Difficulty",
        render: (p) => <span className={`difficulty-${p.difficulty}`}>{p.difficulty}</span>,
    },
    topic: { label: "Topic", render: (p) => p.topic },
    lastAttempt: {
        label: "Last attempt",
        className: "cell-mono",
        render: (p) => formatDate(getLastAttempt(p)?.attempted_at),
    },
    mastered: {
        label: "Mastered",
        className: "cell-mono",
        render: (p) => formatDate(p.mastered_at ?? getLastAttempt(p)?.attempted_at),
    },
    lastRating: {
        label: "Last rating",
        className: "cell-mono",
        render: (p) =>
            p.last_rating && (
                <span className="last-rating" style={{ color: ratingColor(p.last_rating) }}>
                    {p.last_rating}
                </span>
            ),
    },
    due: { label: "Due", render: (p) => p.next_review_date && formatRelativeDate(p.next_review_date) },
    rate: { label: "Rate", render: (p, { onRate }) => <RatingButtons problem={p} onRate={onRate} /> },
    actions: {
        label: "Actions",
        render: (p, { onEdit, onDelete }) => <RowActions problem={p} onEdit={onEdit} onDelete={onDelete} />,
    },
};

interface ProblemTableProps extends ProblemHandlers {
    columns: ColumnKey[];
    /** Each group is separated from the one before by a line; labels are for screen readers */
    groups: { label?: string; problems: ProblemWithAttempts[] }[];
    /** Marks this problem as today's audit */
    auditId?: string;
}

/**
 * Headers and cells both come from `columns`, so a problem with missing data leaves a blank cell
 * rather than shifting the row. Roles are explicit because the mobile layout changes `display`,
 * which would otherwise drop the table semantics.
 */
export default function ProblemTable({ columns, groups, ...context }: ProblemTableProps) {
    const tableRef = useRef<HTMLTableElement>(null);
    // The row to move to if the one being used is rated or deleted out from under the keyboard
    const neighbourIdRef = useRef<string | null>(null);

    const rememberNeighbour = (e: React.FocusEvent) => {
        const rows = [...tableRef.current!.querySelectorAll<HTMLElement>(".problem-row")];
        const index = rows.findIndex((row) => row.contains(e.target));
        if (index !== -1) neighbourIdRef.current = (rows[index + 1] ?? rows[index - 1])?.dataset.id ?? null;
    };

    const order = groups.flatMap((group) => [group.label, ...group.problems.map((p) => p.id)]).join();
    useEffect(() => {
        // Focus falls back to the body when the focused element is removed
        if (!neighbourIdRef.current || document.activeElement !== document.body) return;
        const row = tableRef.current?.querySelector<HTMLElement>(`[data-id="${neighbourIdRef.current}"]`);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: "nearest" });
    }, [order]);

    return (
        <div className="list-card">
            <table ref={tableRef} role="table" className="problem-table" onFocus={rememberNeighbour}>
                <thead role="rowgroup">
                    <tr role="row">
                        {columns.map((key) => (
                            <th key={key} role="columnheader" scope="col" className={`col-${key}`}>
                                {key === "actions" ? <span className="sr-only">Actions</span> : COLUMNS[key].label}
                            </th>
                        ))}
                    </tr>
                </thead>
                {groups
                    .filter((group) => group.problems.length > 0)
                    .map((group) => (
                        <tbody key={group.label ?? "all"} role="rowgroup" aria-label={group.label}>
                            {group.problems.map((problem) => (
                                <tr
                                    key={problem.id}
                                    role="row"
                                    className="problem-row"
                                    data-id={problem.id}
                                    tabIndex={-1}
                                >
                                    {columns.map((key) => {
                                        const { label, className, render } = COLUMNS[key];
                                        return (
                                            <td
                                                key={key}
                                                role="cell"
                                                data-label={label}
                                                className={`cell-${key}${className ? ` ${className}` : ""}`}
                                            >
                                                {render(problem, context)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    ))}
            </table>
        </div>
    );
}

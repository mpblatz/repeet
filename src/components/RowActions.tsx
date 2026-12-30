import { PencilIcon, Trash2Icon } from "lucide-react";
import type { ProblemWithAttempts } from "../lib/database";

interface RowActionsProps {
    problem: ProblemWithAttempts;
    onEdit: (problem: ProblemWithAttempts) => void;
    onDelete: (problemId: string) => void;
}

export default function RowActions({ problem, onEdit, onDelete }: RowActionsProps) {
    return (
        <div className="row-actions">
            <button
                type="button"
                onClick={() => onEdit(problem)}
                title="Edit problem"
                aria-label={`Edit ${problem.problem_name}`}
                className="icon-btn"
            >
                <PencilIcon size={14} />
            </button>
            <button
                type="button"
                onClick={() => onDelete(problem.id)}
                title="Delete problem"
                aria-label={`Delete ${problem.problem_name}`}
                className="icon-btn icon-btn--delete"
            >
                <Trash2Icon size={14} />
            </button>
        </div>
    );
}

import { useState, type ComponentProps } from "react";
import type { ProblemWithAttempts } from "../lib/database";
import ProblemTable from "./ProblemTable";

// Short lists are quicker to scan than to filter
const MIN_TO_FILTER = 10;

const NO_FILTERS = { search: "", difficulty: "", topic: "" };

interface FilteredTableProps extends Omit<ComponentProps<typeof ProblemTable>, "groups"> {
    problems: ProblemWithAttempts[];
}

export default function FilteredTable({ problems, ...tableProps }: FilteredTableProps) {
    const [filters, setFilters] = useState(NO_FILTERS);
    const { search, difficulty, topic } = filters;
    const isFiltering = Boolean(search.trim() || difficulty || topic);

    // Keep the chosen topic listed even after its last problem leaves the list
    const topics = [...new Set([...problems.map((p) => p.topic), topic])].filter((t): t is string => !!t).sort();

    const query = search.trim().toLowerCase();
    const shown = problems.filter(
        (p) =>
            (!query || p.problem_name.toLowerCase().includes(query) || p.topic?.toLowerCase().includes(query)) &&
            (!difficulty || p.difficulty === difficulty) &&
            (!topic || p.topic === topic),
    );

    return (
        <>
            {(problems.length > MIN_TO_FILTER || isFiltering) && (
                <div className="filters" role="search">
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        placeholder="Search problems"
                        aria-label="Search by name or topic"
                    />
                    <select
                        value={difficulty}
                        onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
                        aria-label="Difficulty"
                    >
                        <option value="">All difficulties</option>
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                    </select>
                    <select
                        value={topic}
                        onChange={(e) => setFilters({ ...filters, topic: e.target.value })}
                        aria-label="Topic"
                    >
                        <option value="">All topics</option>
                        {topics.map((t) => (
                            <option key={t}>{t}</option>
                        ))}
                    </select>
                    <span className="filter-count" role="status">
                        {isFiltering && `${shown.length} of ${problems.length}`}
                    </span>
                    {isFiltering && (
                        <button type="button" className="btn" onClick={() => setFilters(NO_FILTERS)}>
                            Clear filters
                        </button>
                    )}
                </div>
            )}
            {shown.length > 0 ? (
                <ProblemTable groups={[{ problems: shown }]} {...tableProps} />
            ) : (
                <p className="list-description">No problems match these filters.</p>
            )}
        </>
    );
}

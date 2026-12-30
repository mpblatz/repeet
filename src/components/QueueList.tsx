import type { ProblemWithAttempts } from "../lib/database";
import FilteredTable from "./FilteredTable";
import type { ProblemHandlers } from "./ProblemTable";
import RatingLegend from "./RatingLegend";

interface QueueListProps extends ProblemHandlers {
    problems: ProblemWithAttempts[];
}

export default function QueueList({ problems, ...handlers }: QueueListProps) {
    return (
        <>
            <p className="list-description">
                These are problems you haven't attempted yet. Work through them in order, or jump ahead to any problem.
                Rate one and it moves to Review.
            </p>
            <RatingLegend />
            <FilteredTable
                columns={["position", "name", "difficulty", "topic", "rate", "actions"]}
                problems={problems}
                {...handlers}
            />
        </>
    );
}

import type { ProblemWithAttempts } from "../lib/database";
import FilteredTable from "./FilteredTable";
import type { ProblemHandlers } from "./ProblemTable";
import RatingLegend from "./RatingLegend";

interface MasteredListProps extends ProblemHandlers {
    problems: ProblemWithAttempts[];
}

export default function MasteredList({ problems, ...handlers }: MasteredListProps) {
    return (
        <>
            <p className="list-description">
                Your trophy case! These problems have been rated 5 twice in a row. They may appear as random audits (10%
                daily chance). Rating one below 5 puts it back in review.
            </p>
            <RatingLegend />
            <FilteredTable
                columns={[
                    "name",
                    "difficulty",
                    "topic",
                    "mastered",
                    "lastRating",
                    "rate",
                    "actions",
                ]}
                problems={problems}
                {...handlers}
            />
        </>
    );
}

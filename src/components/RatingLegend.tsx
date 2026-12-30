import { RATINGS, ratingColor } from "../lib/ratings";

/** Explains the 1–5 scale above lists whose rows only have room for the numbers */
export default function RatingLegend() {
    return (
        <ul className="rating-legend" aria-label="What each rating means">
            {RATINGS.map(({ value, meaning }) => (
                <li key={value}>
                    <span className="rating-legend-number" style={{ color: ratingColor(value) }}>
                        {value}
                    </span>
                    {meaning}
                </li>
            ))}
        </ul>
    );
}

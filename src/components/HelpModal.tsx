import { RATINGS, ratingColor } from "../lib/ratings";
import HowItWorks from "./HowItWorks";
import Modal from "./Modal";

interface HelpModalProps {
    signedIn: boolean;
    onClose: () => void;
}

export default function HelpModal({ signedIn, onClose }: HelpModalProps) {
    return (
        <Modal title="How Repeet works" size="wide" onClose={onClose}>
            <HowItWorks />

            <h3 className="help-heading">What the ratings mean</h3>
            <ul className="rating-guide-list">
                {RATINGS.map(({ value, meaning }) => (
                    <li key={value} className="rating-guide-row">
                        <span className="rating-guide-number" style={{ color: ratingColor(value) }}>
                            {value}
                        </span>
                        <span className="rating-guide-meaning">{meaning}</span>
                        <span className="rating-guide-next">
                            {value === 1 ? "Back tomorrow" : `Back in ${value} days`}
                        </span>
                    </li>
                ))}
            </ul>

            <h3 className="help-heading">Audits</h3>
            <p className="help-text">
                Now and then, a mastered problem shows up in Review with an Audit tag to check you still know it. Rate it
                5 and it stays mastered. Anything lower puts it back in review.
            </p>

            {!signedIn && (
                <>
                    <h3 className="help-heading">Where your problems are saved</h3>
                    <p className="help-text">
                        Only in this browser, until you sign in with Google. After that they sync across your devices.
                    </p>
                </>
            )}
        </Modal>
    );
}

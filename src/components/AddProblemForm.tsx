import { useState } from "react";
import { type ProblemDifficulty } from "../lib/database";

interface AddProblemFormProps {
    onCancel: () => void;
    /** Rejects if the save fails, so the form can stay open with the fields intact */
    onAdd: (problem: {
        problem_name: string;
        problem_link?: string;
        difficulty: ProblemDifficulty;
        source?: string;
        topic?: string;
    }) => Promise<void>;
}

export default function AddProblemForm({ onCancel, onAdd }: AddProblemFormProps) {
    const [name, setName] = useState("");
    const [link, setLink] = useState("");
    const [difficulty, setDifficulty] = useState<ProblemDifficulty>("Easy");
    const [topic, setTopic] = useState("");
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSubmitError("");
        try {
            await onAdd({
                problem_name: name,
                problem_link: link || undefined,
                difficulty,
                topic: topic || undefined,
                source: "custom",
            });
        } catch {
            setSubmitError("Couldn't add this problem. Your details are still here, so try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {submitError && (
                <div className="modal-error" role="alert">
                    {submitError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="modal-form">
                <div>
                    <label htmlFor="problem-name" className="modal-label">
                        Problem name <span className="modal-required">*</span>
                    </label>
                    <input
                        id="problem-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Two Sum"
                        required
                        data-autofocus
                        className="modal-field"
                    />
                </div>

                <div>
                    <label htmlFor="problem-link" className="modal-label">
                        LeetCode link
                    </label>
                    <input
                        id="problem-link"
                        type="url"
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                        placeholder="https://leetcode.com/problems/two-sum/"
                        className="modal-field"
                    />
                </div>

                <div>
                    <label htmlFor="difficulty" className="modal-label">
                        Difficulty <span className="modal-required">*</span>
                    </label>
                    <select
                        id="difficulty"
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as ProblemDifficulty)}
                        required
                        className="modal-field"
                    >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>
                </div>

                <div>
                    <label htmlFor="topic" className="modal-label">
                        Topic
                    </label>
                    <input
                        id="topic"
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Arrays, Trees, Dynamic Programming…"
                        className="modal-field"
                    />
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn" onClick={onCancel} disabled={loading}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? "Adding…" : "Add problem"}
                    </button>
                </div>
            </form>
        </>
    );
}

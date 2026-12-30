import { useState } from "react";
import { type ProblemDifficulty, type ProblemWithAttempts } from "../lib/database";
import Modal from "./Modal";

interface EditProblemModalProps {
    problem: ProblemWithAttempts;
    onClose: () => void;
    /** Rejects if the save fails, so the dialog can stay open with the fields intact */
    onSave: (
        problemId: string,
        updates: {
            problem_name: string;
            problem_link?: string;
            difficulty: ProblemDifficulty;
            topic?: string;
        }
    ) => Promise<void>;
}

export default function EditProblemModal({ problem, onClose, onSave }: EditProblemModalProps) {
    const [name, setName] = useState(problem.problem_name);
    const [link, setLink] = useState(problem.problem_link || "");
    const [difficulty, setDifficulty] = useState<ProblemDifficulty>(problem.difficulty);
    const [topic, setTopic] = useState(problem.topic || "");
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSubmitError("");
        try {
            await onSave(problem.id, {
                problem_name: name,
                problem_link: link || undefined,
                difficulty,
                topic: topic || undefined,
            });
        } catch {
            setSubmitError("Couldn't save your changes. They're still here, so try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal title="Edit problem" size="wide" onClose={onClose}>
            {submitError && (
                <div className="modal-error" role="alert">
                    {submitError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="modal-form">
                <div>
                    <label htmlFor="edit-problem-name" className="modal-label">
                        Problem name <span className="modal-required">*</span>
                    </label>
                    <input
                        id="edit-problem-name"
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
                    <label htmlFor="edit-problem-link" className="modal-label">
                        LeetCode link
                    </label>
                    <input
                        id="edit-problem-link"
                        type="url"
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                        placeholder="https://leetcode.com/problems/two-sum/"
                        className="modal-field"
                    />
                </div>

                <div>
                    <label htmlFor="edit-difficulty" className="modal-label">
                        Difficulty <span className="modal-required">*</span>
                    </label>
                    <select
                        id="edit-difficulty"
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
                    <label htmlFor="edit-topic" className="modal-label">
                        Topic
                    </label>
                    <input
                        id="edit-topic"
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Arrays, Trees, Dynamic Programming…"
                        className="modal-field"
                    />
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn" onClick={onClose} disabled={loading}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? "Saving…" : "Save changes"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

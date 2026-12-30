import { useEffect, useState } from "react";
import type { NewProblem, ProblemWithAttempts } from "../lib/database";
import { PRESETS, parseProblems, removeDuplicates, type PresetKey } from "../lib/bulkImport";

const MAX_ERRORS_SHOWN = 5;

interface ImportFormProps {
    /** A curated set to fill in as soon as the form opens */
    initialPreset?: PresetKey;
    /** Problems already in the app, which an import skips */
    existing: ProblemWithAttempts[];
    onCancel: () => void;
    /** Rejects if the import fails, so the form can stay open with the text intact */
    onImport: (problems: NewProblem[]) => Promise<void>;
}

export default function ImportForm({ initialPreset, existing, onCancel, onImport }: ImportFormProps) {
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const { problems: parsed, errors } = parseProblems(text);
    const problems = removeDuplicates(parsed, existing);
    const skipped = parsed.length - problems.length;

    const loadPreset = async (key: PresetKey) => {
        setSubmitError("");
        try {
            setText((await PRESETS[key].load()).default);
        } catch {
            setSubmitError("Couldn't load that problem set. Check your connection and try again.");
        }
    };

    useEffect(() => {
        if (!initialPreset) return;
        let cancelled = false;
        PRESETS[initialPreset].load().then(
            (preset) => !cancelled && setText(preset.default),
            () =>
                !cancelled && setSubmitError("Couldn't load that problem set. Check your connection and try again."),
        );
        return () => {
            cancelled = true;
        };
    }, [initialPreset]);

    const handleImport = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSubmitError("");
        try {
            await onImport(problems);
        } catch {
            setSubmitError("Couldn't import these problems. Your list is still here, so try again.");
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

            <form onSubmit={handleImport} className="modal-form">
                <div>
                    <p className="bulk-hint">Load a curated problem set:</p>
                    <div className="bulk-presets">
                        {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                            <button key={key} type="button" className="btn" onClick={() => loadPreset(key)}>
                                {PRESETS[key].label}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <label htmlFor="problems-text" className="modal-label">
                        Or paste your own, one per line
                    </label>
                    <p id="problems-format" className="bulk-hint">
                        Format: <code className="bulk-code">Name, Difficulty, Topic, URL</code>. Topic and URL are
                        optional.
                    </p>
                    <textarea
                        id="problems-text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder={
                            "Two Sum, Easy, Array, https://leetcode.com/problems/two-sum/\nValid Parentheses, Easy, Stack"
                        }
                        rows={8}
                        required
                        data-autofocus
                        aria-describedby="problems-format problems-status"
                        aria-invalid={errors.length > 0}
                        className="modal-field modal-textarea"
                    />
                    <div id="problems-status" aria-live="polite">
                        {problems.length > 0 && (
                            <p className="bulk-count">
                                {problems.length} problem{problems.length !== 1 ? "s" : ""} ready to import
                            </p>
                        )}
                        {skipped > 0 && (
                            <p className="bulk-count">
                                {problems.length === 0 && errors.length === 0
                                    ? "Nothing new to import. These problems are already in Repeet."
                                    : `${skipped} duplicate${skipped !== 1 ? "s" : ""} will be skipped`}
                            </p>
                        )}
                        {errors.length > 0 && (
                            <div className="bulk-errors">
                                <p>
                                    Fix {errors.length} line{errors.length !== 1 ? "s" : ""} to import:
                                </p>
                                <ul>
                                    {errors.slice(0, MAX_ERRORS_SHOWN).map((error) => (
                                        <li key={error.line}>
                                            Line {error.line}: {error.message}
                                        </li>
                                    ))}
                                    {errors.length > MAX_ERRORS_SHOWN && (
                                        <li>And {errors.length - MAX_ERRORS_SHOWN} more</li>
                                    )}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn" onClick={onCancel} disabled={loading}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading || problems.length === 0 || errors.length > 0}
                    >
                        {loading
                            ? "Importing…"
                            : problems.length === 0
                              ? "Import problems"
                              : `Import ${problems.length} problem${problems.length !== 1 ? "s" : ""}`}
                    </button>
                </div>
            </form>
        </>
    );
}

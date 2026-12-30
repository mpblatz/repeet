import { useState, type ComponentProps } from "react";
import type { PresetKey } from "../lib/bulkImport";
import AddProblemForm from "./AddProblemForm";
import ImportForm from "./ImportForm";
import Modal from "./Modal";

export type AddMode = "one" | "import";

interface AddProblemsModalProps {
    initialMode: AddMode;
    /** A curated set to fill the import side with */
    initialPreset?: PresetKey;
    existing: ComponentProps<typeof ImportForm>["existing"];
    onClose: () => void;
    onAdd: ComponentProps<typeof AddProblemForm>["onAdd"];
    onImport: ComponentProps<typeof ImportForm>["onImport"];
}

const MODES: { key: AddMode; label: string }[] = [
    { key: "one", label: "One problem" },
    { key: "import", label: "Import a list" },
];

export default function AddProblemsModal({
    initialMode,
    initialPreset,
    existing,
    onClose,
    onAdd,
    onImport,
}: AddProblemsModalProps) {
    const [mode, setMode] = useState(initialMode);

    return (
        <Modal title="Add problems" size="wider" onClose={onClose}>
            <div className="view-tabs add-modes" role="group" aria-label="How to add">
                {MODES.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={mode === key}
                        className={`view-tab${mode === key ? " active" : ""}`}
                        onClick={() => setMode(key)}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* Both stay mounted, so switching doesn't lose what's been typed */}
            <div hidden={mode !== "one"}>
                <AddProblemForm onCancel={onClose} onAdd={onAdd} />
            </div>
            <div hidden={mode !== "import"}>
                <ImportForm initialPreset={initialPreset} existing={existing} onCancel={onClose} onImport={onImport} />
            </div>
        </Modal>
    );
}

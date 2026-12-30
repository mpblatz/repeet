import Modal from "./Modal";

interface DeleteProblemModalProps {
    name: string;
    onClose: () => void;
    onConfirm: () => void;
}

export default function DeleteProblemModal({ name, onClose, onConfirm }: DeleteProblemModalProps) {
    return (
        <Modal title="Delete problem" onClose={onClose}>
            <p className="modal-copy">
                This permanently deletes <strong>{name}</strong> and its attempt history. This cannot be undone.
            </p>
            <div className="modal-actions">
                <button type="button" className="btn" onClick={onClose} data-autofocus>
                    Cancel
                </button>
                <button type="button" className="btn btn-danger" onClick={onConfirm}>
                    Delete problem
                </button>
            </div>
        </Modal>
    );
}

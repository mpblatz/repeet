import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import {
    supabase,
    storage,
    applyRating,
    isDue,
    partitionProblems,
    restoreRating,
    getLastAttempt,
    type ProblemWithAttempts,
    type NewProblem,
    type ProblemUpdates,
} from "./lib/database";
import type { PresetKey } from "./lib/bulkImport";
import { ratingOutcome } from "./lib/ratings";
import AuthModal from "./components/AuthModal";
import QueueList from "./components/QueueList";
import ReviewList from "./components/ReviewList";
import MasteredList from "./components/MasteredList";
import AddProblemsModal, { type AddMode } from "./components/AddProblemsModal";
import EditProblemModal from "./components/EditProblemModal";
import DeleteProblemModal from "./components/DeleteProblemModal";
import DeleteAllModal from "./components/DeleteAllModal";
import HelpModal from "./components/HelpModal";
import HowItWorks from "./components/HowItWorks";
import EmptyState from "./components/EmptyState";
import Menu from "./components/Menu";
import { CircleUserIcon, EllipsisIcon, MoonIcon, PlusIcon, SunIcon, XIcon } from "lucide-react";

type View = "queue" | "review" | "mastered";

interface Toast {
    id: number;
    message: string;
    type: "success" | "error";
    action?: { label: string; onClick: () => void };
}

// Toasts offering an action stay longer, so there's time to use it
const TOAST_MS = 4000;
const ACTION_TOAST_MS = 10000;

// Rating moves the next row's buttons under the cursor; ignore a double-click landing on them
const RATE_COOLDOWN_MS = 400;

// Last data seen while signed in, so the app can render instantly while it refreshes
const CACHE_KEY = "repeet-cache";

interface CachedData {
    email: string | undefined;
    problems: ProblemWithAttempts[];
    auditProblemId: string | null;
}

function readCache(): CachedData | null {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function getInitialTheme(): string {
    const stored = localStorage.getItem("repeet-theme");
    if (stored === "light" || stored === "dark") return stored;
    return "light";
}

function applyTheme(theme: string) {
    document.getElementById("root")?.setAttribute("data-theme", theme);
    document.documentElement.style.backgroundColor = theme === "dark" ? "#0e0e11" : "#f8f8f8";
    localStorage.setItem("repeet-theme", theme);
}

function ThemeToggle() {
    const [theme, setTheme] = useState(getInitialTheme);
    const other = theme === "light" ? "dark" : "light";
    const label = `Switch to ${other} theme`;

    return (
        <button
            type="button"
            className="btn btn-icon"
            aria-label={label}
            title={label}
            onClick={() => {
                setTheme(other);
                applyTheme(other);
            }}
        >
            {other === "dark" ? <MoonIcon size={16} /> : <SunIcon size={16} />}
        </button>
    );
}

function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
    // Always rendered, so screen readers are already watching it when a message arrives
    return (
        <div className="toast-container" role="status">
            {toasts.map((toast) => (
                <div key={toast.id} className={`toast toast--${toast.type} animate-fade-in`}>
                    <span className="toast-message">{toast.message}</span>
                    {toast.action && (
                        <button
                            type="button"
                            className="toast-action"
                            onClick={() => {
                                onDismiss(toast.id);
                                toast.action!.onClick();
                            }}
                        >
                            {toast.action.label}
                        </button>
                    )}
                    <button
                        type="button"
                        className="toast-dismiss"
                        aria-label="Dismiss"
                        onClick={() => onDismiss(toast.id)}
                    >
                        <XIcon size={14} />
                    </button>
                </div>
            ))}
        </div>
    );
}

function App() {
    const [cache] = useState(readCache);
    const [session, setSession] = useState<Session | null>(null);
    const previousSessionRef = useRef<Session | null>(null);
    const [authResolved, setAuthResolved] = useState(false);
    // Only block on a loading screen when there's no cached data to show
    const [loading, setLoading] = useState(!cache);
    const [loadFailed, setLoadFailed] = useState(false);
    const loadIdRef = useRef(0);
    // Saves in progress, and how many have ever started, so a load can tell if it raced one
    const pendingWritesRef = useRef(new Set<Promise<unknown>>());
    const writeCountRef = useRef(0);
    const mergingRef = useRef(false);

    const [problems, setProblems] = useState<ProblemWithAttempts[]>(cache?.problems ?? []);
    const [auditProblemId, setAuditProblemId] = useState<string | null>(cache?.auditProblemId ?? null);

    const [currentView, setCurrentView] = useState<View>("review");
    // Open when set; `preset` fills the import side with a curated set
    const [addDialog, setAddDialog] = useState<{ mode: AddMode; preset?: PresetKey } | null>(null);
    const [showHelpModal, setShowHelpModal] = useState(false);
    const [editingProblem, setEditingProblem] = useState<ProblemWithAttempts | null>(null);
    const [deletingProblem, setDeletingProblem] = useState<ProblemWithAttempts | null>(null);
    const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextToastIdRef = useRef(0);
    const undoToastIdRef = useRef<number | null>(null);
    const lastRatedAtRef = useRef(-Infinity);

    const {
        queue: queueProblems,
        review: reviewProblems,
        mastered: masteredProblems,
    } = useMemo(() => partitionProblems(problems), [problems]);
    const auditProblem = useMemo(
        () => problems.find((p) => p.id === auditProblemId && p.status === "mastered") ?? null,
        [problems, auditProblemId],
    );

    // Apply stored theme on mount
    useEffect(() => {
        applyTheme(getInitialTheme());
    }, []);

    const dismissToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const addToast = useCallback(
        (message: string, type: Toast["type"], action?: Toast["action"]): number => {
            const id = ++nextToastIdRef.current;
            setToasts((prev) => [...prev, { id, message, type, action }]);
            setTimeout(() => dismissToast(id), action ? ACTION_TOAST_MS : TOAST_MS);
            return id;
        },
        [dismissToast],
    );

    // An undo is only safe while its rating is the latest change, so withdraw it when something else changes
    const withdrawUndo = () => {
        if (undoToastIdRef.current !== null) dismissToast(undoToastIdRef.current);
        undoToastIdRef.current = null;
    };

    const trackWrite = <T,>(write: Promise<T>): Promise<T> => {
        writeCountRef.current++;
        pendingWritesRef.current.add(write);
        const done = () => pendingWritesRef.current.delete(write);
        write.then(done, done);
        return write;
    };

    // Refresh data in the background; results from an older, superseded load are dropped
    const loadAllData = useCallback(async () => {
        const loadId = ++loadIdRef.current;
        try {
            let data;
            let writesBefore;
            // If something was saved while loading, the result may predate it, so load again
            do {
                await Promise.allSettled([...pendingWritesRef.current]);
                writesBefore = writeCountRef.current;
                data = await storage.loadAll();
                if (loadId !== loadIdRef.current) return;
            } while (writeCountRef.current !== writesBefore);
            setProblems(data.problems);
            setAuditProblemId(data.auditProblemId);
            setLoadFailed(false);
        } catch (error) {
            console.error("Error loading data:", error);
            if (loadId === loadIdRef.current) setLoadFailed(true);
        } finally {
            if (loadId === loadIdRef.current) setLoading(false);
        }
    }, []);

    // Move problems added while signed out into the account. They stay on this device until that succeeds
    const mergeLocalData = useCallback(async () => {
        if (mergingRef.current) return;
        mergingRef.current = true;
        try {
            const merged = await storage.migrateLocalData();
            if (merged > 0) {
                addToast(`Merged ${merged} local problem${merged !== 1 ? "s" : ""} into your account`, "success");
            }
        } catch (error) {
            console.error("Error merging local data:", error);
            addToast(
                "Couldn't add this device's problems to your account. They're still saved here, and we'll try again next time you open Repeet.",
                "error",
            );
        } finally {
            mergingRef.current = false;
        }
        loadAllData();
    }, [addToast, loadAllData]);

    useEffect(() => {
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            const wasSignedOut = !previousSessionRef.current;
            previousSessionRef.current = session;
            storage.setUser(session?.user.id ?? null);
            setSession(session);
            setAuthResolved(true);

            // Defer Supabase calls out of the auth callback — awaiting them inside it can deadlock the client
            setTimeout(() => {
                if (_event === "INITIAL_SESSION") {
                    loadAllData();
                    // Picks up a merge that failed last time
                    if (session && storage.hasLocalData()) mergeLocalData();
                } else if (session && wasSignedOut && (_event === "SIGNED_IN" || _event === "TOKEN_REFRESHED")) {
                    mergeLocalData();
                } else if (_event === "SIGNED_OUT") {
                    loadAllData();
                }
            }, 0);
        });
        return () => subscription.unsubscribe();
    }, [loadAllData, mergeLocalData]);

    // Keep the startup cache in sync with what a signed-in user is looking at
    useEffect(() => {
        if (!authResolved) return;
        if (session) {
            const data: CachedData = { email: session.user.email, problems, auditProblemId };
            localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        } else {
            localStorage.removeItem(CACHE_KEY);
        }
    }, [authResolved, session, problems, auditProblemId]);

    // Show a change immediately, then persist it; on failure roll back and resync from storage
    const applyOptimistic = async (
        next: ProblemWithAttempts[],
        persist: () => Promise<void>,
        errorMessage: string,
    ): Promise<boolean> => {
        const previous = problems;
        setProblems(next);
        try {
            await trackWrite(persist());
            return true;
        } catch (error) {
            console.error(`${errorMessage}:`, error);
            setProblems(previous);
            addToast(errorMessage, "error");
            loadAllData();
            return false;
        }
    };

    // Add and import let failures through to their dialog, which stays open and shows them
    const handleAddProblem = async (problem: NewProblem) => {
        const added = await trackWrite(storage.addProblem(problem));
        setProblems((prev) => [...prev, added]);
        setAddDialog(null);
        addToast(`Added "${problem.problem_name}" to queue`, "success");
    };

    const handleBulkAddProblems = async (newProblems: NewProblem[]) => {
        const added = await trackWrite(storage.addProblems(newProblems));
        setProblems((prev) => [...prev, ...added]);
        setAddDialog(null);
        setCurrentView("queue");
        addToast(`Imported ${newProblems.length} problem${newProblems.length !== 1 ? "s" : ""} to queue`, "success");
    };

    const handleRateProblem = async (problemId: string, rating: number) => {
        const problem = problems.find((p) => p.id === problemId);
        if (!problem || performance.now() - lastRatedAtRef.current < RATE_COOLDOWN_MS) return;
        lastRatedAtRef.current = performance.now();

        const rated = applyRating(problem, rating);
        const wasAudit = problemId === auditProblemId;

        const showRated = () => {
            setProblems((prev) => prev.map((p) => (p.id === problemId ? rated : p)));
            if (wasAudit) setAuditProblemId(null);
        };
        const showPrevious = () => {
            setProblems((prev) => prev.map((p) => (p.id === problemId ? restoreRating(p, problem) : p)));
            if (wasAudit) setAuditProblemId(problemId);
        };

        // The audit marker is secondary: failing to save it must not be reported as losing the rating
        const saveAudit = async (auditId: string | null) => {
            if (!wasAudit) return;
            try {
                await storage.setAuditProblem(auditId);
            } catch (error) {
                console.error("Error saving audit:", error);
            }
        };
        const save = async () => {
            await storage.rateProblem(rated);
            await saveAudit(null);
        };
        const saveUndo = async () => {
            await storage.undoRating(problem, getLastAttempt(rated)!.id);
            await saveAudit(problemId);
        };

        showRated();
        const saved = trackWrite(save());

        const undo = async () => {
            try {
                await saved;
            } catch {
                return; // Never saved, and already rolled back below
            }
            showPrevious();
            try {
                await trackWrite(saveUndo());
                addToast(`Rating undone for "${problem.problem_name}"`, "success");
            } catch (error) {
                console.error("Error undoing rating:", error);
                addToast("Couldn't undo that rating. Showing the saved version.", "error");
                loadAllData();
            }
        };

        withdrawUndo();
        const toastId = addToast(`${problem.problem_name}: ${ratingOutcome(problem, rating).toLowerCase()}`, "success", {
            label: "Undo",
            onClick: undo,
        });
        undoToastIdRef.current = toastId;

        try {
            await saved;
        } catch (error) {
            console.error("Error rating problem:", error);
            dismissToast(toastId);
            showPrevious();
            addToast(`Couldn't save your rating for "${problem.problem_name}". Try again.`, "error");
            loadAllData();
        }
    };

    const handleDeleteProblem = async (problemId: string) => {
        setDeletingProblem(null);
        withdrawUndo();
        const ok = await applyOptimistic(
            problems.filter((p) => p.id !== problemId),
            () => storage.deleteProblem(problemId),
            "Couldn't delete that problem. Try again.",
        );
        if (ok) addToast("Problem deleted", "success");
    };

    const handleDeleteAllProblems = async () => {
        setShowDeleteAllModal(false);
        withdrawUndo();
        const ok = await applyOptimistic([], () => storage.deleteAllProblems(), "Couldn't delete your problems. Try again.");
        if (ok) addToast("Deleted all problems", "success");
    };

    // Failures go through to the dialog, which stays open and shows them
    const handleUpdateProblem = async (problemId: string, updates: ProblemUpdates) => {
        await trackWrite(storage.updateProblem(problemId, updates));
        setProblems((prev) =>
            prev.map((p) =>
                p.id === problemId
                    ? {
                          ...p,
                          problem_name: updates.problem_name,
                          problem_link: updates.problem_link || null,
                          difficulty: updates.difficulty,
                          topic: updates.topic || null,
                      }
                    : p,
            ),
        );
        setEditingProblem(null);
        addToast(`Updated "${updates.problem_name}"`, "success");
    };

    const handleAuthSuccess = (message: string) => {
        addToast(message, "success");
    };

    const handleAuthError = (message: string) => {
        addToast(message, "error");
    };

    const handleLogout = async () => {
        withdrawUndo();
        await supabase.auth.signOut();
        // Clear local problem data so signed-out view is clean
        localStorage.removeItem("repeet-problems");
        localStorage.removeItem("repeet-audit");
        addToast("Signed out", "success");
    };

    const dueCount = reviewProblems.filter(isDue).length + (auditProblem ? 1 : 0);
    const views: { key: View; label: string; count: number }[] = [
        { key: "review", label: "Review", count: dueCount },
        { key: "queue", label: "Queue", count: queueProblems.length },
        { key: "mastered", label: "Mastered", count: masteredProblems.length },
    ];

    const deleteAllItem =
        problems.length > 0
            ? [{ label: "Delete all problems", onClick: () => setShowDeleteAllModal(true), danger: true }]
            : [];

    const openQueue = () => setCurrentView("queue");
    const addActions = [
        { label: "Import NeetCode 150", onClick: () => setAddDialog({ mode: "import", preset: "neetcode150" }) },
        { label: "Add a problem", onClick: () => setAddDialog({ mode: "one" }) },
    ];
    const rowHandlers = {
        onRate: handleRateProblem,
        onDelete: (id: string) => setDeletingProblem(problems.find((p) => p.id === id) ?? null),
        onEdit: setEditingProblem,
    };

    const renderView = () => {
        if (problems.length === 0) {
            return (
                <EmptyState title="Add your first problems" actions={addActions} footer={<HowItWorks />}>
                    Repeet schedules your LeetCode practice, so you solve each problem again before you forget it.
                </EmptyState>
            );
        }

        switch (currentView) {
            case "review":
                if (reviewProblems.length === 0 && !auditProblem) {
                    return queueProblems.length > 0 ? (
                        <EmptyState title="Nothing to review" actions={[{ label: "Open your queue", onClick: openQueue }]}>
                            Solve a problem from your queue and rate it. It will show up here when it's time to try it
                            again.
                        </EmptyState>
                    ) : (
                        <EmptyState title="Nothing to review" actions={addActions}>
                            Everything you've added is mastered. Add more problems to keep going.
                        </EmptyState>
                    );
                }
                return (
                    <ReviewList
                        problems={reviewProblems}
                        auditProblem={auditProblem}
                        queueCount={queueProblems.length}
                        onOpenQueue={openQueue}
                        {...rowHandlers}
                    />
                );
            case "queue":
                return queueProblems.length === 0 ? (
                    <EmptyState title="Your queue is empty" actions={addActions}>
                        You've attempted every problem you've added.
                    </EmptyState>
                ) : (
                    <QueueList problems={queueProblems} {...rowHandlers} />
                );
            case "mastered":
                return masteredProblems.length === 0 ? (
                    <EmptyState
                        title="No mastered problems yet"
                        actions={[
                            reviewProblems.length > 0
                                ? { label: "Go to review", onClick: () => setCurrentView("review") }
                                : { label: "Open your queue", onClick: openQueue },
                        ]}
                    >
                        Rate a problem 5 twice in a row to master it.
                    </EmptyState>
                ) : (
                    <MasteredList problems={masteredProblems} {...rowHandlers} />
                );
        }
    };

    // Until auth resolves, assume the cached user is still signed in
    const email = authResolved ? session?.user.email : cache?.email;

    if (loading) {
        return (
            <div className="app-loading">
                <p>Loading…</p>
            </div>
        );
    }

    return (
        <div className="app">
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
            <div className="app-container">
                {/* Header */}
                <header className="app-header">
                    <h1 className="brand">Repeet</h1>
                    <div className="header-actions">
                        <button type="button" className="btn" onClick={() => setShowHelpModal(true)}>
                            Help
                        </button>
                        <ThemeToggle />
                        {email ? (
                            <Menu
                                label="Account"
                                icon={<CircleUserIcon size={16} />}
                                heading={email}
                                items={[{ label: "Sign out", onClick: handleLogout }, ...deleteAllItem]}
                            />
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => setShowAuthModal(true)}
                                >
                                    Sign in
                                </button>
                                {deleteAllItem.length > 0 && (
                                    <Menu
                                        label="More actions"
                                        icon={<EllipsisIcon size={16} />}
                                        items={deleteAllItem}
                                    />
                                )}
                            </>
                        )}
                    </div>
                </header>

                {/* Navigation */}
                <nav className="app-nav">
                    <div className="view-tabs">
                        {views.map((v) => (
                            <button
                                key={v.key}
                                type="button"
                                onClick={() => setCurrentView(v.key)}
                                aria-current={currentView === v.key ? "page" : undefined}
                                className={`view-tab${currentView === v.key ? " active" : ""}`}
                            >
                                {v.label}
                                <span className="view-tab-count">{v.count}</span>
                            </button>
                        ))}
                    </div>

                    <div className="nav-spacer" />

                    <button type="button" className="btn" onClick={() => setAddDialog({ mode: "one" })}>
                        <PlusIcon size={14} aria-hidden="true" />
                        Add
                    </button>
                </nav>

                {/* Main Content */}
                <main>
                    {loadFailed && (
                        <div className="load-error" role="alert">
                            <p>
                                {problems.length > 0
                                    ? "Couldn't refresh your problems, so this may be out of date."
                                    : "Couldn't load your problems. Check your connection and try again."}
                            </p>
                            <button type="button" className="btn" onClick={loadAllData}>
                                Try again
                            </button>
                        </div>
                    )}
                    {(problems.length > 0 || !loadFailed) && renderView()}
                </main>

                {/* Footer */}
                <footer className="app-footer">
                    <span>
                        Works well with{" "}
                        <a href="https://neetcode.io" target="_blank" rel="noopener noreferrer">
                            neetcode.io
                        </a>
                    </span>
                    <span>
                        Made by{" "}
                        <a href="https://mpblatz.com" target="_blank" rel="noopener noreferrer">
                            mpblatz.com
                        </a>
                    </span>
                </footer>

                {showAuthModal && (
                    <AuthModal
                        onClose={() => setShowAuthModal(false)}
                        onSuccess={handleAuthSuccess}
                        onError={handleAuthError}
                    />
                )}
                {addDialog && (
                    <AddProblemsModal
                        initialMode={addDialog.mode}
                        initialPreset={addDialog.preset}
                        existing={problems}
                        onClose={() => setAddDialog(null)}
                        onAdd={handleAddProblem}
                        onImport={handleBulkAddProblems}
                    />
                )}
                {showHelpModal && <HelpModal signedIn={Boolean(email)} onClose={() => setShowHelpModal(false)} />}
                {editingProblem && (
                    <EditProblemModal
                        problem={editingProblem}
                        onClose={() => setEditingProblem(null)}
                        onSave={handleUpdateProblem}
                    />
                )}
                {deletingProblem && (
                    <DeleteProblemModal
                        name={deletingProblem.problem_name}
                        onClose={() => setDeletingProblem(null)}
                        onConfirm={() => handleDeleteProblem(deletingProblem.id)}
                    />
                )}
                {showDeleteAllModal && (
                    <DeleteAllModal
                        count={problems.length}
                        onClose={() => setShowDeleteAllModal(false)}
                        onConfirm={handleDeleteAllProblems}
                    />
                )}
            </div>
        </div>
    );
}

export default App;

import type { NewProblem, Problem, ProblemDifficulty } from "./database";

const DIFFICULTIES: ProblemDifficulty[] = ["Easy", "Medium", "Hard"];

const matchDifficulty = (value: string) => DIFFICULTIES.find((d) => d.toLowerCase() === value.toLowerCase());

// Curated sets are loaded on demand so they stay out of the main bundle
export const PRESETS = {
    neetcode150: {
        label: "NeetCode 150 (LeetCode links)",
        load: () => import("../assets/neetcode-150.txt?raw"),
    },
    neetcode150Links: {
        label: "NeetCode 150 (NeetCode.io links)",
        load: () => import("../assets/neetcode-150-neetcode-links.txt?raw"),
    },
    grind75: {
        label: "Grind 75",
        load: () => import("../assets/grind-75.txt?raw"),
    },
};

export type PresetKey = keyof typeof PRESETS;

export interface ImportError {
    line: number;
    message: string;
}

/**
 * Parse "Name, Difficulty, Topic, URL" lines. Names may contain commas: everything before the
 * difficulty is the name.
 */
export const parseProblems = (text: string): { problems: NewProblem[]; errors: ImportError[] } => {
    const problems: NewProblem[] = [];
    const errors: ImportError[] = [];

    text.split("\n").forEach((rawLine, index) => {
        if (!rawLine.trim()) return;
        const line = index + 1;
        const parts = rawLine.split(",").map((part) => part.trim());
        const difficultyIndex = parts.findIndex((part, i) => i > 0 && matchDifficulty(part));

        if (difficultyIndex === -1) {
            errors.push({ line, message: "Add a difficulty after the name: Easy, Medium, or Hard." });
            return;
        }

        const name = parts.slice(0, difficultyIndex).join(", ");
        if (!parts[0]) {
            errors.push({ line, message: "Add a problem name at the start." });
            return;
        }

        const rest = parts.slice(difficultyIndex + 1);
        const hasLink = /^https?:\/\//i.test(rest[rest.length - 1] ?? "");
        if (!hasLink && rest.length > 1 && rest[rest.length - 1]) {
            errors.push({ line, message: "Start the link with https://, or leave it out." });
            return;
        }

        const topicParts = hasLink ? rest.slice(0, -1) : rest;
        problems.push({
            problem_name: name,
            difficulty: matchDifficulty(parts[difficultyIndex])!,
            topic: topicParts.filter(Boolean).join(", ") || undefined,
            problem_link: hasLink ? rest[rest.length - 1] : undefined,
        });
    });

    return { problems, errors };
};

const nameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || name;
const linkKey = (link: string) => link.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");

/**
 * Drop problems that share a name or link with an existing one, or with an earlier one in the same import
 */
export const removeDuplicates = (
    problems: NewProblem[],
    existing: Pick<Problem, "problem_name" | "problem_link">[],
): NewProblem[] => {
    const names = new Set(existing.map((p) => nameKey(p.problem_name)));
    const links = new Set(existing.flatMap((p) => (p.problem_link ? [linkKey(p.problem_link)] : [])));

    return problems.filter((p) => {
        const name = nameKey(p.problem_name);
        const link = p.problem_link && linkKey(p.problem_link);
        if (names.has(name) || (link && links.has(link))) return false;
        names.add(name);
        if (link) links.add(link);
        return true;
    });
};

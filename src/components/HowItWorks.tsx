const STEPS = [
    {
        title: "Add problems",
        text: "Import NeetCode 150 or Grind 75, or add your own. They wait in your queue.",
    },
    {
        title: "Solve one, then rate it",
        text: "Click its name to open it. When you're done, rate how it went from 1 (couldn't solve) to 5 (perfect solve).",
    },
    {
        title: "Solve it again when it comes back",
        text: "Your rating is how many days until it returns to Review, so the ones you struggle with come back sooner.",
    },
    {
        title: "Master it",
        text: "Rate a problem 5 twice in a row and it moves to Mastered.",
    },
];

export default function HowItWorks() {
    return (
        <ol className="how-steps">
            {STEPS.map((step) => (
                <li key={step.title}>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                </li>
            ))}
        </ol>
    );
}

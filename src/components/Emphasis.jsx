// Shows *words between asterisks* in italics, for text that lives in JSON.
export default function Emphasis({ children }) {
  return children
    .split("*")
    .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part));
}

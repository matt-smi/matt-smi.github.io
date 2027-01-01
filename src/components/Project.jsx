import Emphasis from "@/components/Emphasis";
import styles from "@/app/ui/project.module.css";

// A project's name, tech and description. `detailed` adds the dates, and a ♥
// for favourites.
export default function Project({ project, detailed = false }) {
  const favourite = project.name.includes("♥");
  return (
    <div className={styles.item}>
      <span className={styles.name}>
        <a href={project.link} target="_blank" rel="noreferrer">
          {project.name.replace("♥", "").trim()}
        </a>
        {detailed && favourite && " ♥"}
      </span>
      <span className={styles.meta}>
        {project.tech.join(" • ").toLowerCase()}
      </span>
      <span className={styles.desc}>
        <Emphasis>{project.desc}</Emphasis>
      </span>
      {detailed && (
        <span className={styles.meta}>{project.time.join(" – ")}</span>
      )}
    </div>
  );
}

import work from "@/data/work.json";
import styles from "@/app/ui/home.module.css";

export const JobIntro = () => {
  const employed = work.employed;
  const curr = work.jobs[0];

  const content = employed
    ? curr.role
    : "Seeking roles in " + work.roles.join(", ");

  return <div className={styles.accent}>{content}</div>;
};

// The last sentence of the intro.
export const CurrentJob = () =>
  work.employed ? (
    <>
      {" "}
      Currently at{" "}
      <a
        className={styles.company}
        href={work.jobs[0].link}
        target="_blank"
        rel="noreferrer"
      >
        {work.jobs[0].name}
      </a>
      .
    </>
  ) : null;

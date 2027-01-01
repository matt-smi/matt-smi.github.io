import Project from "@/components/Project";
import projects from "@/data/projects.json";
import styles from "@/app/ui/projects.module.css";

// The year a project ended, or started if it's still going.
const yearOf = ({ time }) =>
  time.findLast((date) => /\d{4}$/.test(date)).slice(-4);

const years = [...new Set(projects.map(yearOf))].sort().reverse();

const Projects = () => {
  return (
    <>
      <section>
        <h1>Projects</h1>
        <p>Some passion projects I've worked on over the years.</p>
      </section>
      <div className="data">
        {years.map((year) => (
          <section key={year} className={styles.year}>
            <h2>{year}</h2>
            <ul>
              {projects
                .filter((project) => yearOf(project) === year)
                .map((project) => (
                  <li key={project.name}>
                    <Project project={project} detailed />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <p className={styles.note}>♥ personal favourites</p>
    </>
  );
};

export default Projects;

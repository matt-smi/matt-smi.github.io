import Link from "next/link";
import Project from "@/components/Project";
import { CurrentJob, JobIntro } from "@/components/Work";
import Hockey from "@/components/sketches/Hockey";
import SnailGame from "@/components/sketches/SnailGame";
import Spaceship from "@/components/sketches/Spaceship";
import Waveform from "@/components/sketches/Waveform";
import projects from "@/data/projects.json";
import styles from "@/app/ui/home.module.css";

const favourites = projects.filter((project) => project.name.includes("♥"));

// Keyed by "sketch" in projects.json.
const sketches = {
  hockey: Hockey,
  spaceship: Spaceship,
  snail: SnailGame,
  waveform: Waveform,
};

export default function Home() {
  return (
    <>
      <section className={styles.hero}>
        <h1>Matthew Smith</h1>
        <JobIntro />
        <p>
          Background in physics, machine learning, and software engineering.
          Interested in low-level languages and distributed systems.
          <CurrentJob />
        </p>
      </section>

      <section className={styles.projects} aria-label="Projects">
        <ul className={styles.list}>
          {favourites.map((project) => {
            const Drawing = sketches[project.sketch];
            return (
              <li key={project.name}>
                <div className="data">
                  <Project project={project} />
                </div>
                {Drawing && <Drawing />}
              </li>
            );
          })}
        </ul>
        <Link href="/projects" className={`data ${styles.more}`}>
          All projects →
        </Link>
      </section>
    </>
  );
}

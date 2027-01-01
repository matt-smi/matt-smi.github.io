import Link from "next/link";
import WrongTurn from "@/components/sketches/WrongTurn";
import styles from "@/app/ui/not-found.module.css";

export default function NotFound() {
  return (
    <section className={styles.lost}>
      <WrongTurn />
      <h1>It looks like you've made a wrong turn</h1>
      <Link href="/">Take me home</Link>
    </section>
  );
}

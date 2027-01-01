import { loadMetadata } from "@/lib/blog";
import Link from "next/link";
import styles from "@/app/ui/blog.module.css";

export default async function Blog() {
  const posts = await loadMetadata();
  return (
    <>
      <section>
        <h1>Blog</h1>
        <div className="data">
          <ul className={styles["blog-entries"]}>
            {posts.map((post, idx) => (
              <li key={`blog-${idx}`} style={{ marginTop: "0.5rem" }}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  <div style={{ paddingLeft: "1rem", whiteSpace: "nowrap" }}>
                    <em>{post.date.replace(/\d\d(\d\d)$/, "$1")}</em>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

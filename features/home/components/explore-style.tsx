import { styleService } from "@/services/editorial/style-service";
import { StyleStory } from "./style-story";
import "./explore-style.css";

export function ExploreStyle() {
  return (
    <section
      id="explora-tu-estilo"
      className="explore-style"
      aria-labelledby="explore-style-title"
    >
      <div className="style-introduction">
        <h2 id="explore-style-title">Explora tu estilo</h2>
        <p>
          No hay una sola forma de ser tú.
          <br />
          Tampoco de caminar.
        </p>
      </div>
      <div className="style-stories">
        {styleService.getStories().map((story) => (
          <StyleStory key={story.slug} story={story} />
        ))}
      </div>
      <p className="style-closing">Diferentes pasos. La misma esencia.</p>
    </section>
  );
}

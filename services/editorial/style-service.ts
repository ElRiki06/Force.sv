import { categories } from "@/data/categories";
import { styleStories } from "@/data/style-stories";
import type { StyleStory } from "@/types/style-story";

interface StyleService {
  getStories(): readonly StyleStory[];
}

// Local editorial adapter. Category names and destinations share the source
// already used by the global navigation and statically generated routes.
export const styleService: StyleService = {
  getStories: () =>
    categories.map(({ slug, name }) => ({
      ...styleStories[slug],
      slug,
      name,
      href: `/catalogo/${slug}`,
    })),
};

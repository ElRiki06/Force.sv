import { HomeHero } from "@/features/home/components/home-hero";
import { NextSteps } from "@/features/home/components/next-steps";
import { ExploreStyle } from "@/features/home/components/explore-style";
import { FavoritesSection } from "@/features/home/components/favorites-section";

export default function Home() {
  return (
    <main id="contenido">
      <HomeHero />
      <ExploreStyle />
      <FavoritesSection />
      <NextSteps />
    </main>
  );
}

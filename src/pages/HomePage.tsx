import { useAuthStore } from "../authstore";
import HomeDisplayGamesList from "../components/HomeDisplayGamesList";
import HomeGamesCarousel from "../components/HomeGamesCarousel";
import HomeRecommendationsSection from "../components/HomeRecommendationsSection";
import SectionErrorBoundary from "../components/SectionErrorBoundary";
import useFavorites from "../hooks/useFavorites";

const OWNER_EMAIL = "yzhou677@gmail.com";

const HomePage = () => {
  const user = useAuthStore((s) => s.user);
  const {
    data: favorites = [],
    isLoading: favLoading,
    error: favError,
  } = useFavorites();

  const canUseRecommendations =
    !!user && user.email === OWNER_EMAIL && !favLoading && !favError;

  const favoriteKey = [...favorites]
    .map((game) => game.id)
    .sort((a, b) => a - b)
    .join(",");

  return (
    <>
      <SectionErrorBoundary>
        <HomeGamesCarousel />
      </SectionErrorBoundary>
      {canUseRecommendations && favorites.length > 0 && (
        <SectionErrorBoundary>
          <HomeRecommendationsSection
            key={favoriteKey}
            favorites={favorites}
          />
        </SectionErrorBoundary>
      )}
      <SectionErrorBoundary>
        <HomeDisplayGamesList displayMode="releasedThisMonth" />
      </SectionErrorBoundary>
      <SectionErrorBoundary>
        <HomeDisplayGamesList displayMode="allTimeTop100" />
      </SectionErrorBoundary>
    </>
  );
};

export default HomePage;

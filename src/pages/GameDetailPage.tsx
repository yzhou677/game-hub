import {
  Box,
  Button,
  GridItem,
  Heading,
  HStack,
  SimpleGrid,
  Spinner,
} from "@chakra-ui/react";
import { Link as RouterLink, useParams } from "react-router-dom";
import ExpandableText from "../components/ExpandableText";
import FavoriteButton from "../components/FavoriteButton";
import GameAttributes from "../components/GameAttributes";
import GameSwiperGallery from "../components/GameSwiperGallery";
import RedditPosts from "../components/RedditPosts";
import SectionError from "../components/SectionError";
import SectionErrorBoundary from "../components/SectionErrorBoundary";
import SimilarGames from "../components/SimilarGames";
import { sectionCopy } from "../constants/sectionCopy";
import useGame from "../hooks/useGame";
import { isNotFoundError } from "../utils/isNotFoundError";

const GameDetailPage = () => {
  const { slug } = useParams();
  const { data: game, isLoading, error, refetch } = useGame(slug!);

  if (isLoading) return <Spinner role="status" aria-label="Loading" />;

  if (error && !isNotFoundError(error)) {
    return (
      <SectionError
        message={sectionCopy.couldntLoadGame}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  if (!game) {
    return (
      <Box py={16} textAlign="center" data-testid="game-not-found">
        <Heading size="lg">{sectionCopy.gameNotFound}</Heading>
        <Button as={RouterLink} to="/" mt={6} variant="outline">
          {sectionCopy.backHome}
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Box
        bgImage={`url(${game.background_image})`}
        position="fixed"
        inset={0}
        bgSize="cover"
        bgPosition="top"
        bgRepeat="no-repeat"
        backgroundAttachment="fixed"
        filter="brightness(0.5)"
        minH="100vh"
        zIndex={-2}
      />
      <Box
        position="fixed"
        inset={0}
        bgGradient="linear(to-b, rgba(0,0,0,0.7), rgba(0,0,0,1))"
        zIndex={-1}
        pointerEvents="none"
      />
      <Box maxW="container.xl" py={6} zIndex={0}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={8} alignItems="start">
          <GridItem>
            <HStack justify="space-between" align="center" mb={4}>
              <Heading size="xl">{game.name}</Heading>
              <FavoriteButton game={game} size="md" />
            </HStack>
            <Box
              rounded="2xl"
              overflow="hidden"
              borderWidth="1px solid"
              shadow="xl"
            >
              <SectionErrorBoundary message={sectionCopy.mediaUnavailable}>
                <GameSwiperGallery gameId={game.id} />
              </SectionErrorBoundary>
            </Box>
            <Box mt={5}>
              <ExpandableText>{game.description_raw}</ExpandableText>
            </Box>
          </GridItem>

          <GridItem display="block">
            <Box>
              <GameAttributes game={game} />
            </Box>
          </GridItem>
        </SimpleGrid>
        <Box mt={12}>
          <SimilarGames game={game} />
        </Box>
        <Box mt={12}>
          <RedditPosts id={game.id} />
        </Box>
      </Box>
    </>
  );
};

export default GameDetailPage;

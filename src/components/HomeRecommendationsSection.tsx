import { Box, Button, Flex, Heading, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import {
  FALLBACK_DELAY_MS,
  sectionCopy,
} from "../constants/sectionCopy";
import Game from "../entities/Game";
import useFallbackRecommendations from "../hooks/useFallbackRecommendations";
import useRecommendations from "../hooks/useRecommendations";
import useSectionSeen from "../hooks/useSectionSeen";
import {
  DAILY_LIMIT_CODES,
  HIDDEN_RECOMMEND_CODES,
  resolveRecommendationMode,
  shouldEnableFallback,
  SIGN_IN_RECOMMEND_CODE,
} from "../utils/recommendationView";
import ExpandableText from "./ExpandableText";
import GameCardsLayout from "./GameCardsLayout";
import SectionError from "./SectionError";

interface Props {
  favorites: Game[];
}

const SKELETONS = [1, 2, 3, 4, 5, 6, 7, 8];

const HomeRecommendationsSection = ({ favorites }: Props) => {
  const {
    data,
    error,
    isError,
    isFetching: aiFetching,
    refetch,
  } = useRecommendations(favorites.map((game) => game.name));

  const [delayElapsed, setDelayElapsed] = useState(false);
  const [fallbackOn, setFallbackOn] = useState(false);
  const [forceAi, setForceAi] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const lockedAiRef = useRef(false);

  const aiReady = (data?.recommendations.length ?? 0) > 0;
  const aiSettledEmpty = !!data && !aiReady;
  const aiPending = !data && !isError;
  const errorCode = error?.code;
  const hideSection = HIDDEN_RECOMMEND_CODES.has(errorCode ?? "");
  const needsSignIn = errorCode === SIGN_IN_RECOMMEND_CODE;
  const sectionActive = favorites.length > 0 && !hideSection;
  const { seen, markSeen } = useSectionSeen(sectionRef, sectionActive);

  useEffect(() => {
    if (data || isError || delayElapsed) return;
    const id = window.setTimeout(() => setDelayElapsed(true), FALLBACK_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [data, isError, delayElapsed]);

  const enableFallback = shouldEnableFallback({
    aiReady,
    delayElapsed,
    errorCode,
    aiSettledEmpty,
  });
  const committedFallback = fallbackOn || enableFallback;

  useEffect(() => {
    if (enableFallback) setFallbackOn(true);
  }, [enableFallback]);

  const fallback = useFallbackRecommendations(
    favorites,
    !needsSignIn && !hideSection && committedFallback
  );
  const fallbackHasGames = (fallback.data?.games.length ?? 0) > 0;

  const view = resolveRecommendationMode({
    hasFavorites: favorites.length > 0,
    hideSection,
    needsSignIn,
    aiReady,
    aiPending,
    aiFetching,
    fallbackOn: committedFallback,
    fallbackHasGames,
    fallbackFetching: fallback.isFetching,
    fallbackSettled: fallback.isError || fallback.isSuccess,
    seen,
    forceAi,
    lockedAi: lockedAiRef.current,
  });

  if (view.lockAi) lockedAiRef.current = true;

  if (view.mode === "hidden") return null;

  const showQuickPicks =
    committedFallback &&
    (view.mode === "fallback" || view.mode === "skeletons");

  const dailyLimitReached = DAILY_LIMIT_CODES.has(errorCode ?? "");

  const retryBoth = () => {
    if (!dailyLimitReached) void refetch();
    void fallback.refetch();
  };

  const games =
    view.mode === "ai"
      ? data?.recommendations ?? []
      : view.mode === "fallback"
        ? fallback.data?.games ?? []
        : [];

  return (
    <Box
      ref={sectionRef}
      mt={10}
      onClickCapture={markSeen}
      data-testid="recommendations-section"
    >
      <Heading size="lg" mb={4} color="white" textAlign="center">
        {sectionCopy.recommendedForYou}
      </Heading>

      {view.mode === "fallback" && dailyLimitReached && (
        <Text fontSize="sm" color="gray.500" textAlign="center" mb={4}>
          {sectionCopy.aiLimitReached}
        </Text>
      )}

      {view.showBanner && (
        <Flex
          align="center"
          justify="center"
          gap={2}
          mb={4}
          px={3}
          py={2}
          bg="gray.800"
          borderRadius="md"
          borderWidth="1px"
          borderColor="whiteAlpha.300"
          data-testid="ai-ready-banner"
        >
          <Text fontSize="sm" color="whiteAlpha.900">
            {sectionCopy.aiReady} ·
          </Text>
          <Button
            size="xs"
            variant="link"
            colorScheme="blue"
            onClick={() => setForceAi(true)}
          >
            {sectionCopy.showAi}
          </Button>
        </Flex>
      )}

      {view.mode === "signin" && (
        <Text textAlign="center" color="whiteAlpha.900" data-testid="recommend-signin">
          {sectionCopy.signInAgain}
        </Text>
      )}

      {showQuickPicks && (
        <Text
          fontSize="xs"
          textTransform="uppercase"
          letterSpacing="0.12em"
          color="whiteAlpha.700"
          textAlign="center"
          mb={2}
          data-testid="quick-picks"
        >
          {sectionCopy.quickPicks}
        </Text>
      )}

      {view.mode === "fallback" && fallback.data?.summary && (
        <Text textAlign="center" color="whiteAlpha.800" mb={4} px={4}>
          {fallback.data.summary}
        </Text>
      )}

      {view.mode === "ai" && data?.summary && (
        <Box
          maxW="5xl"
          mx="auto"
          mb={6}
          px={{ base: 4, md: 6 }}
          py={{ base: 3, md: 4 }}
          bg="gray.800"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="whiteAlpha.200"
        >
          <Text
            fontSize="xs"
            textTransform="uppercase"
            letterSpacing="0.12em"
            color="whiteAlpha.700"
            mb={1}
          >
            {sectionCopy.whyTheseGames}
          </Text>
          <ExpandableText>{data.summary}</ExpandableText>
        </Box>
      )}

      {(view.mode === "ai" ||
        view.mode === "fallback" ||
        view.mode === "skeletons") && (
        <GameCardsLayout
          games={games}
          isLoading={view.mode === "skeletons"}
          skeletons={SKELETONS}
        />
      )}

      {view.mode === "unavailable" && (
        <SectionError
          message={sectionCopy.recommendationsUnavailable}
          onRetry={retryBoth}
        />
      )}
    </Box>
  );
};

export default HomeRecommendationsSection;

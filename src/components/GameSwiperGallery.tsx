import ImageGallery from "react-image-gallery";
import Screenshot from "../entities/Screenshot";
import Trailer from "../entities/Trailer";
import useScreenshots from "../hooks/useScreenshots";
import useTrailers from "../hooks/useTrailers";
import { GalleryItem } from "../types/galleryItem";
import { MediaUnavailableNote } from "./SectionError";

interface Props {
  gameId: number;
}

function VideoSlide({ item }: { item: Trailer }) {
  return (
    <div
      className="w-full h-full bg-black grid place-items-center"
      style={{ aspectRatio: "16/9" }}
    >
      <video
        className="w-full h-full object-contain"
        src={item.data[480]}
        poster={item.preview}
        controls
        playsInline
        muted
        autoPlay={true}
        loop={false}
      />
    </div>
  );
}

function ImageSlide({ item }: { item: Screenshot }) {
  return (
    <div className="w-full h-full bg-black" style={{ aspectRatio: "16/9" }}>
      <img
        src={item.image}
        alt="game media"
        className="w-full h-full object-cover select-none"
        draggable={false}
      />
    </div>
  );
}

const GameSwiperGallery = ({ gameId }: Props) => {
  const {
    data: trailers,
    error: trailersError,
    isLoading: trailersLoading,
  } = useTrailers(gameId);
  const {
    data: screenshots,
    error: screenshotsError,
    isLoading: screenshotsLoading,
  } = useScreenshots(gameId);

  const isLoading = trailersLoading || screenshotsLoading;

  if (isLoading) return null;

  const screenshotResults = screenshotsError ? [] : screenshots?.results ?? [];
  const trailerResults = trailersError ? [] : trailers?.results ?? [];

  const screenshotsItems: GalleryItem[] = screenshotResults.map(
    (s) => ({
      original: s.image,
      thumbnail: s.image,
      description: "game screenshots",
      originalClass: "bg-black",
      renderItem: () => <ImageSlide item={s} />,
    })
  );

  const trailerItems = trailerResults;
  let items: GalleryItem[] = screenshotsItems;

  if (items.length === 0 && !trailerItems.length) {
    if (trailersError || screenshotsError) return <MediaUnavailableNote />;
    return null;
  }

  if (trailerItems.length) {
    const trailerGalleryItems: GalleryItem[] = trailerItems.map((trailer) => {
      const trailerSrc = trailer.data[480];

      return {
        original: trailer.preview || trailerSrc,
        thumbnail: trailer.preview || trailerSrc,
        description: "game screenshots",
        originalClass: "bg-black",
        renderItem: () => <VideoSlide item={trailer} />,
      };
    });
    items = [...trailerGalleryItems, ...screenshotsItems];
  }

  return (
    <div className="rounded-2xl overflow-hidden">
      <ImageGallery
        items={items}
        showIndex
        showPlayButton={false}
        showFullscreenButton
        showThumbnails
        slideDuration={350}
        additionalClass="gh-media-gallery"
      />
    </div>
  );
};

export default GameSwiperGallery;

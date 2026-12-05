import { Box, Button, Text } from "@chakra-ui/react";
import { sectionCopy } from "../constants/sectionCopy";

interface Props {
  message: string;
  onRetry?: () => void;
}

const SectionError = ({ message, onRetry }: Props) => {
  return (
    <Box py={6} textAlign="center" data-testid="section-error">
      <Text color="whiteAlpha.900">{message}</Text>
      {onRetry && (
        <Button mt={3} size="sm" variant="outline" onClick={onRetry}>
          {sectionCopy.tryAgain}
        </Button>
      )}
    </Box>
  );
};

export const MediaUnavailableNote = () => {
  return (
    <Text fontSize="sm" color="whiteAlpha.700" py={2}>
      {sectionCopy.mediaUnavailable}
    </Text>
  );
};

export default SectionError;

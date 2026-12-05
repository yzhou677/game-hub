import axios from "axios";

export interface RecommendError {
  code: string;
  status: number;
  reason?: string;
  message: string;
}

interface BackendErrorBody {
  error?: {
    code?: string;
    message?: string;
    reason?: string;
  };
}

const CODE_BY_STATUS: Record<number, string> = {
  400: "INVALID_INPUT",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  500: "INTERNAL",
  503: "AI_UNAVAILABLE",
};

export function isRecommendError(error: unknown): error is RecommendError {
  if (!error || typeof error !== "object") return false;
  if (axios.isAxiosError(error)) return false;

  const maybe = error as Partial<RecommendError>;
  return (
    typeof maybe.code === "string" &&
    typeof maybe.status === "number" &&
    typeof maybe.message === "string"
  );
}

export function parseRecommendError(error: unknown): RecommendError {
  if (axios.isAxiosError<BackendErrorBody>(error)) {
    if (!error.response) {
      return {
        code: "NETWORK",
        status: 0,
        message: error.message || "Network error",
      };
    }

    const body = error.response.data?.error;
    const status = error.response.status;
    const parsed: RecommendError = {
      code: body?.code || CODE_BY_STATUS[status] || "INTERNAL",
      status,
      message: body?.message || error.message || "Request failed",
    };

    if (body?.reason) parsed.reason = body.reason;
    return parsed;
  }

  if (isRecommendError(error)) return error;

  if (error instanceof Error) {
    return { code: "INTERNAL", status: 0, message: error.message };
  }

  return { code: "INTERNAL", status: 0, message: "Request failed" };
}

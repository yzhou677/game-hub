import { AxiosError, AxiosHeaders } from "axios";
import { parseRecommendError } from "../../src/services/recommend-error";

const headers = new AxiosHeaders();

const axiosWithResponse = (status: number, data: unknown, message = "Request failed") =>
  new AxiosError(message, String(status), { headers }, undefined, {
    status,
    data,
    statusText: "Error",
    headers: {},
    config: { headers },
  });

describe("parseRecommendError", () => {
  it("maps a backend error body onto RecommendError", () => {
    const error = axiosWithResponse(503, {
      error: {
        code: "AI_UNAVAILABLE",
        message: "Model quota exceeded",
        reason: "quota",
      },
    });

    expect(parseRecommendError(error)).toEqual({
      code: "AI_UNAVAILABLE",
      status: 503,
      reason: "quota",
      message: "Model quota exceeded",
    });
  });

  it("keeps a 429 daily limit code from the backend body", () => {
    const error = axiosWithResponse(429, {
      error: {
        code: "DAILY_LIMIT_USER",
        message: "Daily limit reached",
        resetAt: "2026-12-07T06:00:00Z",
      },
    });

    expect(parseRecommendError(error)).toEqual({
      code: "DAILY_LIMIT_USER",
      status: 429,
      message: "Daily limit reached",
    });
  });

  it("uses the HTTP status when the body has no code", () => {
    const error = axiosWithResponse(401, {});

    expect(parseRecommendError(error)).toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
  });

  it("treats a missing response as NETWORK", () => {
    const error = new AxiosError("Network Error", "ERR_NETWORK");

    expect(parseRecommendError(error)).toEqual({
      code: "NETWORK",
      status: 0,
      message: "Network Error",
    });
  });

  it("returns an already parsed error unchanged", () => {
    const parsed = {
      code: "CANDIDATES_UNAVAILABLE",
      status: 503,
      message: "No candidates",
    };

    expect(parseRecommendError(parsed)).toBe(parsed);
  });

  it("wraps a non-axios Error as INTERNAL", () => {
    expect(parseRecommendError(new Error("boom"))).toEqual({
      code: "INTERNAL",
      status: 0,
      message: "boom",
    });
  });
});

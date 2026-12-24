import {
  API_ROUTES,
  type PublicCreatorListData,
} from "@pixelmart/shared";

export class CreatorsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CreatorsApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

async function publicRequest<TData>(apiBaseUrl: string, path: string): Promise<TData> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new CreatorsApiError(
      0,
      "API_UNREACHABLE",
      "The creators API could not be reached. Check your connection and try again.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<TData>
    | ApiFailure
    | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new CreatorsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export function listFeaturedCreators(
  apiBaseUrl: string,
  limit: number = 6,
): Promise<PublicCreatorListData> {
  const query = new URLSearchParams({ limit: String(limit) });
  return publicRequest<PublicCreatorListData>(
    apiBaseUrl,
    `${API_ROUTES.CREATORS.LIST}?${query.toString()}`,
  );
}

export function friendlyCreatorsError(error: unknown): string {
  if (error instanceof CreatorsApiError) {
    const messages: Record<string, string> = {
      VALIDATION_ERROR: "Please check your request and try again.",
      API_UNREACHABLE:
        "The creators API could not be reached. Check your connection and try again.",
      REQUEST_FAILED: "We couldn't load creators. Please try again.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't load creators. Please try again.";
}
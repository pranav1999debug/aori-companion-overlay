// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface GetMeOutput {
  email: string;
  name: string;
  characterName: string;
  affectionLevel: number;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface ListMemoriesInput {
  before?: string;
}
export interface ListMemoriesOutput {
  memories: {
    id: string;
    imageUrl: string;
    description: string;
    place: string | null;
    capturedAt: string;
  }[];
  nextBefore: string | null;
}
export function listMemories(input: ListMemoriesInput = {}): Promise<ListMemoriesOutput> {
  return api.get<ListMemoriesOutput>(`/api/public/memories` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SendMessageInput {
  message: string;
  /**
   * @maxItems 12
   */
  history?: {
    role: "user" | "assistant";
    content: string;
  }[];
  localTime?: string;
  timezone?: string;
}
export interface SendMessageOutput {
  text: string;
  emotion: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  return api.post<SendMessageOutput>(`/api/public/chat`, input);
}

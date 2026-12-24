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

export interface GetCharacterOutput {
  name: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  gender: string;
  pictures: {
    emotion: string;
    url: string;
  }[];
}
export function getCharacter(): Promise<GetCharacterOutput> {
  return api.get<GetCharacterOutput>(`/api/public/character`);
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

export interface GetSettingsOutput {
  name: string;
  personality: string;
  boldness: string;
  language: string;
}
export function getSettings(): Promise<GetSettingsOutput> {
  return api.get<GetSettingsOutput>(`/api/public/settings`);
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

export interface LookupCharacterInput {
  query: string;
}
export interface LookupCharacterOutput {
  name: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  gender: string;
  series: string;
}
export function lookupCharacter(input: LookupCharacterInput): Promise<LookupCharacterOutput> {
  return api.post<LookupCharacterOutput>(`/api/public/character/lookup`, input);
}

export interface ResetCharacterOutput {
  name: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  gender: string;
  pictures: {
    emotion: string;
    url: string;
  }[];
}
export function resetCharacter(): Promise<ResetCharacterOutput> {
  return api.delete<ResetCharacterOutput>(`/api/public/character`);
}

export interface SaveCharacterInput {
  name: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  gender: "female" | "male";
}
export interface SaveCharacterOutput {
  name: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  gender: string;
  pictures: {
    emotion: string;
    url: string;
  }[];
}
export function saveCharacter(input: SaveCharacterInput): Promise<SaveCharacterOutput> {
  return api.put<SaveCharacterOutput>(`/api/public/character`, input);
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
  latitude?: number;
  longitude?: number;
}
export interface SendMessageOutput {
  text: string;
  emotion: string;
  youtube?: {
    query: string;
    searchUrl: string;
    videos: {
      videoId: string;
      title: string;
      channel: string;
      thumbnail: string;
    }[];
  } | null;
  source?: {
    title: string;
    url: string;
  } | null;
  weather?: string | null;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  return api.post<SendMessageOutput>(`/api/public/chat`, input);
}

export interface SetCharacterPictureInput {
  imageBase64: string;
}
export interface SetCharacterPictureOutput {
  pictures: {
    emotion: string;
    url: string;
  }[];
}
export function setCharacterPicture(input: SetCharacterPictureInput): Promise<SetCharacterPictureOutput> {
  return api.put<SetCharacterPictureOutput>(`/api/public/character/picture`, input);
}

export interface SolveQuestionInput {
  imageBase64: string;
  mimeType?: string;
  note?: string;
}
export interface SolveQuestionOutput {
  text: string;
  emotion: string;
  solution: string | null;
}
export function solveQuestion(input: SolveQuestionInput): Promise<SolveQuestionOutput> {
  return api.post<SolveQuestionOutput>(`/api/public/solve`, input);
}

export interface SpeakInput {
  text: string;
}
export interface SpeakOutput {
  audioBase64: string;
  mimeType: string;
}
export function speak(input: SpeakInput): Promise<SpeakOutput> {
  return api.post<SpeakOutput>(`/api/public/speak`, input);
}

export interface UpdateSettingsInput {
  name?: string;
  personality?: "tsundere" | "yandere" | "deredere" | "kuudere" | "sadodere" | "flirty";
  boldness?: "mild" | "spicy" | "hot" | "unhinged";
  language?: "english" | "multilingual" | "hindi" | "nepali" | "japanese";
}
export interface UpdateSettingsOutput {
  name: string;
  personality: string;
  boldness: string;
  language: string;
}
export function updateSettings(input: UpdateSettingsInput = {}): Promise<UpdateSettingsOutput> {
  return api.patch<UpdateSettingsOutput>(`/api/public/settings`, input);
}

// YouTube subscriptions + liked videos for the signed-in Google account.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  accessToken: z.string().nullish(),
  maxResults: z.number().int().min(1).max(50).optional(),
});

type Subscription = { channelId?: string; title?: string; description?: string };
type LikedVideo = { videoId?: string; title?: string; channelTitle?: string };

export const aoriYoutube = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(
    async ({ data }): Promise<{ error?: string; subscriptions: Subscription[]; likedVideos: LikedVideo[] }> => {
      const { accessToken, maxResults = 10 } = data;
      if (!accessToken) return { error: "No access token", subscriptions: [], likedVideos: [] };

      const [subsRes, likedRes] = await Promise.all([
        fetch(
          `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=${maxResults}&order=relevance`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        ),
        fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet&myRating=like&maxResults=${maxResults}`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        ),
      ]);

      let subscriptions: Subscription[] = [];
      let likedVideos: LikedVideo[] = [];

      if (subsRes.ok) {
        const subsData: any = await subsRes.json();
        subscriptions = (subsData.items || []).map((s: any) => ({
          channelId: s.snippet?.resourceId?.channelId,
          title: s.snippet?.title,
          description: s.snippet?.description?.substring(0, 100),
        }));
      }
      if (likedRes.ok) {
        const likedData: any = await likedRes.json();
        likedVideos = (likedData.items || []).map((v: any) => ({
          videoId: v.id,
          title: v.snippet?.title,
          channelTitle: v.snippet?.channelTitle,
        }));
      }
      return { subscriptions, likedVideos };
    },
  );

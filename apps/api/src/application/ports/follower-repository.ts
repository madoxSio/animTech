export interface FollowerRepository {
  follow(activityId: string, userId: string): Promise<void>;
  unfollow(activityId: string, userId: string): Promise<void>;
  followers(activityId: string): Promise<string[]>;
}

export interface PresenceStore {
    join(roomId: string, userId: string): Promise<void>;
    leave(roomId: string, userId: string): Promise<void>;
    members(roomId: string): Promise<string[]>;
}
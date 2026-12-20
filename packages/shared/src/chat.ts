export interface ChatMessage {
    id: string;
    roomId: string;
    author: { id: string; displayName: string};
    content: string;
    sentAt: string;
}

export interface RoomMember {
    id: string;
    displayName: string;
}

export interface RoomSnapchot{
    roomId: string;
    history: ChatMessage[];
    members: RoomMember[];
}

export type Ack<T> = { ok: true; data: T} |  {ok: false; error: string};

export interface ClientToServerEvents {
    'room:join': (payload: {roomId: string}, ack: (res: Ack<RoomSnapchot> ) => void) => void;
    'room:leave': {payload: {roomId: string}};
    'room:message': (
        payload: {roomId: string; content: string},
        ack: ( res: Ack<ChatMessage>) => void,
    ) => void;
}

export interface ServerToClientEvents {
    'room:message': (message: ChatMessage) => void;
    'room:presence': (payload: {roomId: string ; members: RoomMember[]}) => void;
}
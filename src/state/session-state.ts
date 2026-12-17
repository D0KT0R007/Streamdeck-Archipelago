export type SessionType = {
    "host": string
    "port": number | null
    "roomURL"?: string | null
};

type SessionListener = (session: SessionType) => void;

const activeSession: SessionType = {
    "host": "",
    "port": null,
    "roomURL": null
};

const listeners = new Set<SessionListener>();



export function setActiveSession(host: string, port: number | null = null, roomUrl: string | null = null): void {
    activeSession.host = host;
    activeSession.port = port;
    activeSession.roomURL = roomUrl;

    for (const listener of listeners) {
        listener(getActiveSession());
    }
}

export function getActiveSession(): SessionType {
    return { ...activeSession };
}

export function subscribeToSession(listener: SessionListener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
}


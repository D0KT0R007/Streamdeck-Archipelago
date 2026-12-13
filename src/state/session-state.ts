export type SessionType = {
    "host": string
    "port": number
}

type SessionListener = (session: SessionType) => void;

const activeSession: SessionType = {
    "host": "",
    "port": 0
}

const listeners = new Set<SessionListener>();



export function setActiveSession(host: string, port: number): void {
    activeSession.host = host
    activeSession.port = port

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


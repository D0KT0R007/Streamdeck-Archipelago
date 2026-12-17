import streamDeck, { action, KeyDownEvent, DidReceiveSettingsEvent, SingletonAction, WillAppearEvent, KeyAction, WillDisappearEvent, DidReceiveResourcesEvent } from "@elgato/streamdeck";
import { getActiveSession, setActiveSession, SessionType, subscribeToSession } from "../state/session-state";

type PortExtractorSettings = {
    mode?: "room" | "link" | "port";
    target?: string;
};

type ParsedHostPort = {
    host: string;
    port: number;
}


/*
---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
MAIN ACTION
*/




@action({ UUID: "com.d0kt0r007.archipelago-integration.port-extractor" })
export class PortExtractorAction extends SingletonAction<PortExtractorSettings> {

    private unsubscribeSession?: () => void;
    private readonly knownEndpoints = new Map<string, string>();
    private readonly knownRooms = new Map<string, string>();
    private readonly visibleKeys = new Map<string, KeyAction<PortExtractorSettings>>();


    override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<PortExtractorSettings>): Promise<void> {
        if (!ev.action.isKey()) {
            return;
        }

        this.syncButtonLookup(ev.action.id, ev.payload.settings);

        await this.updateButtonState(ev.action, getActiveSession());
    }

    override onWillAppear(ev: WillAppearEvent<PortExtractorSettings>): void {
        if (ev.action.isKey()) {
            this.visibleKeys.set(ev.action.id, ev.action);
            this.syncButtonLookup(ev.action.id, ev.payload.settings);
        }

        if (!this.unsubscribeSession) {
            this.unsubscribeSession = subscribeToSession((session) => {
                for (const keyAction of this.visibleKeys.values()) {
                    void this.updateButtonState(keyAction, session);
                }
            });
        }

        const currentSession = getActiveSession();
        for (const keyAction of this.visibleKeys.values()) {
            void this.updateButtonState(keyAction, currentSession);
        }

    }

    override async onKeyDown(ev: KeyDownEvent<PortExtractorSettings>): Promise<void> {
        const { mode, target } = ev.payload.settings;

        if (!mode || !target) {
            await ev.action.showAlert();
            streamDeck.logger.warn("No Mode or Link found")
            return;
        }

        switch (mode) {
            case "room": {
                const res = await fetch(target.trim());
                const html = await res.text();
                const match = html.match(/running on ([^\s"<>]+) with port (\d{1,5})/i);

                const host = match?.[1]?.trim() ?? "";
                const port = Number(match?.[2]);

                if (!host || !this.checkPort(port)) {
                    await ev.action.showAlert();
                    streamDeck.logger.warn("Could not parse host/port from room HTML", { host, port });
                    break;
                }

                streamDeck.logger.debug("HTTP Status:", res.status);

                const normalizedRoom = this.normalizeRoomUrl("room", target) ?? null;
                this.knownEndpoints.set(ev.action.id, `${host}:${port}`);
                if (normalizedRoom) {
                    this.knownRooms.set(ev.action.id, normalizedRoom);
                }
                setActiveSession(host, port, normalizedRoom);


                await ev.action.showOk();
                streamDeck.logger.info("Active Session set to host: ", host, " and port: ", port);
                break;
            }
            case "link": {
                const { host, port } = this.linkCleaner(target);
                if (this.checkPort(port) && Boolean(host)) {
                    this.knownEndpoints.set(ev.action.id, `${host}:${port}`);
                    setActiveSession(host, port)
                    await ev.action.showOk();
                    streamDeck.logger.info("Active Session set to host: ", host, " and port: ", port);
                }
                else {
                    await ev.action.showAlert();
                    streamDeck.logger.warn("Port out of Range or Host empty")
                }


                break;
            }
            case "port": {
                const port = Number(target);
                if (this.checkPort(port)) {
                    const host = "archipelago.gg";
                    this.knownEndpoints.set(ev.action.id, `${host}:${port}`);
                    setActiveSession(host, port);
                    await ev.action.showOk();
                    streamDeck.logger.info("Active Session set to host: ", host, " and port: ", port);
                } else {
                    await ev.action.showAlert();
                    streamDeck.logger.warn("Port out of Range");
                }
                break;
            }
            default: {
                await ev.action.showAlert();
                streamDeck.logger.warn("Unknown Mode");
                break;
            }
        }

    }


    /* 
    ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
    Helper Functions
    
    */



    private normalizeRoomUrl(mode: PortExtractorSettings["mode"], target: string | undefined): string | undefined {
        if (mode !== "room" || !target) {
            return undefined;
        }
        const cleaned = target.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
        return cleaned || undefined;
    }


    private linkCleaner(target: string): ParsedHostPort {
        const cleaned = target.trim().replace(/^https?:\/\//i, "").split("/")[0];
        const [hostPart, portPart] = cleaned.split(":");
        const host = hostPart?.trim() ?? "";
        const port = Number(portPart);
        return { host, port };
    }

    override onWillDisappear(ev: WillDisappearEvent<PortExtractorSettings>): Promise<void> | void {
        this.visibleKeys.delete(ev.action.id);
        this.knownEndpoints.delete(ev.action.id);
        this.knownRooms.delete(ev.action.id);
    }

    private async updateButtonState(
        targetAction: WillAppearEvent<PortExtractorSettings>["action"],
        session: SessionType
    ): Promise<void> {
        if (!targetAction.isKey()) {
            return;
        }

        const hasSession = Boolean(session.host && session.port !== null && session.port > 0);
        const activeEndpoint = hasSession ? `${session.host}:${session.port}` : "";
        const expected = this.knownEndpoints.get(targetAction.id);

        const isDirectMatch = Boolean(hasSession && expected && activeEndpoint === expected);

        let isPortOneWayMatch = false;
        if (!isDirectMatch && hasSession && session.host === "archipelago.gg") {
            const settings = await targetAction.getSettings();
            const buttonPort = Number(settings.target?.trim());
            isPortOneWayMatch = settings.mode === "port" && buttonPort === session.port;
        }

        const expectedRoom = this.knownRooms.get(targetAction.id);
        const isRoomMatch = Boolean(hasSession && session.roomURL && expectedRoom && session.roomURL === expectedRoom);

        await targetAction.setState(isRoomMatch || isDirectMatch || isPortOneWayMatch ? 1 : 0);
    }




    private checkPort(port: number): boolean {
        return Number.isInteger(port) && 1 <= port && port <= 65535;
    }


    private syncButtonLookup(actionId: string, settings: PortExtractorSettings): void {
        const endpoint = this.extractHostPort(settings.mode, settings.target);
        if (endpoint) {
            this.knownEndpoints.set(actionId, endpoint);
        } else {
            this.knownEndpoints.delete(actionId);
        }

        const roomUrl = this.normalizeRoomUrl(settings.mode, settings.target);
        if (roomUrl) {
            this.knownRooms.set(actionId, roomUrl);
        } else {
            this.knownRooms.delete(actionId);
        }
    }


    private extractHostPort(mode: string | undefined, target: string | undefined): string | undefined {
        if (mode === "port" && target) {
            let port = Number(target.trim())
            if (this.checkPort(port)) {
                return "archipelago.gg:" + port;
            }
            else return undefined;
        }
        else if (mode === "link" && target) {
            let cleanLink = this.linkCleaner(target)
            if (this.checkPort(cleanLink.port) && Boolean(cleanLink.host)) {
                return cleanLink.host + ":" + cleanLink.port;
            }
            else return undefined;
        }
        else {
            return undefined;
        }
    }

}


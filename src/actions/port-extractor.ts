import streamDeck, { action, KeyDownEvent, SingletonAction, WillAppearEvent, KeyAction, WillDisappearEvent } from "@elgato/streamdeck";
import { getActiveSession, setActiveSession, subscribeToSession } from "../state/session-state";

type PortExtractorSettings = {
    mode?: "room" | "link" | "port";
    target?: string;
};

@action({ UUID: "com.d0kt0r007.archipelago-integration.port-extractor" })
export class PortExtractorAction extends SingletonAction<PortExtractorSettings> {

    private unsubscribeSession?: () => void;
    private readonly knownEndpoints = new Map<string, string>();
    private readonly visibleKeys = new Map<string, KeyAction<PortExtractorSettings>>();


    override onWillAppear(ev: WillAppearEvent<PortExtractorSettings>): void {
        if (ev.action.isKey()) {
            this.visibleKeys.set(ev.action.id, ev.action)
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

        // Hier kommt gleich die Logik je nach mode ("room", "link", "port")

        switch (mode) {
            case "room": {
                const res = await fetch(target.trim());
                streamDeck.logger.debug("HTTP Status:", res.status);
                const html = await res.text();
                const match = html.match(/running on ([^\s"<>]+) with port (\d{1,5})/i);

                const host = match?.[1]?.trim() ?? "";
                const port = Number(match?.[2]);

                if (!host || !this.checkPort(port)) {
                    await ev.action.showAlert();
                    streamDeck.logger.warn("Could not parse host/port from room HTML", { host, port });
                    break;
                }

                this.knownEndpoints.set(ev.action.id, `${host}:${port}`);
                setActiveSession(host, port);
                await ev.action.showOk();
                streamDeck.logger.info("Active Session set to host: ", host, " and port: ", port);
                break;
            }
            case "link": {
                const cleaned = target.trim().replace(/^https?:\/\//i, "").split("/")[0];
                const [hostPart, portPart] = cleaned.split(":");
                const host = hostPart?.trim() ?? "";
                const port = Number(portPart);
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

    override onWillDisappear(ev: WillDisappearEvent<PortExtractorSettings>): Promise<void> | void {
        this.visibleKeys.delete(ev.action.id)
    }

    private async updateButtonState(
        targetAction: WillAppearEvent<PortExtractorSettings>["action"],
        session: { host: string; port: number }
    ): Promise<void> {
        if (!targetAction.isKey()) {
            return;
        }

        const expected = this.knownEndpoints.get(targetAction.id);
        const hasSession = Boolean(session.host && session.port > 0);
        const isActive = Boolean(hasSession && expected && `${session.host}:${session.port}` === expected);

        await targetAction.setState(isActive ? 1 : 0);
    }

    private checkPort(port: number): boolean {
        return Number.isInteger(port) && 1 <= port && port <= 65535;
    }

}


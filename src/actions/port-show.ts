import streamDeck, { action, SingletonAction, KeyAction, WillAppearEvent, WillDisappearEvent, KeyDownEvent } from "@elgato/streamdeck";
import { getActiveSession, subscribeToSession, SessionType } from "../state/session-state";
import { copyToClipboard } from "../utils/clipboard";


type PortShowSettings = {


}

@action({ UUID: "com.d0kt0r007.archipelago-integration.port-show" })
export class PortShowAction extends SingletonAction<PortShowSettings> {
    private readonly visibleKeys = new Map<string, KeyAction<PortShowSettings>>();
    unsubscribeSession?: () => void

    override onWillAppear(ev: WillAppearEvent<PortShowSettings>): Promise<void> | void {
        if (ev.action.isKey()) {
            this.visibleKeys.set(ev.action.id, ev.action)
        }
        if (!this.unsubscribeSession) {
            this.unsubscribeSession = subscribeToSession((session) => {
                for (const keyAction of this.visibleKeys.values()) {
                    void this.renderSession(keyAction, session)
                }
            })
        }
        if (ev.action.isKey()) {
            void this.renderSession(ev.action, getActiveSession());
        }

    }

    override onKeyDown(ev: KeyDownEvent<PortShowSettings>): Promise<void> | void {
        const session = getActiveSession();
        if (!session.port || session.port <= 0) {
            streamDeck.logger.error("No Port Chosen or Found");
            ev.action.showAlert();
            return;
        } else {
            const portText = String(session.port);
            copyToClipboard(portText);
            streamDeck.logger.info("Copied port to Clipboard")
            ev.action.showOk();

        }
    }

    override onWillDisappear(ev: WillDisappearEvent<PortShowSettings>): Promise<void> | void {
        this.visibleKeys.delete(ev.action.id);
    }

    private async renderSession(keyAction: KeyAction<PortShowSettings>, session: SessionType) {
        const hasPort = Boolean(session.port && session.port > 0);
        const title = hasPort ? `Port:\n${session.port}` : "Port:";
        await keyAction.setTitle(title);
        await keyAction.setState(hasPort ? 1 : 0)
    }

}


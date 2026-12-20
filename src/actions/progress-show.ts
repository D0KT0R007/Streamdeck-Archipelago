import streamDeck, { action, SingletonAction, KeyAction, WillAppearEvent, WillDisappearEvent, KeyDownEvent } from "@elgato/streamdeck";
import { getActiveSession, subscribeToSession, SessionType } from "../state/session-state";


type PortShowSettings = {


}

@action({ UUID: "com.d0kt0r007.archipelago-integration.progress-show-button" })
export class ProgressShowAction extends SingletonAction<PortShowSettings> {
    private readonly visibleKeys = new Map<string, KeyAction<PortShowSettings>>();
    unsubscribeSession?: () => void

    override onWillAppear(ev: WillAppearEvent<PortShowSettings>): Promise<void> | void {



    }

    override onKeyDown(ev: KeyDownEvent<PortShowSettings>): Promise<void> | void {

    }

    override onWillDisappear(ev: WillDisappearEvent<PortShowSettings>): Promise<void> | void {
        this.visibleKeys.delete(ev.action.id);
    }

    private async renderSession(keyAction: KeyAction<PortShowSettings>, session: SessionType) {

    }

}


import streamDeck, { action, KeyDownEvent, SingletonAction } from "@elgato/streamdeck";
import { setActiveSession } from "../state/session-state";

type PortExtractorSettings = {
  mode?: "room" | "link" | "port";
  target?: string;
};

@action({ UUID: "com.d0kt0r007.archipelago-integration.port-extractor" })
export class PortExtractorAction extends SingletonAction<PortExtractorSettings> {
  override async onKeyDown(ev: KeyDownEvent<PortExtractorSettings>): Promise<void> {
    const { mode, target } = ev.payload.settings;

    if (!mode || !target) {
      await ev.action.showAlert();
      streamDeck.logger.warn("No Mode or Link found")
      return;
    }

    // Hier kommt gleich die Logik je nach mode ("room", "link", "port")

    switch (mode) {
        case "room":{
            const res = await fetch(target.trim());
            streamDeck.logger.debug("HTTP Status:", res.status);
            const html = await res.text();
            const match = html.match(/running on ([^\s"<>]+) with port (\d{1,5})/i);

            const host = match?.[1]?.trim() ?? "";
            const port = Number(match?.[2]);

            if (!host || !checkPort(port)) {
                await ev.action.showAlert();
                streamDeck.logger.warn("Could not parse host/port from room HTML", { host, port });
                break;
            }

            setActiveSession(host,port);
            await ev.action.showOk();
            streamDeck.logger.info("Active Session set to host: ",host," and port: ",port);
            break;
        }
        case "link":{
            const cleaned = target.trim().replace(/^https?:\/\//i, "").split("/")[0];
            const [hostPart, portPart] = cleaned.split(":");
            const host = hostPart?.trim() ?? "";
            const port = Number(portPart);
            if(checkPort(port)&& Boolean(host)){
                setActiveSession(host,port)
                await ev.action.showOk();
                streamDeck.logger.info("Active Session set to host: ",host," and port: ",port);
            }
            else{
                await ev.action.showAlert();
                streamDeck.logger.warn("Port out of Range or Host empty")
            }


            break;
        }
        case "port":{
            if(checkPort(Number(target))){
                setActiveSession("archipelago.gg",Number(target))
                await ev.action.showOk();
                streamDeck.logger.info("Active Session set to host: ","archipelago.gg"," and port: ",Number(target));
            }
            else{
                await ev.action.showAlert();
                streamDeck.logger.warn("Port out of Range")
            }
            break;
        }
        default:{
            await ev.action.showAlert();
            streamDeck.logger.warn("Unknown Mode")
            break;
        }
    }

function checkPort(port:number):boolean{
    if (1<=port&&port<=65535){
        return true
    }
    else{ return false }
}

  }
}
import streamDeck from "@elgato/streamdeck";
import { PortExtractorAction } from "./actions/port-extractor";
import { PortShowAction } from "./actions/port-show";
import { ProgressShowAction } from "./actions/progress-show"
// Log-Level setzen (hilft enorm beim Debuggen!)
streamDeck.logger.setLevel("debug");

// Hier Buttons Registrieren
streamDeck.actions.registerAction(new PortExtractorAction());
streamDeck.actions.registerAction(new PortShowAction());
streamDeck.actions.registerAction(new ProgressShowAction());



streamDeck.connect();
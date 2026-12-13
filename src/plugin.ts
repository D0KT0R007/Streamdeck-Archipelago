import streamDeck from "@elgato/streamdeck";
import { PortExtractorAction } from "./actions/port-extractor";
// Log-Level setzen (hilft enorm beim Debuggen!)
streamDeck.logger.setLevel("debug");

// Hier Buttons Registrieren
streamDeck.actions.registerAction(new PortExtractorAction());




streamDeck.connect();
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";

const apiId = parseInt(process.env.TELEGRAM_API_ID!);
const apiHash = process.env.TELEGRAM_API_HASH!;
const botToken = process.env.TELEGRAM_BOT_TOKEN!;

// This session stays empty for Bots
const stringSession = new StringSession(""); 

const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 5,
});

export const uploadToVault = async (fileBuffer: Buffer, fileName: string) => {
    // 1. Connect as a Bot
    await client.start({
        botAuthToken: botToken,
    });

    // 2. Upload directly to your Private Channel
    const result = await client.sendFile(process.env.TELEGRAM_CHANNEL_ID!, {
        file: fileBuffer,
        workers: 4, // Uses 4 parallel threads for faster 300GB+ uploads
        attributes: [{ fileName: fileName }],
    });

    // 3. Return the ID to save in Supabase
    return result.id.toString();
};

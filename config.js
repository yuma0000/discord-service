import dotenv from 'dotenv';
dotenv.config();

export const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
export const DISCORD_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY;
export const CLIENT_ID = process.env.CLIENT_ID;
export const FIREBASE_CREDENTIALS = process.env.FIREBASE_CREDENTIALS;
export const ALLOWED_USER_IDS = process.env.ALLOWED_USER_IDS;
export const ALLOWED_GUILD_IDS = process.env.ALLOWED_GUILD_IDS;

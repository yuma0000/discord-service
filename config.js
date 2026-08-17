import dotenv from 'dotenv';
dotenv.config();

export const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
export const DISCORD_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY;
export const CLIENT_ID = process.env.CLIENT_ID;
export const FIREBASE_CREDENTIALS = '{
  "type": "service_account",
  "project_id": "discordbot-384c2",
  "private_key_id": "b685aeff54ee1722ac97eb3ce923f25c990f2297",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCs5peJL7IKGhvu\nwI9U+wf8ZpaCi3gvfYWL3GnxBplAzNRxIDIL0yGTWgV9NxE5M3s1hxiy7PzfVv31\nwQz8MH016SlPWuyC2UJ2RAkV9VucHuF9giYrGT9LSLW8feYC7GqX0xf/9vWhFJO4\nwQuEzFGGL8F04eAk+xVOhOsxK3kMxug8UNNj8+xfUhU9krW/4w08ByY+Kh+qpCvf\n00y16qXeHltgE4guG+7QPxtfeaRHgQjN++/gGKO/5Bo6LxHadARk3z7vXIx1m5Km\n3vvZ5JQvJylVVjvRELv3ErSO80nY6Qw4eNnT9bg9/fNh6ZlC4+478WxOSzi6dHip\nDYd5V8bpAgMBAAECggEAKOyLgZUgdvOnGOPLCTpBsaQ2i7+nOtZi/a+2A66kJ4pT\n3lLYhaP7ln0AP5sBIKDm0MyhM/iUAej9Q2XmROrVOCVv+bBzuqTh7kw8Ok5Q2KsW\nhDaCAkF/kbosCeliv95lfHoifBtgGDhenqRSraQOx8wV5ixweVBUwrkDUigQBs3J\nqAXHJrIMev/83GPnNzqMkYMCHn03zR3FJoQkFsvOJj0Y5aFbvPtuFr63BtF808JB\nuV8O+juwDuRwO4MZlYHGVB92qAGmXOum4iArt0so4neC8fZTGIl4Oe/TjGcJw44+\nvAJJpyBYlJdtGsYwjAq04wBtIsKPRY0VpHHy8RzfgQKBgQDn/yZNApvaCX1iXGKz\nKTN9BMfFPxJWroHFR3CpTGIau37QLkBTZg8O0hDB65V05BgHL7/PSuW30u7OM/0/\nWiaVLHw0PfS08IKom8ihhoMH9y1069mmH2uIcWbBtiaAqTHG/wsCNDv8R5YW9/tE\ndyWRKoAEKsS/mAwAR/5GKNDtFQKBgQC+yi4acMV4LTmRzPmOOKdQpNY5woDoGs3/\niylLsq2PuPK8Ia43UT1pADbV/qSeu3y4SIlbcgkpzbnEbvgK3dqjzTew7GqkL2Dw\nJzmB8U29osdQLevukRdkUNwuDp/LhSMZOOJUGhTWax4HrqmfWqzJ5WPwEuUaVlrR\nmqFJcx7vhQKBgFNi/l1HxsUEDDFCi6dh88PH6BYZqXnGl5ZVK0Vu0wRQyDADr9NK\nJ7doAeXxy3KMWaabnxHfFdqQ0o0DWs9ek+eiabJNYpt2pz/7Xo3QT2CZk5km/MAd\nIwWT3R9bXVN5fQ7NtSNBqx3ujSAMWiAtwy7+W60jwjwrZoTjW53UJeRRAoGAYVIU\njlwz/odjNGJQciGoB1TuCeyTgNIbflzoJbrxGb0H5LtxeLoyDxuS3TnVkzqj9gTa\nPBFBZ1ePiQnp8PEWFDQcUl1mUHXyhs4bYZNLSo58CQRDsx/DxOISTlQbYt949ea0\nXJ4pPu7JFLYdxDGmrh4bCl05DGQ8U2sDFspoX1kCgYB2q11adtEvg8CfYoDFFaMf\nBt0kmA7PdxJEshBum/ea3QHtVdYK6DWtcVG6sFbEg0SDhPPu0jc7tby97xF0EL4I\nQbKsf2F5AnEaPbPMNpYgGWMEUWWnCBrQF2FvHSVm3TYgJD83nJiX49feHn1ytsvi\noFbE7FPYm9O1KJtcZkRGFA==\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-fbsvc@discordbot-384c2.iam.gserviceaccount.com",
  "client_id": "105324534842345116942",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40discordbot-384c2.iam.gserviceaccount.com",
  "universe_domain": "googleapis.com"
}';
  //process.env.FIREBASE_CREDENTIALS;
export const ALLOWED_USER_IDS = process.env.ALLOWED_USER_IDS;
export const ALLOWED_GUILD_IDS = process.env.ALLOWED_GUILD_IDS;

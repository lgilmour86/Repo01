import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const file = path.resolve(process.env.CONFIG_FILE || 'data/settings.enc.json');
const secretFields = ['xeroClientSecret', 'smtpPassword'];

function key() {
  if (!process.env.CONFIG_ENCRYPTION_KEY) throw new Error('CONFIG_ENCRYPTION_KEY is required');
  return crypto.createHash('sha256').update(process.env.CONFIG_ENCRYPTION_KEY).digest();
}
function encrypt(value) {
  const iv = crypto.randomBytes(12); const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return {iv:iv.toString('base64'), tag:cipher.getAuthTag().toString('base64'), data:encrypted.toString('base64')};
}
function decrypt(payload) {
  const decipher=crypto.createDecipheriv('aes-256-gcm',key(),Buffer.from(payload.iv,'base64')); decipher.setAuthTag(Buffer.from(payload.tag,'base64'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(payload.data,'base64')),decipher.final()]).toString());
}
export async function readSettings(){try{return decrypt(JSON.parse(await fs.readFile(file,'utf8')))}catch(error){if(error.code==='ENOENT')return {};throw error}}
export async function writeSettings(input){const current=await readSettings();const next={...current,...input};for(const field of secretFields)if(!input[field])next[field]=current[field]||'';await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,JSON.stringify(encrypt(next),null,2),{mode:0o600});return next}
export function publicSettings(settings){const copy={...settings};for(const field of secretFields){copy[`${field}Masked`]=settings[field]?'••••••••':'';copy[field]=''}return copy}

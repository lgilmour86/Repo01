import express from 'express';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicSettings, readSettings, writeSettings } from './config-store.js';

const app=express(); const port=Number(process.env.PORT||3000); const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
app.use(helmet({contentSecurityPolicy:false})); app.use(express.json({limit:'50kb'}));
app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
app.get('/api/settings',async(_req,res,next)=>{try{res.json(publicSettings(await readSettings()))}catch(e){next(e)}});
app.put('/api/settings',async(req,res,next)=>{try{const allowed=['xeroClientId','xeroClientSecret','xeroRedirectUri','xeroScopes','smtpHost','smtpPort','smtpSecure','smtpUser','smtpPassword','smtpFromName','smtpFromEmail'];const data=Object.fromEntries(allowed.filter(k=>k in req.body).map(k=>[k,req.body[k]]));res.json(publicSettings(await writeSettings(data)))}catch(e){next(e)}});
app.post('/api/settings/test-smtp',async(req,res,next)=>{try{const saved=await readSettings();const values={...saved,...req.body,smtpPassword:req.body.smtpPassword||saved.smtpPassword};if(!values.smtpHost) return res.status(400).json({error:'Enter an SMTP host before testing'});const transport=nodemailer.createTransport({host:values.smtpHost,port:Number(values.smtpPort||587),secure:Boolean(values.smtpSecure),auth:values.smtpUser?{user:values.smtpUser,pass:values.smtpPassword}:undefined,connectionTimeout:10000});await transport.verify();res.json({ok:true})}catch(e){next(e)}});
if(process.env.NODE_ENV==='production'){app.use(express.static(path.join(root,'dist')));app.get('*path',(_req,res)=>res.sendFile(path.join(root,'dist','index.html')))}
app.use((error,_req,res,_next)=>{console.error(error);res.status(500).json({error:process.env.NODE_ENV==='production'?'The server could not complete the request':error.message})});
app.listen(port,()=>console.log(`Ledgerly server listening on ${port}`));

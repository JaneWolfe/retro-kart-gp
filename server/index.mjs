import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {WebSocketServer,WebSocket} from 'ws';
import {Match,settings,validRacer} from './match.mjs';
import {gameIcon} from './icon.mjs';

const minutes=n=>60000*n;
const send=(peer,data)=>{
  if(peer.readyState===WebSocket.OPEN)peer.send(JSON.stringify(data));
};
function reject(peer,message){
  send(peer,{type:'error',message});
  peer.close(1008);
}

export function createHost(){
  // Publish only the bundled game. Keep project files and old launchers private.
  const solo=readFileSync(new URL('../Play Worlds Unleashed.html',import.meta.url),'utf8')
    .replace(/<nav id="archive"[^>]*>[\s\S]*?<\/nav>/,'<nav id="archive" hidden></nav>')
    .replace('</head>',`<link rel="manifest" href="/manifest.webmanifest">
      <link rel="apple-touch-icon" href="/icon-180.png">
      <link rel="icon" href="/icon-192.png"></head>`);
  const page=solo.replace('<body>','<body data-online="1">');
  const zipped=gzipSync(page);
  const soloZip=gzipSync(solo);
  // Change the worker when the game changes so a new install refreshes offline play.
  const revision=createHash('sha256').update(solo).digest('hex');
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
  const assets=new Map([
    ['/manifest.webmanifest',['application/manifest+json',read('manifest.webmanifest')]],
    ['/sw.js',['text/javascript',read('sw.js')+'\n// '+revision]],
    ...[180,192,512].map(size=>['/icon-'+size+'.png',['image/png',gameIcon(size)]])
  ]);
  const server=createServer((req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cache-Control','no-store');
    const path=req.url.split('?')[0];
    if(path==='/health')return res.end('ok');
    if(path==='/favicon.ico')return res.writeHead(204).end();
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
    if(assets.has(path)){
      const [type,data]=assets.get(path);
      res.setHeader('Content-Type',type);
      return res.end(data);
    }
    if(!['/','/index.html','/solo'].includes(path))return res.writeHead(404).end();
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Vary','Accept-Encoding');
    if(/\bgzip\b/.test(req.headers['accept-encoding'])){
      res.setHeader('Content-Encoding','gzip');
      return res.end(path==='/solo'?soloZip:zipped);
    }
    res.end(path==='/solo'?solo:page);
  });
  const sockets=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
  const rooms=new Map();
  server.on('upgrade',(req,socket,head)=>{
    const origin=req.headers.origin,host=req.headers.host;
    if(req.url!=='/race'|| !host || !['https://'+host,'http://'+host].includes(origin) ||
       sockets.clients.size>=64)return socket.destroy();
    sockets.handleUpgrade(req,socket,head,peer=>sockets.emit('connection',peer));
  });

  function close(room,message){
    if(!rooms.delete(room.id))return;
    room.match=null;
    for(const peer of room.peers){
      peer.room=null;
      if(peer.readyState===WebSocket.OPEN)reject(peer,message);
    }
  }

  function lobby(room){
    const drivers=room.peers.map(p=>p.driver),ready=room.peers.map(p=>p.ready);
    room.peers.forEach((p,seat)=>send(p,{type:'lobby',id:room.id,seat,drivers,ready,
      config:room.config,times:room.times}));
  }

  function message(peer,m){
    if(!m || typeof m.type!=='string')return reject(peer,'Invalid request');
    const room=peer.room;
    if(!room){
      if(!validRacer(m.driver))return reject(peer,'Choose a driver');
      if(m.type==='host'){
        const config=settings(m);
        if(!config || rooms.size>=24)return reject(peer,'Room unavailable');
        const id=randomBytes(12).toString('hex');
        peer.room={id,config,peers:[peer],expires:Date.now()+minutes(15)};
        rooms.set(id,peer.room);
      }else if(m.type==='join'){
        const target=rooms.get(m.id);
        if(!target)return reject(peer,'Invite expired');
        if(target.peers.length!==1)return reject(peer,'Room already full');
        if(m.driver===target.peers[0].driver)return reject(peer,'Driver already taken');
        peer.room=target;
        target.peers.push(peer);
        target.expires=Date.now()+minutes(10);
      }else return reject(peer,'Invite required');
      peer.driver=m.driver;
      peer.ready=false;
      lobby(peer.room);
      return;
    }
    if(m.type==='drive'){
      if(room.match && !room.match.drive(room.peers.indexOf(peer),m))reject(peer,'Invalid controls');
      return;
    }
    if(m.type!=='ready'||room.match||typeof m.ready!=='boolean')return;
    peer.ready=m.ready;
    lobby(room);
    if(room.peers.length===2 && room.peers.every(p=>p.ready)){
      room.match=new Match(room.config,room.peers.map(p=>p.driver));
      room.times=null;
      room.expires=Date.now()+minutes(30);
      room.last=performance.now();
      room.acc=0;
      for(const p of room.peers)send(p,{type:'start'});
    }
  }

  sockets.on('connection',peer=>{
    peer.alive=true;
    peer.connectedAt=Date.now();
    peer.on('pong',()=>peer.alive=true);
    peer.on('error',()=>peer.terminate());
    peer.on('close',()=>{if(peer.room)close(peer.room,'Opponent disconnected')});
    let last=Date.now(),count=0;
    peer.on('message',(data,binary)=>{
      if(peer.readyState!==WebSocket.OPEN)return;
      if(Date.now()-last>=1000){count=0;last=Date.now()}
      if(binary||++count>90)return reject(peer,'Connection limit');
      try{message(peer,JSON.parse(data.toString()))}
      catch{reject(peer,'Could not start race')}
    });
  });
  const heartbeat=setInterval(()=>{
    for(const p of sockets.clients){
      if(!p.alive || (!p.room && Date.now()-p.connectedAt>10000)){p.terminate();continue}
      p.alive=false;p.ping();
    }
  },15000);

  function advance(room,now){
    const match=room.match;
    room.acc+=Math.min(150,now-room.last);
    room.last=now;
    while(room.acc>=1000/60){
      room.acc-=1000/60;
      const times=match.step();
      if(times){
        room.match=null;room.times=times;
        room.expires=Date.now()+minutes(5);
        for(const peer of room.peers)peer.ready=false;
        lobby(room);
        return;
      }
      if(match.tick%3===0){
        const frame=JSON.stringify(match.snapshot());
        for(const p of room.peers){
          if(p.bufferedAmount>256*1024)return close(room,'Connection too slow');
          if(p.readyState===WebSocket.OPEN)p.send(frame);
        }
      }
    }
  }
  const timer=setInterval(()=>{
    const now=performance.now();
    for(const room of rooms.values()){
      if(Date.now()>room.expires){close(room,'Room expired');continue}
      if(!room.match)continue;
      try{advance(room,now)}
      catch(err){console.error(err);close(room,'Race interrupted')}
    }
  },8);
  server.on('close',()=>{
    clearInterval(timer);clearInterval(heartbeat);
    for(const peer of sockets.clients)peer.terminate();
    sockets.close();
  });
  return server;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||8787);
  const host=process.env.HOST || (process.env.RENDER?'0.0.0.0':'127.0.0.1');
  createHost().listen(port,host,()=>console.log('Skybreak GP online at http://'+host+':'+port));
}

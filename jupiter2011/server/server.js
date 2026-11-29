// Zero-dependency WebSocket relay + static host for JUPITER 2011.
//   node server.js [port]       (default 8080)
// Players on any device (phone app, PC browser) point to ws://<this-machine>:8080
// and join the same room code. Opening http://<this-machine>:8080 in a browser
// also serves the game itself and auto-fills the server address.
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const PORT=+process.argv[2]||process.env.PORT||8080;
const WWW=path.join(__dirname,'..','www');
const rooms=new Map(); // code -> Set<socket>
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.json':'application/json'};

const server=http.createServer((req,res)=>{
  let p=req.url.split('?')[0];if(p==='/')p='/index.html';
  const f=path.normalize(path.join(WWW,p));
  if(!f.startsWith(WWW)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('not found')}
  let body=fs.readFileSync(f);
  if(p==='/index.html')body=Buffer.from(body.toString().replace('<!--DEFSRV-->','<script>window.DEFAULT_SERVER=(location.protocol==="https:"?"wss://":"ws://")+location.host</script>'));
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(body);
});

function frame(str){
  const data=Buffer.from(str),n=data.length;let h;
  if(n<126)h=Buffer.from([0x81,n]);
  else if(n<65536){h=Buffer.alloc(4);h[0]=0x81;h[1]=126;h.writeUInt16BE(n,2)}
  else{h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}
  return Buffer.concat([h,data])}

server.on('upgrade',(req,sock)=>{
  const key=req.headers['sec-websocket-key'];
  if(!key){sock.destroy();return}
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
  sock.setNoDelay(true);
  let buf=Buffer.alloc(0),code=null,frag=[];
  const leave=()=>{if(code&&rooms.has(code)){rooms.get(code).delete(sock);if(!rooms.get(code).size)rooms.delete(code)}code=null};
  function handle(text){
    let m;try{m=JSON.parse(text)}catch(e){return}
    if(m&&typeof m.join==='string'){leave();code=m.join.slice(0,8).toUpperCase();if(!rooms.has(code))rooms.set(code,new Set());
      const r=rooms.get(code);if(r.size>=8){sock.destroy();return}r.add(sock);return}
    if(!code)return;
    const out=frame(text);
    for(const s of rooms.get(code)||[])if(s!==sock&&!s.destroyed)s.write(out);
  }
  sock.on('data',d=>{
    buf=Buffer.concat([buf,d]);
    for(;;){
      if(buf.length<2)return;
      const fin=!!(buf[0]&0x80),op=buf[0]&15,masked=!!(buf[1]&0x80);let len=buf[1]&127,off=2;
      if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4}
      else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));off=10}
      if(len>1<<20){sock.destroy();return}
      const need=off+(masked?4:0)+len;if(buf.length<need)return;
      let payload=buf.slice(off+(masked?4:0),need);
      if(masked){const mk=buf.slice(off,off+4);payload=Buffer.from(payload);for(let i=0;i<payload.length;i++)payload[i]^=mk[i&3]}
      buf=buf.slice(need);
      if(op===8){sock.end(Buffer.from([0x88,0]));return}
      if(op===9){sock.write(Buffer.concat([Buffer.from([0x8A,payload.length]),payload]));continue}
      if(op===1||op===0){frag.push(payload);if(fin){handle(Buffer.concat(frag).toString());frag=[]}}
    }});
  sock.on('close',leave);sock.on('error',()=>{leave();sock.destroy()});
});
server.listen(PORT,()=>console.log('JUPITER 2011 server on :'+PORT+'  (open http://localhost:'+PORT+')'));

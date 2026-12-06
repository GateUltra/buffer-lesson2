/* Wire RC, one uniform edge. Geometry, samples, calculations and grading share this model. */
(() => {
  const bi=(en,zh)=>({en,zh});
  const choose=(lang,en,zh)=>lang==='zh'?zh:en;
  const colors={ink:'#193942',muted:'#4c686d',grid:'#cddbd1',page:'#fffdf4',pale:'#e8f3ed',
    self:'#5b4b95',load:'#a04a21',teal:'#167a70',blue:'#346d93',sun:'#ffe295'};
  const codes=['e0','e1','e2'], sinks=['S0','S1','S2'];
  const edgeInk={e0:colors.blue,e1:colors.load,e2:colors.teal};
  const edges={e0:['D','S0'],e1:['S0','S1'],e2:['S0','S2']};
  const defaultLoads={e0:1,e1:1.5,e2:1.2};
  const views={map:bi('Route map','走线图'),strip:bi('Unit wire','单位导线'),ledger:bi('Delay contributions','延迟贡献'),sweep:bi('Length sweep','长度扫描')};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const round=(v,d=2)=>Number(v.toFixed(d));
  const fmt=v=>String(round(v));
  const eased=p=>{p=clamp(p,0,1);return p*p*(3-2*p);};
  const nodes=m=>({D:{x:1,y:4},S0:{x:5,y:4},S1:{x:m.x,y:m.y},S2:{x:9,y:6}});
  function metrics(m,id=m.edge,lengthOverride){
    const pins=nodes(m),[a,b]=edges[id].map(k=>pins[k]);
    const dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y);
    const length=lengthOverride??(dx+dy),rWire=m.r*length,cWire=m.c*length;
    const pin=m.loads[id],self=rWire*cWire/2,load=rWire*pin;
    return {length,dx,dy,rWire,cWire,pin,self,load,total:self+load};
  }
  function setLength(m,n){
    const len=clamp(Math.round(n),1,9);
    const drop=clamp(len-1,0,Math.min(3,Math.max(2,len-6)));
    return {...m,edge:'e1',x:5+len-drop,y:4-drop};
  }
  function initial(i,p){
    const view=i<=2||i===11?'map':i<=5?'strip':i<=8||i===12?'ledger':'sweep';
    const m={beat:i,flow:clamp(p,0,1),view,edge:'e1',x:9,y:2,r:1,c:1,loads:{...defaultLoads},term:'self'};
    if(i===0&&p>.63)m.edge='e2';
    if(i===1&&p<.45||i===4&&p<.58)m.edge='e0';
    if(i===5)m.r=1+round(eased((p-.25)/.46),2);
    if(i===7)m.term=p>=.57&&p<.75?'self':'load';
    if(i===8){m.edge=p>.36?'e2':'e1';m.term=p>.36?'load':'self';}
    if(i===9||i===10){
      m.loads.e1=1;
      return setLength(m,i===9?4+4*eased((p-.23)/.54):8-2*eased((p-.23)/.49));
    }
    if(i===12)m.term=p<.52?'self':'load';
    return m;
  }
  const changed=(m,patch)=>({...m,...patch});
  function change(m,key,value){
    switch(key){
      case 'view':return Object.hasOwn(views,value)?changed(m,{view:value}):m;
      case 'edge':return codes.includes(value)?changed(m,{edge:value}):m;
      case 'term':return ['self','load'].includes(value)?changed(m,{term:value}):m;
      case 'x':return changed(m,{edge:'e1',x:clamp(Math.round(+value),6,11)});
      case 'y':return changed(m,{edge:'e1',y:clamp(Math.round(+value),1,4)});
      case 'r':case 'c':return changed(m,{[key]:clamp(round(+value,2),.5,2)});
      case 'pin':return changed(m,{loads:{...m.loads,[m.edge]:clamp(round(+value,1),0,3)}});
      default:return m;
    }
  }
  const manifestCommit='003bcd49e3794e6cfd2680181cdbd347d673ad07';
  const chart={x:96,right:632,top:95,bottom:349};
  const grid={x:63,base:347,dx:34.5,dy:30};
  const plot=p=>[grid.x+grid.dx*p.x,grid.base-grid.dy*p.y];
  const strip={left:63,right:834,wireY:112};
  function sweepAxes(m){
    const ceiling=Math.ceil(metrics(m,m.edge,9).total/10)*10;
    return {ceiling,toX:n=>chart.x+(n-1)*(chart.right-chart.x)/8,
      toY:v=>chart.bottom-v*(chart.bottom-chart.top)/ceiling};
  }
  function pointer(m,e){
    const id=e.hit||'';
    if(id==='sink1'){
      if(e.phase==='down')return changed(m,{edge:'e1',grab:{x:e.x,y:e.y,moved:false}});
      if(!m.grab)return null;
      const moved=m.grab.moved||Math.hypot(e.x-m.grab.x,e.y-m.grab.y)>4;
      const next=moved?changed(m,{edge:'e1',x:clamp(Math.round((e.x-grid.x)/grid.dx),6,11),y:clamp(Math.round((grid.base-e.y)/grid.dy),1,4)}):m;
      return changed(next,{grab:e.phase==='up'?null:{...m.grab,moved}});
    }
    if(id==='length-plot'){
      // For every edge, the diagram shows hypothetical lengths. Dragging uses the movable S1 test branch.
      return setLength({...m,loads:{...m.loads,e1:m.loads[m.edge]}},1+(e.x-chart.x)*8/(chart.right-chart.x));
    }
    if(e.phase!=='down')return null;
    if(codes.includes(id))return change(m,'edge',id);
    if(id==='self'||id==='load')return change(m,'term',id);
    return null;
  }
  function controls(m,l){
    const tr=(a,b)=>choose(l,a,b);
    const pick=(key,label,value,options)=>({type:'choice',key,label,value,options});
    const range=(key,label,min,max,step,value)=>({type:'range',key,label,min,max,step,value});
    const picks=(keys,name)=>keys.map(value=>({value,label:name(value)}));
    const list=[pick('view',tr('Instrument','仪表'),m.view,picks(Object.keys(views),k=>views[k][l])),
      pick('edge',tr('Edge','走线'),m.edge,picks(codes,k=>k+' · '+edges[k].join(' → ')))];
    if(m.view==='ledger')list.push(pick('term',tr('Inspect term','检查分量'),m.term,picks(['self','load'],k=>k==='self'?tr('Wire self','导线自身'):tr('Pin load','末端负载'))));
    if(m.edge==='e1')list.push(range('x',tr('S1 column','S1 横坐标'),6,11,1,m.x),range('y',tr('S1 row','S1 纵坐标'),1,4,1,m.y));
    list.push(range('r',tr('R per grid unit','每格电阻'),.5,2,.25,m.r),range('c',tr('C per grid unit','每格电容'),.5,2,.25,m.c),range('pin',tr('Pin load','末端负载'),0,3,.1,m.loads[m.edge]));
    return list;
  }
  function feedback(m,l){
    const z=metrics(m),tr=(a,b)=>choose(l,a,b);
    if(m.beat===11 && m.edge==='e1'){
      if(m.r!==1||m.c!==1||m.loads.e1!==1.5)return tr('Restore both unit rates to 1 and S1 load to 1.5 to test the budget.','将两项单位参数恢复为 1，S1 负载恢复为 1.5，再检验预算。');
      if(z.length===5)return tr('Length 5 gives 12.5 + 7.5 = 20. Another square on the same contour also passes.','长度 5 时，两项为 12.5 + 7.5 = 20。在同一条等长线上的其他落点也满足要求。');
      const status=z.total<20?tr(' units of delay remain. Try one more step.',' 个延迟单位的余量。再试着走远一格。'):tr(' units over budget. Move S1 closer to the fork.',' 个延迟单位超支。把 S1 向分叉点移近。');
      return tr('Length ','长度 ')+z.length+tr(' gives ','，延迟为 ')+fmt(z.total)+tr('. ', '。有 ')+fmt(Math.abs(20-z.total))+status;
    }
    if(m.view==='strip')return tr('Length ','线长 ')+z.length+tr(' gives R = ',' 得到 R = ')+fmt(z.rWire)+tr(' and wire C = ','，导线 C = ')+fmt(z.cWire)+tr('. Each total uses its own per-unit rate.','。两项总量分别使用对应的每格参数。');
    if(m.view==='ledger'){
      if(m.term==='self')return tr('Wire self = ','导线自身项 = ')+fmt(z.rWire)+' × '+fmt(z.cWire)+' ÷ 2 = '+fmt(z.self)+tr('. Compare the pin term to reach the total of ','。再加末端负载项，总延迟为 ')+fmt(z.total)+tr('.','。');
      return tr('Pin term = ','末端负载项 = ')+fmt(z.rWire)+' × '+fmt(z.pin)+' = '+fmt(z.load)+tr('. Charge for this pin crosses the full wire.','。给该引脚充电的电流流经整条导线。');
    }
    if(m.view==='sweep')return tr('At length ','长度为 ')+z.length+tr(', wire self contributes ',' 时，导线自身贡献 ')+fmt(z.self)+tr(' and pin load contributes ','，末端负载贡献 ')+fmt(z.load)+tr('. Keep the load fixed to test length alone.','。固定负载就可以单独研究长度。');
    return m.edge+tr(' travels ',' 横向 ')+z.dx+tr(' across and ',' 格，纵向 ')+z.dy+tr(' vertically. Its length is ',' 格，曼哈顿长度为 ')+z.length+tr('. ','。')+
      (m.edge==='e1'?tr('Drag S1 and count the steps again.','拖动 S1，再数一次格数。'):tr('Select S1 to try a different route length.','选中 S1，可以尝试不同的走线长度。'));
  }

  // Shapes stay in the same 900 × 490 design coordinates in the film and the laboratory.
  const C=colors;
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function tag(name,attrs,body=''){
    const att=Object.entries(attrs).filter(([,v])=>v!==null&&v!==undefined).map(([k,v])=>k+'="'+esc(v)+'"').join(' ');
    return '<'+name+' '+att+'>'+body+'</'+name+'>';
  }
  const box=(x,y,w,h,fill,stroke='none',radius=8,sw=1.4)=>tag('rect',{x,y,width:w,height:h,rx:radius,fill,stroke,'stroke-width':sw});
  const line=(x1,y1,x2,y2,stroke,sw=2,dash=null)=>tag('line',{x1,y1,x2,y2,stroke,'stroke-width':sw,'stroke-dasharray':dash,'stroke-linecap':'round'});
  const dot=(cx,cy,r,fill,stroke='none',sw=1.5)=>tag('circle',{cx,cy,r,fill,stroke,'stroke-width':sw});
  const path=(d,stroke,sw=2,fill='none',dash=null)=>tag('path',{d,fill,stroke,'stroke-width':sw,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':dash});
  const text=(x,y,s,size=17,fill=C.ink,bold=520,anchor='start',mono=false)=>tag('text',{x,y,'font-size':size,fill,'font-weight':bold,'text-anchor':anchor,'font-family':mono?'Consolas, Microsoft YaHei, monospace':'Segoe UI, Microsoft YaHei, sans-serif'},esc(s));
  const hit=(key,body)=>tag('g',{'data-hit':key,style:key==='sink1'||key==='length-plot'?'cursor:grab':'cursor:pointer'},body);
  const panel=(x,y,w,h,fill=C.page)=>box(x,y+3,w,h,'#d9e0d4','none',14)+box(x,y,w,h,fill,'#cbd7cd',14);
  const pointsPath=pts=>pts.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join('');
  const pins=(x,y)=>line(x-9,y-14,x-9,y+14,C.load,2.8)+line(x-2,y-14,x-2,y+14,C.load,2.8);
  const ground=(x,y)=>line(x-9,y,x+9,y,C.muted,1.8)+line(x-6,y+4,x+6,y+4,C.muted,1.6)+line(x-3,y+8,x+3,y+8,C.muted,1.4);
  function tabs(m,l){
    return codes.map((id,k)=>{
      const x=32+284*k,selected=m.edge===id,col=edgeInk[id],parts=m.beat===8?edges[id][1]+' · '+choose(l,'delay ','延迟 ')+fmt(metrics(m,id).total):edges[id].join(' → ');
      return hit(id,box(x,424,267,42,selected?'#e1ede0':'#fffcf1',selected?col:C.grid,9,selected?2.1:1.2)+dot(x+21,445,5,col)+text(x+36,451,id,17,col,700,'start',true)+text(x+250,451,parts,16,C.ink,610,'end',true));
    }).join('');
  }
  function routePoints(m,id,alternate=false){
    const g=nodes(m),[a,b]=edges[id].map(k=>plot(g[k]));
    return [a,alternate?[b[0],a[1]]:[a[0],b[1]],b];
  }
  function atDistance(pts,t){
    const spans=pts.slice(1).map((q,i)=>Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1]));
    let d=t*spans.reduce((a,b)=>a+b,0);
    for(let i=0;i<spans.length;i++){if(!spans[i])continue;if(d<=spans[i])return pts[i].map((x,k)=>x+(pts[i+1][k]-x)*d/spans[i]);d-=spans[i];}
    return pts.at(-1);
  }
  function mapView(m,l,lab){
    const tr=(a,b)=>choose(l,a,b),z=metrics(m);
    let out=panel(18,17,515,386,'#e8f3ed')+panel(547,17,334,386);
    out+=text(38,52,tr('Routing plane','芯片走线平面'),22,C.ink,700)+text(513,51,'12 × 8',16,C.muted,600,'end',true);
    for(let x=0;x<=12;x++){
      const xx=grid.x+x*grid.dx;
      out+=line(xx,grid.base,xx,grid.base-grid.dy*8,C.grid,1)+text(xx,368,String(x),12,C.muted,540,'middle',true);
    }
    for(let y=0;y<=8;y++){const yy=grid.base-y*grid.dy;out+=line(grid.x,yy,grid.x+12*grid.dx,yy,C.grid,1)+text(grid.x-13,yy+4,String(y),12,C.muted,540,'end',true);}
    if(m.beat===11){
      const frontier=Array.from({length:4},(_,k)=>plot({x:10-k,y:4-k}));
      out+=path(pointsPath(frontier),C.self,2,'none','3 5');
    }
    codes.forEach(id=>{
      const pts=routePoints(m,id);
      out+=hit(id,path(pointsPath(pts),'transparent',18)+path(pointsPath(pts),id===m.edge?edgeInk[id]:'#90a5a0',id===m.edge?6:4));
    });
    if(m.beat===2&&m.flow>.52&&!lab)out+=path(pointsPath(routePoints(m,m.edge,true)),C.self,2,'none','5 5');
    const selected=routePoints(m,m.edge);
    if(!lab){const [x,y]=atDistance(selected,(m.flow*3.5)%1);out+=dot(x,y,9,'#fff8c0',edgeInk[m.edge],1.5)+dot(x,y,3.7,edgeInk[m.edge]);}
    for(const [name,p] of Object.entries(nodes(m))){
      const [x,y]=plot(p),index=sinks.indexOf(name),col=index<0?C.ink:edgeInk[codes[index]];
      const content=(name==='D'?path('M'+(x-7)+' '+(y-8)+'l16 8-16 8z',C.ink,1.8,'#ffe597'):box(x-6,y-6,12,12,'#fffdf4',col,3,2.7))+
        (name==='S1'?dot(x,y,12,'none',col,1.2):'')+text(x+(p.x>10?-12:12),y+(name==='S1'?20:-10),name,15,col,700,p.x>10?'end':'start',true);
      out+=name==='D'?content:hit(name==='S1'?'sink1':codes[index],dot(x,y,15,'transparent')+content);
    }
    const bx=568;
    out+=text(bx,50,m.beat===11?tr('Placement budget','布局预算'):tr('Route inspector','走线检查台'),22,C.ink,720);
    out+=text(bx,82,m.edge+'    '+edges[m.edge].join(' → '),19,edgeInk[m.edge],680,'start',true);
    const rows=[[tr('Across','横向格数'),z.dx],[tr('Vertical','纵向格数'),z.dy],[tr('Manhattan length','曼哈顿长度'),z.length]];
    rows.forEach(([name,v],k)=>{const y=113+k*42;out+=line(bx,y+12,860,y+12,C.grid,1)+text(bx,y+1,name,17,C.muted)+text(855,y+1,v,21,C.ink,700,'end',true);});
    out+=box(bx,247,288,129,m.beat===11?'#f4ecfc':'#e6f0e6');
    if(m.beat===11){
      out+=text(bx+14,275,tr('Time budget','延迟预算'),16,C.self,680)+text(bx+14,309,fmt(z.total)+' / 20',27,C.ink,710,'start',true)+
        text(bx+14,350,z.total<=20?tr('Within budget','满足预算'):tr('Over budget','超出预算'),17,z.total<=20?C.teal:C.load,680);
    }else{
      out+=text(bx+14,276,tr('Count both directions','把两个方向都算进去'),16,C.teal,650)+text(bx+14,312,z.dx+' + '+z.dy+' = '+z.length,26,C.ink,710,'start',true)+
        text(bx+14,351,tr('Length in grid units','长度单位：格'),16,C.muted);
    }
    return out+tabs(m,l);
  }
  function resistor(x1,x2,y,col){
    const lead=Math.min(9,(x2-x1)*.18),a=x1+lead,b=x2-lead,pts=[[x1,y],[a,y]];
    for(let k=1;k<8;k++)pts.push([a+(b-a)*k/8,y+(k%2?-6:6)]);
    pts.push([b,y],[x2,y]);return path(pointsPath(pts),col,2.7);
  }
  function stripView(m,l,lab){
    const tr=(a,b)=>choose(l,a,b),z=metrics(m);
    let out=panel(18,17,864,226,'#e9f4ed')+text(39,53,tr('Uniform wire under the lens','放大观察均匀导线'),23,C.ink,710)+text(859,52,m.edge+' · L = '+z.length,17,C.teal,700,'end',true);
    const {left,right,wireY:y}=strip,span=(right-left)/z.length;
    for(let i=0;i<z.length;i++){
      const a=left+i*span,b=a+span,mid=(a+b)/2;
      out+=box(a+2,78,span-4,132,i===Math.min(z.length-1,Math.floor(m.flow*z.length))&&!lab?'#fff1c7':'#f5f8ed','#cbd8c7',7,1)+resistor(a,b,y,C.self);
      out+=line(mid,y,mid,146,C.load,1.8)+line(mid-9,146,mid+9,146,C.load,2.5)+line(mid-9,152,mid+9,152,C.load,2.5)+line(mid,152,mid,167,C.load,1.7)+ground(mid,167)+text(mid,199,i+1,14,C.muted,650,'middle',true);
    }
    out+=dot(left,y,4,C.ink)+dot(right,y,4,C.ink)+line(left,222,right,222,C.muted,1)+line(left,217,left,227,C.muted,1.4)+line(right,217,right,227,C.muted,1.4);
    const cards=[[C.self,'#eee8f5',tr('Wire resistance','导线电阻'),'R',m.r,z.rWire],[C.load,'#f7e9dd',tr('Wire capacitance','导线电容'),'C',m.c,z.cWire]];
    cards.forEach(([color,bg,name,symbol,rate,total],k)=>{
      const x=18+k*436;
      out+=panel(x,261,428,142,bg)+text(x+21,296,name,22,C.ink,700)+text(x+21,342,symbol+' = '+z.length+' × '+fmt(rate)+' = '+fmt(total),25,color,720,'start',true)+text(x+21,376,tr('Length × rate per grid unit','线长 × 每格参数'),16,C.muted);
    });
    return out+tabs(m,l);
  }
  function ledgerView(m,l,lab,s){
    const tr=(a,b)=>choose(l,a,b),z=metrics(m),self=showWireTerm(m,s,lab),sc=self?C.self:'#aeb2ad',lc=self?'#afb6ac':C.load;
    let out=panel(18,17,864,166,'#edf3e8')+text(39,49,tr('Single-edge Elmore estimate','单条走线的埃尔莫延迟估算'),22,C.ink,720)+text(859,49,m.edge+' · '+edges[m.edge].join(' → '),17,edgeInk[m.edge],680,'end',true);
    out+=text(43,108,tr('Source','近端'),17,C.ink,650)+line(109,103,150,103,C.muted,2.4);
    for(let k=0;k<6;k++){
      const x=150+k*77,mid=x+38;
      out+=resistor(x,x+77,103,self?C.self:C.load)+line(mid,103,mid,124,sc,1.8)+line(mid-8,124,mid+8,124,sc,2)+line(mid-8,129,mid+8,129,sc,2)+line(mid,129,mid,138,sc,1.5)+ground(mid,138);
    }
    out+=line(612,103,690,103,self?C.muted:C.load,2.5)+dot(690,103,4,lc)+line(690,103,690,121,lc,2)+
      line(678,121,702,121,lc,2.8)+line(678,128,702,128,lc,2.8)+line(690,128,690,139,lc,1.8)+ground(690,139)+text(716,109,tr('Pin load','末端负载'),17,lc,700);
    out+=text(41,165,tr('Distributed capacitance along the wire','分布在沿线各处的导线电容'),15,sc,650)+text(856,165,tr('One terminal capacitance','一个末端负载电容'),15,lc,650,'end');
    const cards=[['self',C.self,'#eee7f5',tr('Wire self','导线自身'),'R × Cwire / 2',fmt(z.rWire)+' × '+fmt(z.cWire)+' / 2 = '+fmt(z.self)],['load',C.load,'#f8e8dc',tr('Terminal load','末端负载'),'R × Cload',fmt(z.rWire)+' × '+fmt(z.pin)+' = '+fmt(z.load)]];
    cards.forEach(([key,col,bg,name,formula,calc],k)=>{
      const x=18+436*k,active=self===(key==='self');
      out+=hit(key,box(x,201,428,126,active?bg:C.page,active?col:C.grid,12,active?2.5:1.2)+dot(x+22,226,5,col)+text(x+36,232,name,20,C.ink,680)+text(x+18,268,formula,17,C.muted,600,'start',true)+text(x+18,302,calc,23,col,720,'start',true));
    });
    const ratio=z.self/z.total;
    out+=panel(18,345,864,58)+text(40,382,tr('Total','总延迟'),21,C.ink,700)+box(131,364,445,17,'#e8e8df','none',5)+box(131,364,445*ratio,17,C.self,'none',0)+box(131+445*ratio,364,445*(1-ratio),17,C.load,'none',0)+text(861,384,fmt(z.self)+' + '+fmt(z.load)+' = '+fmt(z.total),22,C.ink,700,'end',true);
    return out+tabs(m,l);
  }
  function sweepView(m,l){
    const tr=(a,b)=>choose(l,a,b),z=metrics(m),{toX,toY,ceiling}=sweepAxes(m);
    let out=panel(18,17,864,386)+text(38,53,tr('Length sweep at fixed rates and load','固定单位参数和负载的长度扫描'),22,C.ink,700)+text(860,52,m.edge+' · Cload '+fmt(z.pin),17,C.teal,700,'end',true);
    for(let k=0;k<=4;k++){const v=ceiling*k/4,y=toY(v);out+=line(chart.x,y,chart.right,y,C.grid,1,k===0?null:'4 5')+text(chart.x-12,y+5,fmt(v),14,C.muted,570,'end',true);}
    for(let n=1;n<=9;n++){const x=toX(n);out+=line(x,chart.bottom,x,chart.bottom+5,C.muted,1.5)+text(x,chart.bottom+23,n,14,C.muted,600,'middle',true);}
    out+=text(chart.x-3,82,tr('Delay','延迟'),15,C.muted,650)+text(chart.right,394,tr('Length (grid units)','线长（格）'),15,C.muted,650,'end');
    [['self',C.self],['load',C.load],['total',C.teal]].forEach(([key,color])=>{
      const samples=Array.from({length:65},(_,k)=>{const len=1+k/8;return [toX(len),toY(metrics(m,m.edge,len)[key])];});
      out+=path(pointsPath(samples),color,key==='total'?3.6:2.5);
    });
    const x=toX(z.length);
    out+=line(x,chart.top,x,chart.bottom,C.muted,1.3,'3 4');
    for(const [key,col] of [['self',C.self],['load',C.load],['total',C.teal]])out+=dot(x,toY(z[key]),5,C.page,col,2.4);
    out+=hit('length-plot',box(chart.x-10,chart.top-10,chart.right-chart.x+20,chart.bottom-chart.top+43,'transparent','none',0));
    out+=box(670,87,185,264,'#eff4e9')+text(686,116,'L = '+z.length,22,C.ink,720,'start',true);
    [[tr('Wire self','导线自身'),C.self,z.self],[tr('Pin load','末端负载'),C.load,z.load],[tr('Total','总延迟'),C.teal,z.total]].forEach(([name,col,v],k)=>{
      const y=148+k*67;out+=line(687,y,709,y,col,3)+text(721,y+5,name,15,col,680)+text(686,y+35,fmt(v),24,C.ink,700,'start',true);
    });
    return out+tabs(m,l);
  }
  function draw(m,context={}){
    const {lang='en',lab=false}=context;
    if(m.view==='map')return mapView(m,lang,lab);
    if(m.view==='strip')return stripView(m,lang,lab);
    if(m.view==='ledger')return ledgerView(m,lang,lab,sentenceAt(m,context));
    return sweepView(m,lang);
  }

  // The scientist writes on the same coordinate plane as the instrument. Short
  // open marks leave the existing wire colours, touch targets and numbers visible.
  const pencil='#a35c14',paper='#fff7df',lead='#ffd77b';
  function ink(d,width=2.7){
    return path(d,paper,width+2.2)+path(d,pencil,width);
  }
  function loupe(x,y,r=12){
    const a=.7071*r;
    return ink('M'+(x-a)+' '+(y-a)+'a'+r+' '+r+' 0 1 1 0 '+(2*a),2.4)+
      path('M'+(x-a-1)+' '+(y-a-1)+'l-8 -8',pencil,2.8);
  }
  const underline=(x1,x2,y)=>ink('M'+x1+' '+(y-3)+'q'+(x2-x1)/2+' 4 '+(x2-x1)+' 0',2.8);
  function sentenceAt(m,context){
    if(Number.isInteger(context.sentenceIndex)&&context.sentenceIndex>=0)return context.sentenceIndex;
    const count=m.beat===3?6:5;
    return Math.min(count-1,Math.floor(clamp(context.progress??m.flow,0,1)*count));
  }
  function showWireTerm(m,s,lab){
    if(!lab&&m.beat===7)return s===3;
    if(!lab&&m.beat===8)return s<2;
    return m.term==='self';
  }
  function focusOutput(target,label,mark){
    return {label,svg:tag('g',{'data-focus':target,'pointer-events':'none',role:'img','aria-label':label},mark)};
  }
  function mapFocus(m,z,ctx,s,tr){
    const pins=nodes(m),sink=edges[m.edge][1],xy=plot(pins[sink]);
    const edgeName=m.edge+' · '+edges[m.edge].join(' → ');
    const edgeTrace=id=>{
      const pts=routePoints(m,id);
      return ink(pointsPath(pts.map(([x,y])=>[x+6,y-6])),2);
    };
    if(m.beat===11&&m.edge==='e1'){
      const validRates=m.r===1&&m.c===1&&z.pin===1.5;
      if(!validRates){
        return focusOutput('budget-rates',tr('Restore r = c = 1 and pin = 1.5','恢复 r = c = 1、引脚负载 = 1.5'),loupe(...xy,15));
      }
      if(!ctx.lab&&s<2){
        return focusOutput('budget-limit',tr('Delay budget · 20','延迟预算 · 20'),underline(581,710,319));
      }
      // One grid step of advice, preserving the choice between several valid positions.
      const result=fmt(z.total)+' / 20';
      if(z.length===5){
        const contour=[plot({x:10,y:4}),plot({x:7,y:1})];
        return focusOutput('budget-frontier',tr('On the contour · ','恰好在等长线上 · ')+result,
          edgeTrace('e1')+path(pointsPath(contour),pencil,2,'none','3 5')+loupe(...xy,14));
      }
      const direction=z.length>5?-1:1;
      const tip=xy[0]+direction*grid.dx;
      const arrow='M'+(xy[0]+direction*15)+' '+xy[1]+'H'+tip+'m'+(-direction*6)+' -4l'+(direction*6)+' 4 '+(-direction*6)+' 4';
      return focusOutput('budget-move',tr(direction<0?'One step closer · ':'Try one more step · ',direction<0?'向分叉点靠近一格 · ':'再向外试一格 · ')+result,
        ink(arrow,2.5)+loupe(...xy,12));
    }
    if(!ctx.lab&&m.beat===0){
      if(s===2)return focusOutput('common-fork',tr('Both routes start at S0','两条支线都从 S0 起算'),loupe(...plot(pins.S0)));
      return focusOutput('two-wires',tr('Two branches · 6 steps each','两条支线 · 各 6 格'),edgeTrace('e1')+edgeTrace('e2'));
    }
    if(!ctx.lab&&m.beat===1){
      if(s===0)return focusOutput('trunk',tr('Trace the trunk · D → S0','沿主干走 · D → S0'),edgeTrace('e0'));
      if(s===1||s===4)return focusOutput('near-end',tr('Start the clock at S0','在 S0 处开始计时'),loupe(...plot(pins.S0)));
      if(s===2)return focusOutput('two-branches',tr('S0 feeds S1 and S2','S0 分别连向 S1、S2'),edgeTrace('e1')+edgeTrace('e2'));
      return focusOutput('lower-branch',tr('Isolate e1 · S0 → S1','单独看 e1 · S0 → S1'),edgeTrace('e1'));
    }
    const sum=z.dx+' + '+z.dy+' = '+z.length;
    if(!ctx.lab&&m.beat===2&&s>=3){
      const pts=routePoints(m,m.edge,true);
      return focusOutput('elbow',tr('Same length · ','换一种走法，仍是 ')+sum,ink(pointsPath(pts.map(([x,y])=>[x+5,y-5])),2));
    }
    return focusOutput('route-length',ctx.lab?edgeName+' · L = '+z.length:tr('Count both legs · ','横纵两段相加 · ')+sum,
      edgeTrace(m.edge)+(ctx.lab?loupe(...xy,13):''));
  }
  function stripFocus(m,z,ctx,s,tr){
    const span=(strip.right-strip.left)/z.length;
    const tile=clamp(Math.floor(m.flow*z.length),0,z.length-1),mid=strip.left+(tile+.5)*span;
    const totals='R = '+fmt(z.rWire)+' · C = '+fmt(z.cWire);
    if(!ctx.lab&&m.beat===3){
      if(s===2)return focusOutput('series-resistor',tr('Series resistance · tile ','串联电阻 · 第 ')+(tile+1)+tr('',' 格'),
        loupe(mid,strip.wireY,13));
      if(s===3)return focusOutput('shunt-capacitor',tr('Capacitance to surroundings','导线与周围之间的电容'),loupe(mid,149,14));
      const left=strip.left+tile*span+4,right=strip.left+(tile+1)*span-4;
      return focusOutput('one-tile',tr('One tile adds r and c','每格各添一份 r 和 c'),ink('M'+left+' 88v-8H'+right+'v8',2.5));
    }
    const control=ctx.controlKey;
    if((ctx.lab&&control==='r')||(!ctx.lab&&m.beat===5&&s!==2)){
      return focusOutput('wire-resistance','R = '+z.length+' × '+fmt(m.r)+' = '+fmt(z.rWire),underline(38,240,353));
    }
    if(ctx.lab&&['c','pin'].includes(control)){
      return focusOutput('wire-capacitance',control==='pin'?tr('Wire C stays ','导线自身 C 保持 ')+fmt(z.cWire):
        'C = '+z.length+' × '+fmt(m.c)+' = '+fmt(z.cWire),underline(473,679,353));
    }
    return focusOutput('wire-totals',totals,underline(38,240,353)+underline(473,679,353));
  }
  function ledgerFocus(m,z,ctx,s,tr){
    const chargingPath=end=>ink('M119 87v-8H'+end+'v16',2)+loupe(end,126,12);
    const total=fmt(z.self)+' + '+fmt(z.load)+' = '+fmt(z.total);
    if(!ctx.lab&&m.beat===6&&s<=2){
      const far=s===2;
      return focusOutput(far?'far-cap':'near-cap',far?tr('Far capacitor · most of R','远端电容 · 流经大部分电阻'):tr('Near capacitor · little R','近端电容 · 流经少量电阻'),
        chargingPath(far?573:188));
    }
    if(!ctx.lab&&m.beat===8&&s>=3){
      const first=fmt(metrics(m,'e1').total),second=fmt(metrics(m,'e2').total);
      return focusOutput('compare-receivers',tr('S1 vs. S2 · ','比较 S1 和 S2 · ')+first+' / '+second,
        underline(470,558,458)+underline(754,842,458));
    }
    if(!ctx.lab&&((m.beat===12&&s>=2)||(m.beat===7&&s===4))){
      return focusOutput('one-edge-total',tr('Single-edge estimate · ','单边延迟估算 · ')+total,underline(656,862,392));
    }
    if(!showWireTerm(m,s,ctx.lab)){
      return focusOutput('terminal-cap',tr('Pin load · ','末端负载项 · ')+fmt(z.rWire)+' × '+fmt(z.pin)+' = '+fmt(z.load),
        chargingPath(690));
    }
    return focusOutput('half-wire',tr('Wire self · ','导线自身项 · ')+fmt(z.rWire)+' × '+fmt(z.cWire)+' / 2 = '+fmt(z.self),
      underline(36,217,314));
  }
  function sweepFocus(m,z,ctx,s,tr){
    const {toX,toY}=sweepAxes(m);
    let key='self';
    if(ctx.lab)key=ctx.controlKey==='pin'?'load':'self';
    else if(m.beat===9)key=s===4?'load':'self';
    else key=s===3?'self':'total';
    const title=key==='load'?tr('Pin load','末端负载项'):key==='self'?tr('Wire self','导线自身项'):tr('Total delay','总延迟');
    const value=z[key],reference=metrics(m,m.edge,4)[key];
    const label=ctx.lab?title+' · L = '+z.length+' → '+fmt(value):
      title+' · '+(z.length===4?fmt(value):fmt(reference)+' → '+fmt(value));
    const x=toX(z.length),y=toY(value);
    let mark=loupe(x,y,9);
    if(!ctx.lab&&z.length>4){
      const x0=toX(4),y0=toY(reference);
      mark=dot(x0,y0,4,lead,pencil,1.8)+mark;
    }
    return focusOutput('curve-'+key,label,mark);
  }
  function focus(m,context={}){
    const tr=(en,zh)=>choose(context.lang,en,zh);
    const byView={map:mapFocus,strip:stripFocus,ledger:ledgerFocus,sweep:sweepFocus};
    return byView[m.view](m,metrics(m),context,sentenceAt(m,context),tr);
  }

  // An instructor can pencil a counterfactual onto the live diagram. Derive
  // the second reading from a copy; the learner's measured state stays intact.
  function demonstrate(m,{lang='en'}={}){
    const z=metrics(m),tr=(en,zh)=>choose(lang,en,zh);
    const ghost=d=>path(d,paper,5,'none','6 5')+path(d,pencil,2.7,'none','6 5');
    const demo=(target,label,description,marks)=>({
      label,text:description,
      svg:tag('g',{'data-demonstration':target,'pointer-events':'none',role:'img','aria-label':label},marks)
    });
    const inset=(x,y,first,second)=>tag('rect',{x,y,width:138,height:55,rx:7,
      fill:paper,stroke:pencil,'stroke-width':1.6,'stroke-dasharray':'5 4'})+
      text(x+10,y+20,first,15,pencil,630,'start',true)+text(x+10,y+43,second,18,C.ink,710,'start',true);

    if(m.view==='map'){
      if(m.edge==='e0')return null; // The fixed straight trunk has no second shortest elbow.
      if(m.edge==='e2'){
        return demo('same-elbow',tr('Try the other elbow','换一个直角走法'),
          tr('Follow my dashed route to S2. Both paths use ','沿虚线走向 S2。两条路线都经过 ')+z.length+
          tr(' steps, so each gives delay ',' 格，算出的延迟都是 ')+fmt(z.total)+tr('.','。'),
          ghost(pointsPath(routePoints(m,'e2',true))));
      }
      const boundary=m.beat===11&&m.r===1&&m.c===1&&z.pin===1.5&&z.length===5;
      let dx,dy;
      if(boundary){
        // Move diagonally: one more horizontal step offsets one fewer vertical step.
        dx=dy=m.y<4?1:-1;
      }else if((m.beat===11&&z.total>20)||z.length===9){
        dx=m.x>6?-1:0;dy=dx===0&&m.y<4?1:0;
      }else{
        dx=m.x<11?1:0;dy=dx===0&&m.y>1?-1:0;
      }
      if(dx===0&&dy===0)return null;
      const next={...m,x:m.x+dx,y:m.y+dy},after=metrics(next);
      const [x,y]=plot(nodes(next).S1);
      const pin=tag('rect',{x:x-8,y:y-8,width:16,height:16,rx:3,fill:paper,stroke:pencil,
        'stroke-width':2.4,'stroke-dasharray':'4 2'})+text(x,y+4,'′',16,pencil,700,'middle',true);
      const oldPin='S1 ('+m.x+', '+m.y+')',newPin='S1′ ('+next.x+', '+next.y+')';
      const direction=after.length<z.length?tr('One step closer','向分叉点靠近一格'):tr('One step farther','远离分叉点一格');
      const label=boundary?tr('A second passing position','另一个满足预算的位置'):direction;
      const explanation=boundary?
        tr(oldPin+' and '+newPin+' both use five steps. One horizontal step trades for one vertical step, so both delays equal 20.',
          oldPin+' 和 '+newPin+' 距分叉点都为五格。横向和纵向格数一增一减，两处的延迟都是 20。'):
        tr('At '+newPin+', the length would change from '+z.length+' to '+after.length+'. With the same wire material and pin load, delay would change from '+fmt(z.total)+' to '+fmt(after.total)+'.',
          '如将接收端移到 '+newPin+'，线长会从 '+z.length+' 格变到 '+after.length+' 格。保持导线材料和引脚负载相同，延迟会从 '+fmt(z.total)+' 变到 '+fmt(after.total)+'。');
      return demo('move-sink',label,explanation,ghost(pointsPath(routePoints(next,'e1')))+pin);
    }
    if(m.view==='strip'){
      const alternative=change(m,'r',m.r+(m.r<2?.25:-.25));
      const rate=alternative.r,after=metrics(alternative);
      return demo('material-only',tr('Change r alone','只改每格电阻'),
        tr('Keep all '+z.length+' tiles. With r changing from '+fmt(m.r)+' to '+fmt(rate)+', total R changes from '+fmt(z.rWire)+' to '+fmt(after.rWire)+' while wire C stays at '+fmt(z.cWire)+'.',
          '线长保持 '+z.length+' 格。每格电阻从 '+fmt(m.r)+' 变到 '+fmt(rate)+' 时，总电阻从 '+fmt(z.rWire)+' 变到 '+fmt(after.rWire)+'，导线总电容仍为 '+fmt(z.cWire)+'。'),
        inset(294,302,'r′ = '+fmt(rate),'R′ = '+fmt(after.rWire))+underline(473,679,353));
    }
    if(m.view==='ledger'){
      const pin=round(z.pin+(z.pin<=2.5?.5:-.5),1),after=metrics(change(m,'pin',pin));
      return demo('load-only',tr('Change the receiving pin','只换末端负载'),
        tr('Change only the terminal capacitance from '+fmt(z.pin)+' to '+fmt(pin)+'. The pin term changes from '+fmt(z.load)+' to '+fmt(after.load)+', while the wire still contributes '+fmt(z.self)+'.',
          '只把末端电容从 '+fmt(z.pin)+' 变到 '+fmt(pin)+'。负载项从 '+fmt(z.load)+' 变为 '+fmt(after.load)+'，导线自身项仍为 '+fmt(z.self)+'。'),
        loupe(690,125,13)+inset(730,244,'Cpin′ = '+fmt(pin),'t′ = '+fmt(after.load)));
    }
    const {toX,toY}=sweepAxes(m),length=z.length===9?8:z.length+1;
    const after=metrics(m,m.edge,length),samples=Array.from({length:9},(_,k)=>{
      const l=z.length+(length-z.length)*k/8;
      return [toX(l),toY(metrics(m,m.edge,l).self)];
    });
    return demo('predict-length',tr('Predict L = ','预测 L = ')+length,
      tr('Keep the pin load at '+fmt(z.pin)+' and try a '+length+'-step wire. The dashed point puts wire self at '+fmt(after.self)+' (now '+fmt(z.self)+') and total delay at '+fmt(after.total)+' (now '+fmt(z.total)+').',
        '固定末端负载 '+fmt(z.pin)+'，试一条 '+length+' 格长的线。虚线点处的导线自身项为 '+fmt(after.self)+'（当前 '+fmt(z.self)+'），总延迟为 '+fmt(after.total)+'（当前 '+fmt(z.total)+'）。'),
      ghost(pointsPath(samples))+tag('circle',{cx:toX(length),cy:toY(after.self),r:8,
        fill:paper,stroke:pencil,'stroke-width':2.5,'stroke-dasharray':'4 3'}));
  }
  const quiz=[
    {q:bi('S0 is at (5, 4) and S1 is at (9, 2). What length enters the model?','S0 位于 (5, 4)，S1 位于 (9, 2)。模型中的线长是多少？'),options:[bi('4 grid units','4 格'),bi('6 grid units','6 格'),bi('The diagonal distance','两个引脚的直线距离')],answer:1,why:bi('The horizontal difference is 4 and the vertical difference is 2. A shortest rectilinear route uses 6 grid units.','横向差 4 格，纵向差 2 格，最短直角走线共 6 格。')},
    {q:bi('A wire is 6 units long. The per-unit R and C are 2 and 0.5. Which totals follow?','一根导线长 6 格，每格电阻为 2、电容为 0.5。总量分别是多少？'),options:[bi('R = 2, C = 0.5','R = 2，C = 0.5'),bi('R = 3, C = 12','R = 3，C = 12'),bi('R = 12, C = 3','R = 12，C = 3')],answer:2,why:bi('Each rate is multiplied by length. Resistance gives 6 × 2 = 12 and wire capacitance gives 6 × 0.5 = 3.','分别将单位参数乘以线长。电阻为 6 × 2 = 12，导线电容为 6 × 0.5 = 3。')},
    {q:bi('Two unit-rate wires both have length 6. Why does the one with load 1.5 take longer than the one with load 1.2?','两根线皆长 6 格，单位参数均为 1。为何接负载 1.5 的导线比接负载 1.2 的更慢？'),options:[bi('Its pin term is larger by 1.8','它的末端负载项多出 1.8'),bi('Its wire self term is larger by 1.8','它的导线自身项多出 1.8'),bi('Its wire has additional grid steps','它的导线多走了几格')],answer:0,why:bi('The wire terms are equal. The extra pin capacitance contributes 6 × (1.5 − 1.2) = 1.8 normalized delay units.','两条导线的自身延迟相同。额外的末端电容贡献了 6 × (1.5 − 1.2) = 1.8 个归一化延迟单位。')}
  ];
  const repo='https://github.com/yongfu-li/eda-learning/';
  window.LESSON={
    castSource:'./cast.js',
    id:'buffer02',title:bi('Wire resistance and capacitance','导线电阻与电容'),series:bi('Buffer insertion / Lesson 02','缓冲器插入 / 第 02 节'),
    subtitle:bi('Two equal-length branches reach different receivers. Trace the routes and find which part of the delay changes.','追踪两条等长支线，看看接收端的差异究竟改变了哪一项延迟。'),
    modelNote:bi('The course uses shortest Manhattan routes and normalized per-unit wire properties. Each estimate starts at the selected edge entrance and includes that edge’s wire capacitance and selected terminal load. Total tree delay requires upstream resistance and downstream loading.','课程采用最短曼哈顿走线及归一化的单位长度参数。这里从选中边的近端起算，计入本边导线电容与所选末端负载。求整棵网络的时序还要考虑上游电阻和下游负载。'),
    cues:window.LESSON_CUES,initial,draw,change,controls,pointer,feedback,quiz,
    challenge:{
      startCue:11,startProgress:0,
      prompt:bi('Use edge e1, unit wire rates and S1 load 1.5. Place S1 as far from S0 as possible within a delay budget of 20. Distance is measured in grid steps.','选择 e1，将每格电阻、电容设为 1，S1 负载设为 1.5。在延迟不超过 20 的前提下，把 S1 放到离 S0 尽可能远的位置，距离按走线格数衡量。'),
      test:m=>m.edge==='e1'&&m.r===1&&m.c===1&&m.loads.e1===1.5&&metrics(m).length===5&&metrics(m).total<=20,
      why:bi('Length 5 gives 12.5 + 7.5 = 20. At length 6 the delay is 27 and it grows beyond that, so every permitted position at length 5 is a valid solution.','长度 5 时，延迟为 12.5 + 7.5 = 20。长度增至 6 时延迟为 27，再加长还会继续增大，因此所有距离为 5 的可用位置都是可行解。')
    },
    sources:[
      {label:bi('Teacher’s Lab 02 · Wire RC','教师实验 02 · 导线 RC'),url:'https://yongfu-li.github.io/eda-learning/courses/learn_buffering/labs/wire-rc/index.html'},
      {label:bi('Lectures, exercises and input net','原始讲义、习题与输入网络'),url:repo+'tree/'+manifestCommit+'/courses/learn_buffering/module01-01-wire-rc'},
      {label:bi('Reference wire and Elmore functions','课程导线与埃尔莫计算实现'),url:repo+'blob/'+manifestCommit+'/platform/assets/buffering-core.js'},
      {label:bi('Interaction inspiration · FanqinZeng’s congestion contribution inspector','交互启发 · FanqinZeng 的拥塞贡献检查实验'),url:'https://fanqinzeng.github.io/eda-congestion-lesson05/?lang=en'}
    ],
    metrics,focus,demonstrate
  };
})();

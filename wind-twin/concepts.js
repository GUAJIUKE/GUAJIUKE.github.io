// Geometry is in millimetres. The same cassette drives the turbine and the detail viewer.
export const unit={id:'z8',name:'FKS · Z8',description:'润滑油先经翅片风冷，再进入短流程芯体。高温联动时，冷媒在隔壁另一侧吸热，上行至冷凝排后回罐。',check:'并联分配、金属隔壁、冷凝排风量及板下回液压差。'};
export const mm=.00014935071232709033, yRoof=21.253, yInside=21.103;
export const world=([x,y,z],base=yRoof)=>[.261+x*mm,base+y*mm,.027+z*mm];
export const ports={hot:[-392,-26,236],oil:[-204,-26,236],feed:[-342,-26,-240],return:[100,-26,240]};
export const ends=base=>Object.values(ports).map(p=>world(p,base));
export const centers=[-218,218].map(x=>world([x,0,0])[0]);
export const colors={hot:0xe98a35,oil:0xf1c66d,feed:0x368cee,gas:0xb28ae4,return:0x2eb6af,air:0xb1e0ff};
export function assembly(draw){
  const edge=0x94a7a9,silver=0xc8d4d2,steel=0x485f69,seal=0x21353c,brass=0xd89954,fin=0x738e95;
  draw('frame',({box,cyl})=>{
    for(const z of [-290,290])for(const y of [10,430])box([0,y,z],[900,20,20],edge);
    for(const x of [-440,440]){
      for(const y of [10,430])box([x,y,0],[20,20,560],edge);
      for(const z of [-290,290]){
        box([x,220,z],[20,400,20],steel);
        for(const y of [32,408])cyl([x,y,z],[x,y,z+Math.sign(z)*11],6,silver,6);
      }
    }
    for(const z of [-174,174])box([0,14,z],[860,22,22],steel);
    for(const x of [-360,360])for(const z of [-174,174])box([x,32,z],[52,14,22],seal);
    for(const p of Object.values(ports)){
      const [x,,z]=p;cyl([x,-10,z],[x,11,z],z===236?44:26,brass,6);
      cyl([x,-18,z],[x,-10,z],z===236?40:22,edge);
    }
  });
  draw('case',({box,cyl})=>{
    for(const side of [-1,1]){
      const x=side*215;
      box([x,220,292],[426,396,8],silver);
      box([side*444,220,0],[8,398,556],edge);
      for(const y of [68,88,108,322,342,362])box([x,y,297],[318,7,5],steel);
      for(const dx of [-188,188])for(const y of [44,396])cyl([x+dx,y,296],[x+dx,y,300],5,steel,6);
      box([x,210,298],[112,13,4],seal);
    }
    for(const y of [102,400])box([0,y,-290],[860,y===102?164:40,8],edge);
    for(let y=207;y<380;y+=26)box([0,y,-281],[858,5,30],steel);
  });
  draw('matrix',({box})=>{
    for(const x of [-320,-192,-64,64,192,320])for(const z of [-80,0,80]){
      box([x,108,z],[120,48,72],steel);
      for(const y of [86,130])box([x,y,z],[124,4,76],silver);
      if(z===80)for(let n=-7;n<=7;n++)box([x+n*8,108,117],[3,34,2],edge);
    }
    for(const x of [-395,395])box([x,107,0],[12,128,244],edge);
  });
  draw('headers',({box,flow})=>{
    // Paired end distributors are envelopes. Selective termination at each pore still requires design.
    for(const [y,k] of [[50,'oil'],[68,'feed'],[148,'gas'],[166,'hot']]){
      box([0,y,0],[782,17,244],colors[k]);
      for(const z of [-134,134])box([0,y,z],[788,12,17],colors[k]);
    }
    for(const x of [-320,-192,-64,64,192,320]){
      flow([[-36,166,144],[x,166,144],[x,166,-94]],'hot',5,true);
      flow([[x,50,-94],[x,50,145],[-204,50,145]],'oil',5,true);
      for(const z of [-80,0,80]){
        flow([[x,166,z+12],[x,50,z+12]],'oil',5,true);
        flow([[x,68,z-12],[x,148,z-12]],'feed',5,true);
      }
      flow([[-342,68,-144],[x,68,-144],[x,68,94]],'feed',5,true);
      flow([[x,148,94],[x,148,-144],[380,148,-144]],'gas',5,true);
    }
  });
  for(const sign of [-1,1]){
    const air=sign<0, x=sign*218;
    draw(air?'air':'bank',({box,cyl,flow})=>{
      for(const dx of [-178,178]){
        const x1=x+dx;
        cyl([x1,228,-161],[x1,228,161],19,colors[air?'hot':dx>0?'gas':'return'],24);
        for(const z of [-162,162])cyl([x1,228,z-4],[x1,228,z+4],22,edge);
      }
      flow([[x+178*sign,228,air?161:-161],[x+178*sign,228,air?-144:144]],air?'hot':'gas',7,true);
      flow([[x-178*sign,228,-144],[x-178*sign,228,161]],air?'hot':'return',7,true);
      for(let i=0;i<10;i++){
        const z=-144+i*32;
        flow([[x+178*sign,228,z],[x-178*sign,228,z]],air?'hot':'return',8);
      }
      for(let i=0;i<39;i++)box([x-152+i*8,244,0],[1.5,76,323],fin);
      for(const j of [-110,110])box([x,283,j],[324,3,7],edge);
      for(const z of [-166,166])box([x,245,z],[366,84,4],edge);
      for(const dx of [-160,160])box([x+dx,245,0],[4,84,336],edge);
    });
  }
  draw('links',({flow})=>{
    flow([ports.hot,[-392,228,236],[-396,228,161]],'hot',32);
    flow([[-40,228,161],[-40,228,218],[-36,166,218],[-36,166,144]],'hot',26);
    flow([[-204,50,145],[-204,50,236],ports.oil],'oil',30);
    flow([ports.feed,[-342,68,-240],[-342,68,-144]],'feed',16.8);
    flow([[380,148,-144],[380,148,-229],[396,228,-229],[396,228,-161]],'gas',20);
    flow([[40,228,161],[40,228,240],[100,228,240],ports.return],'return',16.8);
  });
}

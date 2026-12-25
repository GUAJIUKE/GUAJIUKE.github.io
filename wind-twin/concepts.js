// Concept models use milliscene units around a common set of roof couplings.
// The cold and hot circuits share a frame, never a pressure passage.
export const concepts = [
  ['split','左右并列','左侧油氟板换带风冷翅片，右侧独立冷凝排，中间留隔热缝。两侧可分别更换。','核对两段面积分配和跨接管振动。'],
  ['layers','交替层叠','油板和蒸发板逐层交替，背面冷凝排独立进风。四根集管分别汇流。','检查板间串漏、分配均匀性和冷油压降。'],
  ['flat','嵌入扁管','扁管插入油芯的干式槽，端部汇流。冷凝排沿后侧布置，前侧可抽管。','验证接触热阻、抽管净空和振动磨损。'],
  ['staged','分段复合','左侧翅片风冷，右侧蒸发补冷。下层背部风机抽风，上层独立冷凝排向上排热。','核对层间热回流、油压降和拆装高度。'],
  ['vee','V 形双翼','中间为油氟芯体，工质分流至左右两块斜置冷凝排。中部上排风。','验证两翼分流、积液和侧风敏感性。'],
  ['ring','环形围芯','中央油氟筒外绕独立冷凝环，留出环形风道，单风机向上抽风。','核对环向压降、清灰空间和中心热回传。'],
  ['drawer','双抽屉换芯','贯通油板固定，两只蒸发盒从前侧抽出。盒底隔板向两侧引漏，背部冷凝排共用。','停机隔离后换芯，验证复装接触热阻和导漏可辨性。'],
].map(([id,name,description,check],i)=>({id,name,description,check,no:String(i+1).padStart(2,'0')}));

const P = ([x,y,z]) => [.167+x/1000,21.267+y/1000,.027+z/1000];
const palette = {oil:0xffcf70,water:0x4cf7ff,gas:0xe3bdff};
export function buildConcepts(api) {
  const {THREE,batch,route,material,evaporator,condenser,pipes,makeFan,fans,running,stream} = api;
  const iron=material(0x485d65,.36), rim=material(0xdce6e3,.41), fin=material(0x799aa6,.43),
    copper=material(0xc57230,.4), oil=material(0xea963a,.3), cold=material(0x168fa5,.32),
    cyan=material(0x40cbcc,.3), violet=material(0x9560c4,.29), rubber=material(0x26373d),
    gold=material(0xe7c15c,.45), ceramic=material(0xe2d5b5,.16);
  const menus=[];let drawer;
  // Conversion happens before batching. All paths, highlights and drawings use the same coordinates.
  for(const {id} of concepts) {
    if(api.only && api.only!==id)continue;
    const groups = [];
    const branch = (base,part)=>{
      const root=new THREE.Group();root.name=id+'-'+part;groups.push(root);base.add(root);return root;
    };
    const core=branch(evaporator.root,'oil-evap'), bank=branch(condenser.root,'condensing'),
      link=branch(pipes,'connections'), lid=branch(condenser.housing,'fan-deck');
    menus.push([id,groups]);
    function draw(root,fn) {
      // Detail views consume the same component dimensions before material batching.
      if(api.detail) return fn(api.detail(root===lid?'lid':root===bank?'bank':root===link?'links':'core'));
      batch(root,({box,cylinder,tube,add})=>{
        const b=(x,y,z,w,h,d,m,rz=0,ry=0)=>add(new THREE.BoxGeometry(w/1000,h/1000,d/1000)
          .rotateZ(rz).rotateY(ry).translate(...P([x,y,z])),m);
        const c=(a,e,r,m,n=16,open=false)=>cylinder(P(a),P(e),r/1000,m,n,open);
        const line=(pts,r,m)=>tube(route(pts.map(P),.008),r/1000,m);
        const torus=(x,y,z,r,t,m)=>add(new THREE.TorusGeometry(r/1000,t/1000,6,64).rotateX(Math.PI/2).translate(...P([x,y,z])),m);
        const flow=(pts,kind,r=4,trace=false)=>{
          api.record?.(pts,kind,r,trace,root===bank?'bank':root===link?'links':'core');
          const path=route(pts.filter((p,i)=> !i || p.some((v,j)=>v!==pts[i-1][j])).map(P),.008);
          const m=kind==='gas'?violet:kind==='oil'?oil:cold;
          if(!trace)tube(path,r/1000,m);
          running.push({path,color:palette[kind],length:path.getLength(),radius:r/1000,auxiliary:kind!=='oil',id});
        };
        fn({b,c,line,torus,flow});
      });
    }
    const circular=id==='ring', wing=id==='vee', split=id==='split', staged=id==='staged';
    const top=staged?163:wing?162:circular?140:126;
    const rotors=circular?[[200,1.21]]:wing?[[200,1.13]]:[[104,.96],[296,.96]];
    draw(lid,({b,c,torus})=>{
      if(!circular){
        for(const z of [-106,106]) {
          for(const y of [6,top]) b(200,y,z,404,8,13,rim);
          for(const x of [3,397]) b(x,top/2,z,7,top,8,rim);
          for(let i=15;i<top-4;i+=10)b(200,i,z,390,3.8,7,fin);
        }

        for(const x of [4,396])b(x,top,0,9,8,206,rim);
        if(rotors.length===2)b(200,top,0,18,7,208,rim);
      }else{
        for(let t=0;t<Math.PI*2-.05;t+=Math.PI/8)c([200+109*Math.cos(t),2,109*Math.sin(t)],[200+109*Math.cos(t),top,109*Math.sin(t)],2,iron);
        for(const y of [4,top])torus(200,y,0,109,4,rim);
      }
      for(const [x,k] of rotors){
        const r=82*k;
        c([x,top-17,0],[x,top,0],r+2,iron,48,true);
        for(let s=23;s<r;s+=17)torus(x,top+2,0,s,1.4,iron);
        torus(x,top,0,r+2,3,rim);
        b(x,top+1,0,2*r,3,3,iron); b(x,top+1,0,3,3,2*r,iron);
      }
    });
    for(const [x,k] of rotors){
      const fan=makeFan(lid,.167+x/1000,21.267+(top-10)/1000,k);
      fan.userData.condensingOnly=staged||(split&&x>200);
      fans.push(fan);
      stream(.167+x/1000,.026,21.267+(top+17)/1000,21.267+(top+88)/1000,fan.userData.condensingOnly,id);
    }

    // A separate draw-through fan bank serves the staged oil fins.
    if(staged){
      for(const x of [69,200,331]){
        const mount=new THREE.Group();
        mount.position.set(.167+x/1000,21.305,-.063);
        mount.rotation.x=-Math.PI/2;
        lid.add(mount);
        const fan=makeFan(mount,0,0,.37);fan.position.z=0;fans.push(fan);
        draw(lid,({c})=>c([x,38,-80],[x,38,-100],32,iron,32,true));
        stream(.167+x/1000,.181,21.305,21.305,false,id,true);
      }
    }
    // Fin pack with separate hot and liquid headers. End positions are also
    // the endpoints of the inlet and drain pipes in the network below.
    function pack({b,c,flow},x1,x2,lo,hi,z,d,reverse=false){
      let start=reverse?x2:x1, end=reverse?x1:x2;
      for(let x=x1+12;x<x2-8;x+=6)b(x,(lo+hi)/2,z,1.55,hi-lo,d,fin);
      for(const y of [lo,hi])for(const side of [-1,1])b((x1+x2)/2,y,z+side*d/2,x2-x1,3,5,iron);
      for(const x of [start,end])c([x,lo,z],[x,hi,z],7,x===start?violet:cold);
      for(let i=0;i<4;i++){
        let y=lo+6+(hi-lo-12)*i/3;
        for(const s of [-1,1]){
          let zz=z+s*(d/2-5);
          lineTurn([start,y,z],[start,y,zz],[end,y,zz],[end,y,z]);
        }
      }
      function lineTurn(a,b1,b2,e){
        c(a,b1,2.6,copper);c(b1,b2,2.6,copper);c(b2,e,2.6,copper);
      }
      flow([[start,hi,z],[start,hi-6,z],[start,hi-6,z+d/2-5],[end,hi-6,z+d/2-5],[end,hi-6,z],[end,lo,z]],'gas',3,true);
    }
    // Hydraulic boundaries common to the seven modules.
    let oilIn,oilOut,feed,exit,entry,drain;
    const hot=[41,-5,88],back=[141,-5,88],supply=[79,8,-121],ret=[320,8,89];
    const standardRear=['layers','flat','drawer'].includes(id);
    if(standardRear){
      entry=[26,88,-63];drain=[376,12,-63];
      draw(bank,a=>{pack(a,26,376,12,88,-63,55);a.b(201,44,-27,354,72,4,ceramic);});
    }
    if(split || id==='layers'){
      const right=split?171:359,L=split?24:38,F=split?65:88,B=split?-62:0,
        height=split?7:9, pitch=split?10:9;
      oilIn=[L,15,F];oilOut=[right,15,F];feed=[L,15+pitch,B];exit=[right,15+pitch*(height-2),B];
      draw(core,({b,c,flow})=>{
        for(let i=0;i<height;i++){
          const y=15+i*pitch,liquid=i%2;
          b((L+right)/2,y,(F+B)/2,right-L-4,6,F-B-2,liquid?cold:oil);
          if(i<height-1)b((L+right)/2,y+pitch/2,(F+B)/2,right-L,2,F-B,ceramic);
          for(const x of [L,right])c([x,y,liquid?B:F],[x+(x===L?11:-11),y,liquid?B+9:F-9],3.2,liquid?cyan:copper);
        }
        for(const x of [L,right]){
          c([x,14,F],[x,16+(height-1)*pitch,F],7,copper);
          c([x,15+pitch,B],[x,15+(height-2)*pitch,B],6,x===L?cold:violet);
        }
        // Dry fins on the oil end plate carry the base air duty with the pump stopped.
        for(let x=L+10;x<right-6;x+=6)b(x,18+(height-1)*pitch+(split?10:4),(B+F)/2,1.6,split?20:8,F-B-2,fin);
        flow([oilIn,[L,15+pitch*2,F],[right,15+pitch*2,F],oilOut],'oil',4,true);
        flow([feed,[L,15+3*pitch,B],[L,15+3*pitch,F],[right,15+3*pitch,F],[right,15+3*pitch,B],exit],'water',3.3,true);
      });
      if(split){
        entry=[221,88,0];drain=[379,12,0];
        draw(bank,a=>{pack(a,221,379,12,88,0,155);a.b(196,45,43,4,90,99,ceramic);a.b(196,45,-76,4,90,42,ceramic);});
      }
    }
    if(id==='flat'){
      oilIn=[28,24,36];oilOut=[372,24,36];feed=[60,33,91];exit=[340,75,91];
      draw(core,({b,c,flow})=>{
        for(const x of [28,372])b(x,50,36,20,80,88,copper);
        for(const y of [16,44,72]){
          b(200,y,-10,324,13,4,oil);
          for(let x=74;x<340;x+=28)b(x,y,37,9,13,90,oil);
          for(const x of [44,356])b(x,y,37,12,13,90,oil);
        }
        for(let x=60;x<=340;x+=28){
          b(x,54,37,19,74,90,ceramic);
          b(x,54,42,12,69,96,cold);
          for(const y of [33,75])c([x,y,78],[x,y,91],4,cyan);
          b(x,89,43,9,4,96,cyan);
          if(x<340)for(const dx of [11,15])b(x+dx,84,36,1.5,12,85,fin);
        }
        for(const y of [33,75])c([60,y,91],[340,y,91],5,y<50?cold:violet);
        flow([feed,[172,33,91],[172,33,3],[172,75,3],[172,75,91],exit],'water',4,true);
        flow([oilIn,[28,44,36],[28,44,-10],[372,44,-10],[372,44,36],oilOut],'oil',4,true);
      });
    }
    if(staged){
      oilIn=[25,29,55];oilOut=[373,29,55];feed=[193,61,-51];exit=[373,61,10];
      entry=[373,129,10];drain=[25,93,10];
      draw(core,({b,c,flow})=>{
        b(199,28,0,350,24,130,copper);
        for(let i=0;i<5;i++)b(199,37,-48+24*i,345,8,14,oil);
        for(let x=36;x<176;x+=6)b(x,55,0,2,35,124,fin);
        b(274,43,0,177,4,131,ceramic);b(274,51,0,177,11,131,cold);
        for(let i=0;i<8;i++)b(280,59,-51+i*15,180,5,8,cyan);
        c([193,61,-51],[193,61,56],6,cold);c([373,61,-51],[373,61,56],6,violet);
        b(274,44,66,177,4,3,gold);
        flow([oilIn,[25,29,0],[373,29,0],oilOut],'oil',5,true);
        flow([feed,[193,61,54],[373,61,54],exit],'water',4,true);
      });
      draw(bank,a=>{
        pack(a,25,373,93,129,10,140,true);
        a.b(200,80,-26,380,4,47,iron);
        a.b(200,80,50,380,4,54,iron);
        a.b(198,80,10,318,4,26,iron);
      });
    }
    if(wing){
      oilIn=[151,19,66];oilOut=[249,19,66];feed=[154,35,-61];exit=[200,88,0];
      draw(core,({b,c,flow})=>{
        for(let i=0;i<6;i++)b(200,19+10*i,0,100,8,128,i%2?cold:oil);
        for(const x of [151,249])c([x,19,66],[x,65,66],6,copper);
        for(const x of [154,246])c([x,29,-61],[x,69,-61],6,cold);
        b(200,76,0,109,4,136,ceramic);
        for(const x of [145,255])for(let z=-60;z<=60;z+=6)b(x,44,z,12,60,1.5,fin); c([200,76,0],[200,88,0],6,violet);
        flow([feed,[154,69,-61],[246,69,-61]],'water',4,true);
        flow([[246,69,-61],[246,88,-61],[200,88,-61],exit],'gas',5);
        flow([oilIn,[151,59,66],[249,59,66],oilOut],'oil',4,true);
      });
      draw(bank,({b,c,flow})=>{
        for(const sign of [-1,1]){
          const toe=200+sign*83,tip=200+sign*180;
          const angle=sign*Math.atan2(108,97);
          for(let z=-84;z<=84;z+=5)b((toe+tip)/2,72,z,145,26,1.8,fin,angle);
          for(const z of [-87,87])b((toe+tip)/2,72,z,145,29,4,iron,angle);
          for(const z of [-78,-53,-26,0,26,53,78])c([toe,18,z],[tip,126,z],3.4,copper);
          c([toe,18,-88],[toe,18,88],7,cold);c([tip,126,-88],[tip,126,88],8,violet);
          flow([exit,[200,126,0],[tip,126,0]],'gas',5);
          flow([[tip,126,0],[tip,126,78],[toe,18,78],[toe,18,83]],'gas',4,true);
          flow([[toe,18,83],[toe,9,95]],'water',4);
        }
      });
    }
    if(wing)draw(link,({flow})=>flow([[117,9,95],[283,9,95],[320,9,95],ret],'water',4));
    if(circular){
      oilIn=[175,9,30];oilOut=[225,9,30];feed=[158,11,0];exit=[242,101,0];
      entry=[290,101,0];drain=[290,17,0];
      draw(core,({b,c,line,flow,torus})=>{
        c([200,10,0],[200,99,0],39,copper,56);
        for(let a=0;a<36;a++){const t=a*Math.PI/18;b(200+51*Math.cos(t),56,51*Math.sin(t),10,87,1.5,fin,0,-t);}
        for(const y of [13,96])torus(200,y,0,40,3.5,ceramic);
        const helix=[];
        for(let j=0;j<=132;j++){
          const t=Math.PI+11*Math.PI*j/132;
          helix.push([200+42*Math.cos(t),11+j*90/132,42*Math.sin(t)]);
        }
        line(helix,4.7,cyan);
        flow(helix,'water',4.6,true);
        flow([oilIn,[175,23,0],[175,88,0],[225,88,0],[225,23,0],oilOut],'oil',4);
      });
      draw(bank,({b,torus,c,flow})=>{
        for(let i=0;i<84;i++){
          const t=i*Math.PI/42;
          // Service opening exposes the centre coil with the guard off.
          if(Math.sin(t)>.70 && Math.cos(t)>-.27)continue;
          b(200+88*Math.cos(t),57,88*Math.sin(t),37,93,1.6,fin,0,-t);
        }
        const ring=[];
        for(let j=0;j<=192;j++){
          const t=Math.PI*2*j/32;
          ring.push([200+90*Math.cos(t),101-j*84/192,90*Math.sin(t)]);
        }
        flow(ring,'gas',3.8);
        for(const y of [10,107])torus(200,y,0,89,3.8,iron);
        for(const x of [110,290])c([x,2,0],[x,12,0],7,iron);
      });
    }
    if(id==='drawer'){
      oilIn=[25,24,44];oilOut=[375,24,44];feed=[45,55,-10];exit=[355,82,-10];
      draw(core,({b,c,flow,line})=>{
        // Leave a relief below the right cartridge for the drain coupling.
        b(200,25,38,351,14,112,copper);
        b(200,14,27,351,8,90,copper);
        b(164.75,14,83,280.5,8,22,copper);
        b(355.25,14,83,40.5,8,22,copper);
        for(let x=31;x<372;x+=7) {
          const notch=x>304 && x<336;
          b(x,6,notch?30.75:38,2,10,notch?82.5:97,fin);
        }
      });
      drawer=new THREE.Group();drawer.name='left-cartridge';core.add(drawer);
      for(const x of [111,289]){
        draw(core,({b})=>{
          for(const u of [-80,80])b(x+u,49,36,6,30,120,iron);
          b(x,34,38,156,3,111,ceramic);
          for(let k=-3;k<=3;k++)b(x+18*k,36,40,2,2,109,gold);
        });
        draw(x===111?drawer:core,({b,c,flow,line})=>{


          b(x,45,38,151,13,106,cold);
          for(let z=2;z<91;z+=13)b(x,55,z,132,6,8,cyan);
          for(const u of [-66,66])c([x+u,55,-10],[x+u,55,85],5,u<0?cold:violet);
          b(x,50,94,151,28,6,rim); b(x,44,98,120,3,2,gold);
          for(const u of [-61,61])c([x+u,51,98],[x+u,51,102],4,iron,6);
          line([[x-40,52,97],[x-40,52,114],[x+40,52,114],[x+40,52,97]],3.5,iron);
          flow([[x-66,55,-9],[x-66,55,81],[x+66,55,81],[x+66,55,-10]],'water',4,true);
        });
        draw(link,({flow})=>flow([[x+66,55,-10],[x+66,82,-10]],'gas',4.5));
      }
      draw(link,({flow})=>{
        flow([feed,[45,69,-10],[45,69,-19],[223,69,-19],[223,69,-10],[223,55,-10]],'water',4);
        flow([[177,82,-10],exit],'gas',5);
        flow([oilIn,oilOut],'oil',5,true);
      });
    }
    draw(link,({flow,c})=>{
      flow([hot,[hot[0],-1,hot[2]],[oilIn[0],-1,oilIn[2]],oilIn],'oil',5.5);
      // Keep the oil return clear of the condensate coupling below the layered core.
      const oilRoute=id==='layers'?[[359,-1,88],[359,-1,61],[172,-1,61],[141,-1,88]]:
        [[oilOut[0],-1,oilOut[2]],[back[0],-1,back[2]]];
      flow([oilOut,...oilRoute,back],'oil',5.5);
      if(staged)flow([supply,[193,8,-96],[193,61,-96],feed],'water',4.5);
      else flow([supply,[feed[0],8,-96],[feed[0],8,feed[2]],feed],'water',4.5);
      if(!wing){
        if(staged || circular)flow([exit,entry],'gas',6);
        else if(id==='layers')flow([exit,[359,104,0],[359,104,-17],[26,104,-17],[26,104,-63],entry],'gas',5);
        else flow([exit,[exit[0],92,exit[2]],[entry[0],92,exit[2]],[entry[0],92,entry[2]],entry],'gas',5);
        if(staged)flow([drain,[13,93,10],[13,93,102],[13,16,102],[320,16,102],ret],'water',4.5);
        else if(standardRear)flow([drain,[389,12,-63],[389,12,102],[320,12,102],ret],'water',4.5);
        else flow([drain,[drain[0],6,drain[2]],[drain[0],6,89],ret],'water',4.5);
      }
      for(const [p,m] of [[oilIn,copper],[oilOut,copper],[feed,cold]])c([p[0],p[1]-6,p[2]],p,7,m,8);
    });
  }
  return (selected,inspect=false)=>{
    for(const [id,groups] of menus)for(const group of groups)group.visible=id===selected;
    if(drawer)drawer.position.set(0,inspect ? .022:0,inspect ? .083:0);
  };
}


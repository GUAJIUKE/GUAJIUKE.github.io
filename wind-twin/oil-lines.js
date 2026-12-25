// Model A, local coordinates in thousandths of the normalized scene, Y relative to the gearbox.
// Photos show the hose type. They do not identify a return port on mesh 016.
const P=([x,y,z])=>[x/1000,21+y/1000,z/1000];
export function oilRuns(hot,cold){
  const stock=cold[2]<0, roof=hot[1]>21.2;
  const inlet=stock?[[141,46,183],[128,63,152]]:roof?[[228,53,172],[183,75,155],[183,76,79],[203,109,62],[203,180,62]]:[[228,53,172],[183,75,155],[183,76,82]];
  const outlet=stock?[[464,79,-100],[470,158,-100],[470,158,109],[471,108,113]]:
    roof?[[231,178,62],[231,98,62],[232,63,82],[255,54,120],[302,59,100],[334,72,95],[387,79,109]]:[[232,63,82],[255,54,120],[302,59,100],[334,72,95],[387,79,109]];
  return {
    // Sump take-off to pump, then the oil filter block's side port to the hot header.
    suction:[[657,-145,104],[657,-145,127],[680,-163,137],[697,-177,144],[701,-186,154],[698,-191,165],[687,-192,169],[667,-192,169]].map(P),
    hotRun:[...[[530,-78,169],[509,-78,169],[491,-64,176],[481,-28,179],[477,18,181],[454,42,183],[384,39,184],[289,42,183],...inlet].map(P),hot],
    // Terminate short of the housing. No port was present in the original mesh here.
    back:[cold,...[...outlet,[418,77,123],[476,87,114],[508,75,90],[553,57,81],[574,31,79],[575,14,97],[575,-6,110]].map(P)]
  };
}
export function oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},hot,cold){
  const {suction,hotRun,back}=oilRuns(hot,cold);
  const hose=oilHot;hose.roughness=.82;
  const steel=oilCool.clone();steel.color.setHex(0xa1adb1);steel.metalness=.55;
  function termination(a,b,r){
    const len=Math.hypot(...b.map((x,i)=>x-a[i]));
    const at=t=>a.map((x,i)=>x+(b[i]-x)*t/len);
    cylinder(a,at(.009),r*1.13,steel,16);
    cylinder(at(.003),at(.010),r*1.44,braze,6);
    cylinder(at(.010),at(.021),r*1.17,steel,20);
    for(const d of [.011,.014,.018])cylinder(at(d),at(d+.0009),r*1.21,braze,18);
  }
  for(const [points,r,color] of [[suction,.0069,0xff9a41],[hotRun,.0058,0xff9a41],[back,.0058,0xffe374]]){
    pipe(tube,hose,color,r,points,false,.070);
    termination(points[0],points[1],r);
    if(points!==back)termination(points.at(-1),points.at(-2),r);
    else {
      // A plain capped end with a survey band, separated from the casting.
      const a=points.at(-1),b=points.at(-2),at=u=>a.map((x,i)=>x+u*(b[i]-x));
      const flag=oilCool.clone();flag.color.setHex(0xffb542);flag.metalness=.1;
      cylinder(at(-.06),at(.12),r*1.12,hose,22);
      cylinder(at(.12),at(.23),r*1.08,flag,22);
    }
  }
}

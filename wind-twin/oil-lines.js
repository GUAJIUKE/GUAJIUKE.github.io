// Model A. This retrofit assumes a removable take-off on the white filter lid (#49).
// The existing GLB does not identify hydraulic ports. The lower return is on #56.
export const filterPort=[.55889,21.0101,.16769], pumpPort=[.653,20.81724,.17382];
// The filter axis leans 5 degrees in X. Keep the take-off clear of the small pins.
const onLid = y => [filterPort[0]+(y-filterPort[1])*Math.tan(5*Math.PI/180),y,filterPort[2]];
export function oilRuns(hot,cold){
  const level=21.0345, z=filterPort[2];
  const stock=cold[2]<0;
  // The white electrical boxes sit over this straight run. Turn inboard only
  // after clearing the gearbox rib. The stock cooler has a side-facing port.
  const inlet=stock
    ? [[hot[0],level,z],[hot[0],hot[1],z]]
    : [[hot[0]+z-hot[2],level,z],[hot[0],level,hot[2]]];
  const fromFilter=[onLid(21.0173),onLid(level),...inlet,hot];
  // Follow the inboard face of the bedplate, through the opening below the
  // torque support. The oil line occupies the upper level of the three pipes.
  const returnLeg=[
    [.260,stock ? 21.003 : 21.059,.136],[.260,20.799,.136],[.365,20.799,.151],[.480,20.799,.151],
    [.523,20.799,.187],[.523,20.773,.187],[.659,20.773,.187],
    [.659,20.81724,.187],pumpPort,
  ];
  const toPump=stock
    ? [cold,[.462,21.079,-.100],[.462,21.158,-.100],[.462,21.158,.151],[.260,21.158,.151],[.260,21.025,.151],...returnLeg]
    : [cold,[cold[0],21.059,cold[2]],...returnLeg];
  return {fromFilter,toPump};
}
export function oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},hot,cold){
  const {fromFilter,toPump}=oilRuns(hot,cold);
  pipe(tube,oilHot,0xffc56e,.0056,fromFilter,false,.016);
  pipe(tube,oilCool,0xffed9c,.0056,toPump);
  cylinder(filterPort,onLid(21.024),.00685,braze,16);
  cylinder(onLid(21.015),onLid(21.020),.00765,braze,6);
  cylinder(onLid(21.0215),onLid(21.0235),.00725,braze,16);
  cylinder(pumpPort,[.6568,20.81724,.1822],.0069,braze,8);
  for(const y of [20.91,20.985])cylinder([.260,y,.136],[.260,y+.005,.136],.00625,braze,10);
}

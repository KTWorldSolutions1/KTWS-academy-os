// Static two-support load exercise. No vehicle or legal limits inferred.
export function supportLoads(weight:number,span:number,distance:number){
 if(![weight,span,distance].every(Number.isFinite)||weight<=0||span<=0||distance<0||distance>span)return null;
 const rear=weight*(distance/span);
 return {front:weight-rear,rear};
}

export const assumptions=['Projected enrollments','Net tuition per student','Variable cost per student','Fixed costs excluding ads','Advertising cost','Projected enrollments from ads'];
// Convert dollar inputs to cents before calculating the minimum whole seats.
export function forecast(values:unknown){
 if(!Array.isArray(values)||values.length!==assumptions.length)return null;
 const units=assumptions.map((_,i)=>{
  const v=values[i],count=i===0||i===5;
  if(typeof v!=='string'||!(count?/^\d{1,5}$/:/^\d{1,8}(\.\d{1,2})?$/).test(v))return NaN;
  return Math.round(Number(v)*(count?1:100));
 });
 const [n,price,cost,fixed,ads,attributed]=units;
 if(!units.every(Number.isSafeInteger)||attributed>n)return null;
 const margin=price-cost;
 return {revenue:n*price/100,profit:(n*margin-fixed-ads)/100,
  seats:margin>0?Math.ceil((fixed+ads)/margin):fixed+ads===0?0:null,
  roi:ads?(attributed*margin-ads)/ads*100:null};
}

const sum=(values)=>values.reduce((total,value)=>total+(Number.isFinite(value)?value:0),0);
const readNumber=value=>value===''||value===null||value===undefined?null:Number(String(value).replace(',','.'));

export function buildProjectTimeComparison(calculations=[], diaryRows=[]) {
  const estimates=calculations.filter(item=>item?.calculation_type==='time_estimate');
  const referenceHours=sum(estimates.map(item=>{
    const value=readNumber(item?.result_values?.totalReferenceHours);
    return value===null?0:value;
  }));
  const ownHours=sum(estimates.map(item=>{
    const value=readNumber(item?.result_values?.totalOwnHours);
    return value===null?0:value;
  }));
  const actualHours=sum(diaryRows.map(row=>Number(row?.total_hours)||0));
  const hasReference=estimates.some(item=>readNumber(item?.result_values?.totalReferenceHours)!==null);
  const hasOwn=estimates.some(item=>readNumber(item?.result_values?.totalOwnHours)!==null);
  return {
    referenceHours,
    ownHours,
    actualHours,
    differenceFromOwnHours:hasOwn?actualHours-ownHours:null,
    differenceFromReferenceHours:hasReference?actualHours-referenceHours:null,
  };
}

import { buildCompanyInsightTimeEstimate } from './companyInsightTimeEstimate.js';

const sum=(values)=>values.reduce((total,value)=>total+(Number.isFinite(value)?value:0),0);

export function buildProjectTimeComparison(calculations=[], diaryRows=[]) {
  const estimates=calculations.filter(item=>item?.calculation_type==='time_estimate');
  const summaries=estimates.map(item=>buildCompanyInsightTimeEstimate(item.input_values||{},item.result_values||{}));
  const referenceValues=summaries.map(item=>item.referenceTotal).filter(Number.isFinite);
  const ownValues=summaries.map(item=>item.ownTotal).filter(Number.isFinite);
  const referenceHours=sum(referenceValues);
  const ownHours=sum(ownValues);
  const actualHours=sum(diaryRows.map(row=>Number(row?.total_hours)||0));
  return {
    referenceHours,
    ownHours,
    actualHours,
    differenceFromOwnHours:ownValues.length?actualHours-ownHours:null,
    differenceFromReferenceHours:referenceValues.length?actualHours-referenceHours:null,
  };
}

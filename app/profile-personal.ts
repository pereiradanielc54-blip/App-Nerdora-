export function calculateAge(birthDate?:string|null,now=new Date()){
  if(!birthDate||!/^\d{4}-\d{2}-\d{2}$/.test(birthDate))return null;
  const [year,month,day]=birthDate.split("-").map(Number);
  const date=new Date(Date.UTC(year,month-1,day));
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null;
  let age=now.getUTCFullYear()-year;
  if(now.getUTCMonth()+1<month||(now.getUTCMonth()+1===month&&now.getUTCDate()<day))age--;
  return age>=0&&age<=120?age:null;
}

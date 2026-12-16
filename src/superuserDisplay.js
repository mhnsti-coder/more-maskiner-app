// Visningshjälp för det globalt provisionerade superuser-kontot.
// Detta påverkar endast listor och val, aldrig medlemskap eller behörigheter.
const GLOBAL_SUPERUSER_USER_IDS = new Set([
  'a591e061-8db4-475a-b2a4-b228ab0bb326',
]);

export const isGlobalSuperuserUser = userId => GLOBAL_SUPERUSER_USER_IDS.has(userId);

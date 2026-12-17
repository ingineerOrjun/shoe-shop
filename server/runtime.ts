/**
 * Local mode: the JSON file store and relaxed development defaults.
 * It must be switched on explicitly (REELO_LOCAL_STORE=1). The dev server, the tests, `npm start`
 * and `npm run seed` do this. A deployed site never does, so a missing setting there fails loudly
 * instead of quietly using sample data.
 */
export const localMode = () => process.env.REELO_LOCAL_STORE === "1";

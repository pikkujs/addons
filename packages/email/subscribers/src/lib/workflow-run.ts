/**
 * Starts a run that belongs to no user. The function starting it has already decided who may, and a run that
 * carried the caller's id would need a session store to load that session again for every step.
 */
export const UNOWNED_RUN = { wire: { type: 'rpc', id: 'subscribers' } }

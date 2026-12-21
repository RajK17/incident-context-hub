/** Every number that shapes the context ranking. */
export const WEIGHTS = {
  recency: 1,
  proximity: 1,
  severity: 1,
  deployBeforeAlert: 1.5,
};
export const RECENCY_HALF_SCALE_MINUTES = 60;
/** Indexed by graph depth: the service itself, direct neighbours, neighbours of neighbours. */
export const PROXIMITY = [1.0, 0.6, 0.3];
export const DEPLOY_SUSPECT_MINUTES = 30;
export const DEPLOY_LOOKBACK_MINUTES = 24 * 60;

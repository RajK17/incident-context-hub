const MINUTE_MS = 60_000;

export const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * MINUTE_MS);
export const minutesBetween = (earlier, later) => (later.getTime() - earlier.getTime()) / MINUTE_MS;

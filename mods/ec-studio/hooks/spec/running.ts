// spec/running.ts: the OpenSpec change being worked on now, as the last tool
// call that touched one tells it (design D9, step 2). The Specs tab sets it;
// the commit message reads it.

let running = ''

/** The change in execution, or '' for none. */
export const runningChange = (): string => running

export const setRunningChange = (name: string): void => {
  running = name
}

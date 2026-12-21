// forge/types.ts: what the CI operations of every provider answer (change
// provider-ci, design D1). Each one can be `unsupported` with why: the
// provider lacks it, or the installed CLI reaches it by neither a command
// nor its `api`; the pane shows it on the key instead of failing.
import type { CiArtifact, CiCacheEntry, CiFailure, CiJob, CiRun, CiWorkflow, CiOp } from '../../types'

export type Unsupported = { kind: 'unsupported'; why: string }
export type CiFailed = { kind: 'failed'; failure: CiFailure; error: string }

/** A read: what was read, a failure (with its cause), or not offered. */
export type CiGot<T> = { kind: 'ok'; value: T } | CiFailed | Unsupported

/** A write: done (with what to say, and the id of a new run when there is one), failed, or not offered. */
export type CiDone = { kind: 'done'; said: string; runId: string } | CiFailed | Unsupported

export type CiLog = { text: string }

/** The CI operations of one repository at its provider (D1). */
export type CiOps = {
  /** The runs of a commit, one per run (the pane keeps one per workflow), and whether the repository has CI at all. */
  listRuns(sha: string): Promise<CiGot<{ runs: CiRun[]; hasCi: boolean }>>
  /** One run, read again (the detail and the following). */
  viewRun(id: string): Promise<CiGot<CiRun>>
  jobs(run: CiRun): Promise<CiGot<CiJob[]>>
  jobLog(run: CiRun, job: CiJob): Promise<CiGot<string>>
  rerun(run: CiRun, onlyFailed: boolean): Promise<CiDone>
  cancel(run: CiRun): Promise<CiDone>
  workflows(): Promise<CiGot<CiWorkflow[]>>
  dispatch(workflow: CiWorkflow, ref: string, inputs: readonly (readonly [string, string])[]): Promise<CiDone>
  history(workflow: CiWorkflow): Promise<CiGot<CiRun[]>>
  artifacts(run: CiRun): Promise<CiGot<CiArtifact[]>>
  /** The artifact into `dest`, a folder that does not exist yet. */
  download(run: CiRun, artifact: CiArtifact, dest: string): Promise<CiDone>
  setWorkflow(workflow: CiWorkflow, on: boolean): Promise<CiDone>
  /** The cache's entries; null when the provider only clears all of it (GitLab). */
  caches(): Promise<CiGot<CiCacheEntry[] | null>>
  deleteCache(id: string | 'all'): Promise<CiDone>
  /** Rerunning only the failed jobs: '' when offered, else why not. */
  onlyFailedWhy: string
  /** What this provider lacks, and why (asked once it is known, as after a list). */
  missing(): Promise<Partial<Record<CiOp, string>>>
}

export const unsupported = (why: string): Unsupported => ({ kind: 'unsupported', why })
export const failed = (error: string, failure: CiFailure = 'failed'): CiFailed => ({ kind: 'failed', failure, error })
export const done = (said: string, runId = ''): CiDone => ({ kind: 'done', said, runId })
export const ok = <T>(value: T): CiGot<T> => ({ kind: 'ok', value })

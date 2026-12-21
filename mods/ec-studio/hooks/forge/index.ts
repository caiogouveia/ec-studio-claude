// forge/index.ts: each operation on the issues, sent to the provider of the
// state (change git-providers, design D1). The Issues sub-tab, the drafts,
// the manual's problems and the Detalhe call these, never a CLI by name.
import type { EngineInterface } from 'claude-code'

import type { Forge, IssuesState, LinkedIssue } from '../../types'
import type { LabelDef } from '../issues/manual-problems.js'
import { CLI_OF, NAME_OF } from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'
import {
  viewRepo as githubViewRepo,
  listIssues as githubListIssues,
  viewIssue as githubViewIssue,
  issueBody as githubIssueBody,
  readIssue as githubReadIssue,
  openInBrowser as githubOpenInBrowser,
  commentIssue as githubCommentIssue,
  closeIssue as githubCloseIssue,
  createIssue as githubCreateIssue,
  listManualIssues as githubListManualIssues,
  ensureLabel as githubEnsureLabel,
  githubCi,
} from './github.js'
import {
  viewRepo as giteaViewRepo,
  listIssues as giteaListIssues,
  viewIssue as giteaViewIssue,
  issueBody as giteaIssueBody,
  readIssue as giteaReadIssue,
  openInBrowser as giteaOpenInBrowser,
  commentIssue as giteaCommentIssue,
  closeIssue as giteaCloseIssue,
  createIssue as giteaCreateIssue,
  listManualIssues as giteaListManualIssues,
  ensureLabel as giteaEnsureLabel,
  giteaCi,
} from './gitea.js'
import {
  viewRepo as gitlabViewRepo,
  listIssues as gitlabListIssues,
  viewIssue as gitlabViewIssue,
  issueBody as gitlabIssueBody,
  readIssue as gitlabReadIssue,
  openInBrowser as gitlabOpenInBrowser,
  commentIssue as gitlabCommentIssue,
  closeIssue as gitlabCloseIssue,
  createIssue as gitlabCreateIssue,
  listManualIssues as gitlabListManualIssues,
  ensureLabel as gitlabEnsureLabel,
  gitlabCi,
} from './gitlab.js'
import type { CiOps } from './types.js'

type Engine = EngineInterface

/** The provider of the state; a state with none (an older one, a test) is GitHub's, as before. */
export const forgeOf = (state: Pick<IssuesState, 'repo'> & { forge?: Forge | null }): Forge =>
  state.forge !== undefined && state.forge !== null
    ? { ...state.forge, repo: state.repo || state.forge.repo }
    : { kind: 'github', host: 'github.com', remote: 'origin', repo: state.repo, login: '' }

/** The CLI and the provider's name of the state, for the texts. */
export const cliOf = (state: Pick<IssuesState, 'repo'> & { forge?: Forge | null }): string => CLI_OF[forgeOf(state).kind]
export const providerOf = (state: Pick<IssuesState, 'repo'> & { forge?: Forge | null }): string => NAME_OF[forgeOf(state).kind]

export function viewRepo($: Engine, cwd: string, forge: Forge): Promise<RepoView> {
  return forge.kind === 'gitlab' ? gitlabViewRepo($, cwd, forge) : forge.kind === 'gitea' ? giteaViewRepo($, cwd, forge) : githubViewRepo($, cwd, forge.remote)
}

export function listIssues($: Engine, cwd: string, forge: Forge): Promise<Listed | string> {
  return forge.kind === 'gitlab' ? gitlabListIssues($, cwd, forge) : forge.kind === 'gitea' ? giteaListIssues($, cwd, forge) : githubListIssues($, cwd, forge.repo)
}

export function viewIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<LinkedIssue> {
  return forge.kind === 'gitlab'
    ? gitlabViewIssue($, cwd, forge, number)
    : forge.kind === 'gitea'
      ? giteaViewIssue($, cwd, forge, number)
      : githubViewIssue($, cwd, forge.repo, number)
}

export function issueBody($: Engine, cwd: string, forge: Forge, number: number): Promise<string> {
  return forge.kind === 'gitlab'
    ? gitlabIssueBody($, cwd, forge, number)
    : forge.kind === 'gitea'
      ? giteaIssueBody($, cwd, forge, number)
      : githubIssueBody($, cwd, forge.repo, number)
}

export function readIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<{ text: string } | { error: string }> {
  return forge.kind === 'gitlab'
    ? gitlabReadIssue($, cwd, forge, number)
    : forge.kind === 'gitea'
      ? giteaReadIssue($, cwd, forge, number)
      : githubReadIssue($, cwd, forge.repo, number)
}

export function openInBrowser($: Engine, cwd: string, forge: Forge, number?: number): Promise<Ran> {
  return forge.kind === 'gitlab'
    ? gitlabOpenInBrowser($, cwd, forge, number)
    : forge.kind === 'gitea'
      ? giteaOpenInBrowser($, cwd, forge, number)
      : githubOpenInBrowser($, cwd, forge.repo, number)
}

export function commentIssue($: Engine, cwd: string, forge: Forge, number: number, body: string): Promise<Ran> {
  return forge.kind === 'gitlab'
    ? gitlabCommentIssue($, cwd, forge, number, body)
    : forge.kind === 'gitea'
      ? giteaCommentIssue($, cwd, forge, number, body)
      : githubCommentIssue($, cwd, forge.repo, number, body)
}

export function closeIssue($: Engine, cwd: string, forge: Forge, number: number, change: string): Promise<Closed> {
  return forge.kind === 'gitlab'
    ? gitlabCloseIssue($, cwd, forge, number, change)
    : forge.kind === 'gitea'
      ? giteaCloseIssue($, cwd, forge, number, change)
      : githubCloseIssue($, cwd, forge.repo, number, change)
}

export function createIssue($: Engine, cwd: string, forge: Forge, title: string, body: string, labels: readonly string[] = []): Promise<Created> {
  return forge.kind === 'gitlab'
    ? gitlabCreateIssue($, cwd, forge, title, body, labels)
    : forge.kind === 'gitea'
      ? giteaCreateIssue($, cwd, forge, title, body, labels)
      : githubCreateIssue($, cwd, forge.repo, title, body, labels)
}

export function listManualIssues($: Engine, cwd: string, forge: Forge): Promise<ManualLinks> {
  return forge.kind === 'gitlab'
    ? gitlabListManualIssues($, cwd, forge)
    : forge.kind === 'gitea'
      ? giteaListManualIssues($, cwd, forge)
      : githubListManualIssues($, cwd, forge.repo)
}

export function ensureLabel($: Engine, cwd: string, forge: Forge, label?: LabelDef): Promise<string> {
  return forge.kind === 'gitlab'
    ? gitlabEnsureLabel($, cwd, forge, label)
    : forge.kind === 'gitea'
      ? giteaEnsureLabel($, cwd, forge, label)
      : githubEnsureLabel($, cwd, forge.repo, label)
}

/** The CI operations of the repository at its provider (change provider-ci, D1). */
export function ciOf($: Engine, cwd: string, forge: Forge): CiOps {
  return forge.kind === 'gitlab' ? gitlabCi($, cwd, forge) : forge.kind === 'gitea' ? giteaCi($, cwd, forge) : githubCi($, cwd, forge.repo)
}

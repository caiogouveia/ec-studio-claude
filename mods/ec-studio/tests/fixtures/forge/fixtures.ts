// Gerado por bundle.py a partir dos *.json e do hosts.tsv desta pasta: não edite à mão.
// Saídas reais do gh, glab e tea (change git-providers, tarefa 1.1).
export type Run = { argv: string[]; exitCode: number; stdout: string; stderr: string }

export const FIXTURES: Record<string, Run> = {
 "forgejo-comment-missing": {
  "argv": [
   "tea",
   "comment",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "999",
   "x"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: IsErrIssueNotExist\n"
 },
 "forgejo-comment": {
  "argv": [
   "tea",
   "comment",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "1",
   "Resolvida pela change OpenSpec `x` (arquivada)."
  ],
  "exitCode": 0,
  "stdout": "\n                                                                              \n  --------                                                                    \n                                                                              \n  **@ecadmin** wrote on 2026-12-20 13:26:                                     \n                                                                              \n  Resolvida pela change OpenSpec x (arquivada).                               \n\n",
  "stderr": ""
 },
 "forgejo-issue-close-missing": {
  "argv": [
   "tea",
   "issues",
   "close",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "999"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: The target couldn't be found.\n"
 },
 "forgejo-issue-close": {
  "argv": [
   "tea",
   "issues",
   "close",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "1"
  ],
  "exitCode": 0,
  "stdout": "\n  # #1 Problema do manual (closed)                                            \n                                                                              \n  @ecadmin created 2026-12-20 13:25                                           \n                                                                              \n  -começa com hífen                                                           \n\n",
  "stderr": ""
 },
 "forgejo-issue-comments": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues/1/comments"
  ],
  "exitCode": 0,
  "stdout": "[]\n",
  "stderr": "HTTP/1.1 200 OK\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 0\nContent-Length: 3\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate, no-transform\n\n"
 },
 "forgejo-issue-create": {
  "argv": [
   "tea",
   "issues",
   "create",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "--title",
   "Problema do manual",
   "--description=-começa com hífen\n\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->",
   "--labels",
   "manual-tecnico,urgência: alta"
  ],
  "exitCode": 0,
  "stdout": "\n  # #1 Problema do manual (open)                                              \n                                                                              \n  @ecadmin created 2026-12-20 13:25                                           \n                                                                              \n  -começa com hífen                                                           \n\nhttp://forge.example.test/ecadmin/ec-fixture-7629/issues/1\n",
  "stderr": ""
 },
 "forgejo-issue-list-label": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues?state=all&type=issues&labels=manual-tecnico&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":7,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0}]\n",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 1\nContent-Length: 1871\nAccess-Control-Expose-Headers: X-Total-Count\n\n"
 },
 "forgejo-issue-list-noissues": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629-noissues/issues?state=open&type=issues&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"The target couldn't be found.\",\"url\":\"http://forge.example.test/api/swagger\",\"errors\":[]}\n",
  "stderr": "HTTP/1.1 404 Not Found\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 98\nCache-Control: max-age=0, private, must-revalidate, no-transform\n\n"
 },
 "forgejo-issue-list": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues?state=open&type=issues&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":8,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/2\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/2\",\"number\":2,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Segunda issue\",\"body\":\"Outra\",\"ref\":\"\",\"assets\":[],\"labels\":[],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0},{\"id\":7,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0}]\n",
  "stderr": "HTTP/1.1 200 OK\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 2\n\n"
 },
 "forgejo-issue-recent": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues?state=open&type=issues&created_by=ecadmin&since=2026-12-20T16:15:59Z&limit=50"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":8,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/2\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/2\",\"number\":2,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Segunda issue\",\"body\":\"Outra\",\"ref\":\"\",\"assets\":[],\"labels\":[],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0},{\"id\":7,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0}]\n",
  "stderr": "HTTP/1.1 200 OK\nX-Total-Count: 2\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "forgejo-issue-view-closed": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues/1"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":7,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"closed\",\"is_locked\":false,\"comments\":1,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:26:00Z\",\"closed_at\":\"2026-12-20T16:26:00Z\",\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0}\n",
  "stderr": "HTTP/1.1 200 OK\nContent-Length: 1889\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "forgejo-issue-view-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues/999"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"The target couldn't be found.\",\"url\":\"http://forge.example.test/api/swagger\",\"errors\":[]}\n",
  "stderr": "HTTP/1.1 404 Not Found\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 98\nCache-Control: max-age=0, private, must-revalidate, no-transform\n\n"
 },
 "forgejo-issue-view": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/issues/1"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":7,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}],\"milestone\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:59Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"closed_at\":null,\"due_date\":null,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-7629\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-7629\"},\"pin_order\":0}\n",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 1869\n\n"
 },
 "forgejo-label-create-again": {
  "argv": [
   "tea",
   "labels",
   "create",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 0,
  "stdout": "",
  "stderr": ""
 },
 "forgejo-label-create": {
  "argv": [
   "tea",
   "labels",
   "create",
   "--login",
   "forgejo-local",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 0,
  "stdout": "",
  "stderr": ""
 },
 "forgejo-label-list-empty": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/labels?limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[]\n",
  "stderr": "HTTP/1.1 200 OK\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 0\nContent-Length: 3\n\n"
 },
 "forgejo-label-list": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629/labels?limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":10,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/10\"},{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/11\"},{\"id\":12,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/labels/12\"}]\n",
  "stderr": "HTTP/1.1 200 OK\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 3\nContent-Length: 620\n\n"
 },
 "forgejo-login-list": {
  "argv": [
   "tea",
   "login",
   "list",
   "-o",
   "json"
  ],
  "exitCode": 0,
  "stdout": "[\n  {\n    \"name\": \"gitea-local\",\n    \"url\": \"http://forge.example.test\",\n    \"ssh_host\": \"forge.example.test\",\n    \"user\": \"ecadmin\",\n    \"default\": \"false\"\n  },\n  {\n    \"name\": \"forgejo-local\",\n    \"url\": \"http://forge.example.test\",\n    \"ssh_host\": \"forge.example.test\",\n    \"user\": \"ecadmin\",\n    \"default\": \"false\"\n  }\n]\n",
  "stderr": ""
 },
 "forgejo-login-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "nao-existe",
   "-i",
   "/repos/ecadmin/ec-fixture-7629"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: login name 'nao-existe' does not exist\n"
 },
 "forgejo-no-login": {
  "argv": [
   "tea",
   "api",
   "-i",
   "/repos/ecadmin/ec-fixture-7629"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: no available login\n"
 },
 "forgejo-repo-view-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/nao-existe"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"The target couldn't be found.\",\"url\":\"http://forge.example.test/api/swagger\",\"errors\":[]}\n",
  "stderr": "HTTP/1.1 404 Not Found\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 98\nCache-Control: max-age=0, private, must-revalidate, no-transform\n\n"
 },
 "forgejo-repo-view-noissues": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629-noissues"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":9,\"owner\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":false,\"last_login\":\"0001-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":false,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"name\":\"ec-fixture-7629-noissues\",\"full_name\":\"ecadmin/ec-fixture-7629-noissues\",\"description\":\"\",\"empty\":false,\"private\":false,\"fork\":false,\"template\":false,\"parent\":null,\"mirror\":false,\"size\":23,\"language\":\"\",\"languages_url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629-noissues/languages\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629-noissues\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629-noissues\",\"link\":\"\",\"ssh_url\":\"ssh://git@forge.example.test/ecadmin/ec-fixture-7629-noissues.git\",\"clone_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629-noissues.git\",\"original_url\":\"\",\"website\":\"\",\"stars_count\":0,\"forks_count\":0,\"watchers_count\":1,\"open_issues_count\":0,\"open_pr_counter\":0,\"release_counter\":0,\"default_branch\":\"main\",\"archived\":false,\"created_at\":\"2026-12-20T16:25:58Z\",\"updated_at\":\"2026-12-20T16:25:59Z\",\"archived_at\":\"1970-01-01T00:00:00Z\",\"permissions\":{\"admin\":true,\"push\":true,\"pull\":true},\"has_issues\":false,\"has_wiki\":true,\"wiki_branch\":\"main\",\"globally_editable_wiki\":false,\"has_pull_requests\":true,\"has_projects\":true,\"has_releases\":true,\"has_packages\":true,\"has_actions\":true,\"ignore_whitespace_conflicts\":false,\"allow_merge_commits\":true,\"allow_rebase\":true,\"allow_rebase_explicit\":true,\"allow_squash_merge\":true,\"allow_fast_forward_only_merge\":true,\"allow_rebase_update\":true,\"default_delete_branch_after_merge\":false,\"default_merge_style\":\"merge\",\"default_allow_maintainer_edit\":false,\"default_update_style\":\"merge\",\"avatar_url\":\"\",\"internal\":false,\"mirror_interval\":\"\",\"object_format_name\":\"sha1\",\"mirror_updated\":\"0001-01-01T00:00:00Z\",\"repo_transfer\":null,\"topics\":null}\n",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "forgejo-repo-view": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/repos/ecadmin/ec-fixture-7629"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":8,\"owner\":{\"id\":1,\"login\":\"ecadmin\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/242b3d2145032a7940b5a066e3ddcc3a\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":false,\"last_login\":\"0001-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:13Z\",\"restricted\":false,\"active\":false,\"prohibit_login\":false,\"location\":\"\",\"pronouns\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"name\":\"ec-fixture-7629\",\"full_name\":\"ecadmin/ec-fixture-7629\",\"description\":\"\",\"empty\":false,\"private\":false,\"fork\":false,\"template\":false,\"parent\":null,\"mirror\":false,\"size\":23,\"language\":\"\",\"languages_url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629/languages\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-7629\",\"link\":\"\",\"ssh_url\":\"ssh://git@forge.example.test/ecadmin/ec-fixture-7629.git\",\"clone_url\":\"http://forge.example.test/ecadmin/ec-fixture-7629.git\",\"original_url\":\"\",\"website\":\"\",\"stars_count\":0,\"forks_count\":0,\"watchers_count\":1,\"open_issues_count\":0,\"open_pr_counter\":0,\"release_counter\":0,\"default_branch\":\"main\",\"archived\":false,\"created_at\":\"2026-12-20T16:25:58Z\",\"updated_at\":\"2026-12-20T16:25:58Z\",\"archived_at\":\"1970-01-01T00:00:00Z\",\"permissions\":{\"admin\":true,\"push\":true,\"pull\":true},\"has_issues\":true,\"internal_tracker\":{\"enable_time_tracker\":true,\"allow_only_contributors_to_track_time\":true,\"enable_issue_dependencies\":true},\"has_wiki\":true,\"wiki_branch\":\"main\",\"globally_editable_wiki\":false,\"has_pull_requests\":true,\"has_projects\":true,\"has_releases\":true,\"has_packages\":true,\"has_actions\":true,\"ignore_whitespace_conflicts\":false,\"allow_merge_commits\":true,\"allow_rebase\":true,\"allow_rebase_explicit\":true,\"allow_squash_merge\":true,\"allow_fast_forward_only_merge\":true,\"allow_rebase_update\":true,\"default_delete_branch_after_merge\":false,\"default_merge_style\":\"merge\",\"default_allow_maintainer_edit\":false,\"default_update_style\":\"merge\",\"avatar_url\":\"\",\"internal\":false,\"mirror_interval\":\"\",\"object_format_name\":\"sha1\",\"mirror_updated\":\"0001-01-01T00:00:00Z\",\"repo_transfer\":null,\"topics\":null}\n",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "forgejo-settings-api": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-local",
   "-i",
   "/settings/api"
  ],
  "exitCode": 0,
  "stdout": "{\"max_response_items\":50,\"default_paging_num\":30,\"default_git_trees_per_page\":1000,\"default_max_blob_size\":10485760}\n",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 117\n\n"
 },
 "forgejo-token-revoked-command": {
  "argv": [
   "tea",
   "issues",
   "list",
   "--login",
   "forgejo-revogado",
   "--repo",
   "ecadmin/ec-fixture-7629",
   "-o",
   "json"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: user does not exist [uid: 0, name: ]\n"
 },
 "forgejo-token-revoked": {
  "argv": [
   "tea",
   "api",
   "-l",
   "forgejo-revogado",
   "-i",
   "/repos/ecadmin/ec-fixture-7629"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"user does not exist [uid: 0, name: ]\",\"url\":\"http://forge.example.test/api/swagger\"}\n",
  "stderr": "HTTP/1.1 401 Unauthorized\nX-Frame-Options: SAMEORIGIN\nContent-Length: 93\nCache-Control: max-age=0, private, must-revalidate, no-transform\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\n\n"
 },
 "forgejo-version": {
  "argv": [
   "tea",
   "--version"
  ],
  "exitCode": 0,
  "stdout": "Version: \u001b[1m0.16.0\u001b[0m\tgolang: 1.26.6\tgo-sdk: v1.2.0\n",
  "stderr": ""
 },
 "gitea-comment-missing": {
  "argv": [
   "tea",
   "comment",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "999",
   "x"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: issue does not exist [id: 0, repo_id: 8, index: 999]\n"
 },
 "gitea-comment": {
  "argv": [
   "tea",
   "comment",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "1",
   "Resolvida pela change OpenSpec `x` (arquivada)."
  ],
  "exitCode": 0,
  "stdout": "\n                                                                              \n  --------                                                                    \n                                                                              \n  **@ecadmin** wrote on 2026-12-20 13:25:                                     \n                                                                              \n  Resolvida pela change OpenSpec x (arquivada).                               \n\n",
  "stderr": ""
 },
 "gitea-issue-close-missing": {
  "argv": [
   "tea",
   "issues",
   "close",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "999"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: issue does not exist [id: 0, repo_id: 8, index: 999]\n"
 },
 "gitea-issue-close": {
  "argv": [
   "tea",
   "issues",
   "close",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "1"
  ],
  "exitCode": 0,
  "stdout": "\n  # #1 Problema do manual (closed)                                            \n                                                                              \n  @ecadmin created 2026-12-20 13:25                                           \n                                                                              \n  -começa com hífen                                                           \n\n",
  "stderr": ""
 },
 "gitea-issue-comments": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues/1/comments"
  ],
  "exitCode": 0,
  "stdout": "[]",
  "stderr": "HTTP/1.1 200 OK\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 0\nContent-Length: 2\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate\n\n"
 },
 "gitea-issue-create": {
  "argv": [
   "tea",
   "issues",
   "create",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "--title",
   "Problema do manual",
   "--description=-começa com hífen\n\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->",
   "--labels",
   "manual-tecnico,urgência: alta"
  ],
  "exitCode": 0,
  "stdout": "\n  # #1 Problema do manual (open)                                              \n                                                                              \n  @ecadmin created 2026-12-20 13:25                                           \n                                                                              \n  -começa com hífen                                                           \n\nhttp://forge.example.test/ecadmin/ec-fixture-640/issues/1\n",
  "stderr": ""
 },
 "gitea-issue-list-label": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues?state=all&type=issues&labels=manual-tecnico&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":68,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0}]",
  "stderr": "HTTP/1.1 200 OK\nX-Total-Count: 1\nContent-Length: 1940\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "gitea-issue-list-noissues": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640-noissues/issues?state=open&type=issues&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"no permission to read issues or pulls\",\"url\":\"http://forge.example.test/api/swagger\"}",
  "stderr": "HTTP/1.1 403 Forbidden\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 93\n\n"
 },
 "gitea-issue-list": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues?state=open&type=issues&limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":69,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/2\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/2\",\"number\":2,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Segunda issue\",\"body\":\"Outra\",\"ref\":\"\",\"assets\":[],\"labels\":[],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0},{\"id\":68,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0}]",
  "stderr": "HTTP/1.1 200 OK\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 2\n\n"
 },
 "gitea-issue-recent": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues?state=open&type=issues&created_by=ecadmin&since=2026-12-20T16:15:57Z&limit=50"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":69,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/2\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/2\",\"number\":2,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Segunda issue\",\"body\":\"Outra\",\"ref\":\"\",\"assets\":[],\"labels\":[],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0},{\"id\":68,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0}]",
  "stderr": "HTTP/1.1 200 OK\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 2\n\n"
 },
 "gitea-issue-view-closed": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues/1"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":68,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"closed\",\"is_locked\":false,\"comments\":1,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:58Z\",\"closed_at\":\"2026-12-20T16:25:58Z\",\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0}",
  "stderr": "HTTP/1.1 200 OK\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 1958\nCache-Control: max-age=0, private, must-revalidate\n\n"
 },
 "gitea-issue-view-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues/999"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"issue does not exist [id: 0, repo_id: 8, index: 999]\",\"url\":\"http://forge.example.test/api/swagger\"}",
  "stderr": "HTTP/1.1 404 Not Found\nContent-Length: 108\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "gitea-issue-view": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/issues/1"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":68,\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/issues/1\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640/issues/1\",\"number\":1,\"user\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":true,\"last_login\":\"1970-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":true,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"original_author\":\"\",\"original_author_id\":0,\"title\":\"Problema do manual\",\"body\":\"-começa com hífen\\n\\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->\",\"ref\":\"\",\"assets\":[],\"labels\":[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}],\"milestone\":null,\"projects\":null,\"assignee\":null,\"assignees\":null,\"state\":\"open\",\"is_locked\":false,\"comments\":0,\"created_at\":\"2026-12-20T16:25:57Z\",\"updated_at\":\"2026-12-20T16:25:57Z\",\"closed_at\":null,\"due_date\":null,\"time_estimate\":0,\"pull_request\":null,\"repository\":{\"id\":8,\"name\":\"ec-fixture-640\",\"owner\":\"ecadmin\",\"full_name\":\"ecadmin/ec-fixture-640\"},\"pin_order\":0,\"content_version\":0}",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 1938\n\n"
 },
 "gitea-label-create-again": {
  "argv": [
   "tea",
   "labels",
   "create",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 0,
  "stdout": "",
  "stderr": ""
 },
 "gitea-label-create": {
  "argv": [
   "tea",
   "labels",
   "create",
   "--login",
   "gitea-local",
   "--repo",
   "ecadmin/ec-fixture-640",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 0,
  "stdout": "",
  "stderr": ""
 },
 "gitea-label-list-empty": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/labels?limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[]",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Total-Count: 0\nContent-Length: 2\nAccess-Control-Expose-Headers: X-Total-Count\n\n"
 },
 "gitea-label-list": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640/labels?limit=50&page=1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":11,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/11\"},{\"id\":12,\"name\":\"manual-tecnico\",\"exclusive\":false,\"is_archived\":false,\"color\":\"5319e7\",\"description\":\"Problema do manual técnico\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/12\"},{\"id\":13,\"name\":\"urgência: alta\",\"exclusive\":false,\"is_archived\":false,\"color\":\"d93f0b\",\"description\":\"Urgência alta\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/labels/13\"}]",
  "stderr": "HTTP/1.1 200 OK\nX-Total-Count: 3\nContent-Length: 616\nAccess-Control-Expose-Headers: X-Total-Count\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "gitea-login-list": {
  "argv": [
   "tea",
   "login",
   "list",
   "-o",
   "json"
  ],
  "exitCode": 0,
  "stdout": "[\n  {\n    \"name\": \"gitea-local\",\n    \"url\": \"http://forge.example.test\",\n    \"ssh_host\": \"forge.example.test\",\n    \"user\": \"ecadmin\",\n    \"default\": \"false\"\n  },\n  {\n    \"name\": \"forgejo-local\",\n    \"url\": \"http://forge.example.test\",\n    \"ssh_host\": \"forge.example.test\",\n    \"user\": \"ecadmin\",\n    \"default\": \"false\"\n  }\n]\n",
  "stderr": ""
 },
 "gitea-login-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "nao-existe",
   "-i",
   "/repos/ecadmin/ec-fixture-640"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: login name 'nao-existe' does not exist\n"
 },
 "gitea-no-login": {
  "argv": [
   "tea",
   "api",
   "-i",
   "/repos/ecadmin/ec-fixture-640"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: no available login\n"
 },
 "gitea-repo-view-missing": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/nao-existe"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"not found\",\"url\":\"http://forge.example.test/api/swagger\"}",
  "stderr": "HTTP/1.1 404 Not Found\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nContent-Length: 65\nCache-Control: max-age=0, private, must-revalidate\n\n"
 },
 "gitea-repo-view-noissues": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640-noissues"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":9,\"owner\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":false,\"last_login\":\"0001-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":false,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"name\":\"ec-fixture-640-noissues\",\"full_name\":\"ecadmin/ec-fixture-640-noissues\",\"description\":\"\",\"empty\":false,\"private\":false,\"fork\":false,\"template\":false,\"mirror\":false,\"size\":24,\"language\":\"\",\"languages_url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640-noissues/languages\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640-noissues\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640-noissues\",\"link\":\"\",\"ssh_url\":\"git@forge.example.test:ecadmin/ec-fixture-640-noissues.git\",\"clone_url\":\"http://forge.example.test/ecadmin/ec-fixture-640-noissues.git\",\"original_url\":\"\",\"website\":\"\",\"stars_count\":0,\"forks_count\":0,\"watchers_count\":1,\"branch_count\":1,\"open_issues_count\":0,\"open_pr_counter\":0,\"release_counter\":0,\"default_branch\":\"main\",\"archived\":false,\"created_at\":\"2026-12-20T16:25:56Z\",\"updated_at\":\"2026-12-20T16:25:56Z\",\"archived_at\":\"1970-01-01T00:00:00Z\",\"permissions\":{\"admin\":true,\"push\":true,\"pull\":true},\"has_code\":true,\"has_issues\":false,\"has_wiki\":true,\"has_pull_requests\":true,\"has_projects\":true,\"projects_mode\":\"all\",\"has_releases\":true,\"has_packages\":true,\"has_actions\":true,\"ignore_whitespace_conflicts\":false,\"allow_merge_commits\":true,\"allow_rebase\":true,\"allow_rebase_explicit\":true,\"allow_squash_merge\":true,\"allow_fast_forward_only_merge\":true,\"allow_merge_update\":true,\"allow_rebase_update\":true,\"allow_manual_merge\":false,\"autodetect_manual_merge\":false,\"default_delete_branch_after_merge\":false,\"default_merge_style\":\"merge\",\"default_update_style\":\"merge\",\"default_allow_maintainer_edit\":true,\"avatar_url\":\"\",\"internal\":false,\"mirror_interval\":\"\",\"object_format_name\":\"sha1\",\"mirror_updated\":\"0001-01-01T00:00:00Z\",\"mirror_last_sync_at\":\"0001-01-01T00:00:00Z\",\"topics\":[],\"licenses\":[]}",
  "stderr": "HTTP/1.1 200 OK\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\n\n"
 },
 "gitea-repo-view": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/repos/ecadmin/ec-fixture-640"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":8,\"owner\":{\"id\":1,\"login\":\"ecadmin\",\"type\":\"User\",\"login_name\":\"\",\"source_id\":0,\"full_name\":\"\",\"email\":\"ecadmin@example.test\",\"avatar_url\":\"http://forge.example.test/avatars/d8fd12fd6d6de231a4edd3840b3c33be9ead955db0455a364a50462921ef3755\",\"html_url\":\"http://forge.example.test/ecadmin\",\"language\":\"\",\"is_admin\":false,\"last_login\":\"0001-01-01T00:00:00Z\",\"created\":\"2026-12-20T16:18:12Z\",\"restricted\":false,\"active\":false,\"prohibit_login\":false,\"location\":\"\",\"website\":\"\",\"description\":\"\",\"visibility\":\"public\",\"followers_count\":0,\"following_count\":0,\"starred_repos_count\":0,\"username\":\"ecadmin\"},\"name\":\"ec-fixture-640\",\"full_name\":\"ecadmin/ec-fixture-640\",\"description\":\"\",\"empty\":false,\"private\":false,\"fork\":false,\"template\":false,\"mirror\":false,\"size\":24,\"language\":\"\",\"languages_url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640/languages\",\"html_url\":\"http://forge.example.test/ecadmin/ec-fixture-640\",\"url\":\"http://forge.example.test/api/v1/repos/ecadmin/ec-fixture-640\",\"link\":\"\",\"ssh_url\":\"git@forge.example.test:ecadmin/ec-fixture-640.git\",\"clone_url\":\"http://forge.example.test/ecadmin/ec-fixture-640.git\",\"original_url\":\"\",\"website\":\"\",\"stars_count\":0,\"forks_count\":0,\"watchers_count\":1,\"branch_count\":1,\"open_issues_count\":0,\"open_pr_counter\":0,\"release_counter\":0,\"default_branch\":\"main\",\"archived\":false,\"created_at\":\"2026-12-20T16:25:56Z\",\"updated_at\":\"2026-12-20T16:25:56Z\",\"archived_at\":\"1970-01-01T00:00:00Z\",\"permissions\":{\"admin\":true,\"push\":true,\"pull\":true},\"has_code\":true,\"has_issues\":true,\"internal_tracker\":{\"enable_time_tracker\":true,\"allow_only_contributors_to_track_time\":true,\"enable_issue_dependencies\":true},\"has_wiki\":true,\"has_pull_requests\":true,\"has_projects\":true,\"projects_mode\":\"all\",\"has_releases\":true,\"has_packages\":true,\"has_actions\":true,\"ignore_whitespace_conflicts\":false,\"allow_merge_commits\":true,\"allow_rebase\":true,\"allow_rebase_explicit\":true,\"allow_squash_merge\":true,\"allow_fast_forward_only_merge\":true,\"allow_merge_update\":true,\"allow_rebase_update\":true,\"allow_manual_merge\":false,\"autodetect_manual_merge\":false,\"default_delete_branch_after_merge\":false,\"default_merge_style\":\"merge\",\"default_update_style\":\"merge\",\"default_allow_maintainer_edit\":true,\"avatar_url\":\"\",\"internal\":false,\"mirror_interval\":\"\",\"object_format_name\":\"sha1\",\"mirror_updated\":\"0001-01-01T00:00:00Z\",\"mirror_last_sync_at\":\"0001-01-01T00:00:00Z\",\"topics\":[],\"licenses\":[]}",
  "stderr": "HTTP/1.1 200 OK\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "gitea-settings-api": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-local",
   "-i",
   "/settings/api"
  ],
  "exitCode": 0,
  "stdout": "{\"max_response_items\":50,\"default_paging_num\":30,\"default_git_trees_per_page\":1000,\"default_max_blob_size\":10485760,\"default_max_response_size\":104857600}",
  "stderr": "HTTP/1.1 200 OK\nContent-Length: 154\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n"
 },
 "gitea-token-revoked-command": {
  "argv": [
   "tea",
   "issues",
   "list",
   "--login",
   "gitea-revogado",
   "--repo",
   "ecadmin/ec-fixture-640",
   "-o",
   "json"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: invalid username, password or token\n"
 },
 "gitea-token-revoked": {
  "argv": [
   "tea",
   "api",
   "-l",
   "gitea-revogado",
   "-i",
   "/repos/ecadmin/ec-fixture-640"
  ],
  "exitCode": 0,
  "stdout": "{\"message\":\"invalid username, password or token\",\"url\":\"http://forge.example.test/api/swagger\"}",
  "stderr": "HTTP/1.1 401 Unauthorized\nX-Frame-Options: SAMEORIGIN\nContent-Length: 91\nCache-Control: max-age=0, private, must-revalidate\nContent-Type: application/json;charset=utf-8\nX-Content-Type-Options: nosniff\n\n"
 },
 "gitea-version": {
  "argv": [
   "tea",
   "--version"
  ],
  "exitCode": 0,
  "stdout": "Version: \u001b[1m0.16.0\u001b[0m\tgolang: 1.26.6\tgo-sdk: v1.2.0\n",
  "stderr": ""
 },
 "gitlab-api-issues": {
  "argv": [
   "glab",
   "api",
   "--hostname",
   "gitlab.com",
   "-i",
   "projects/pessoa%2Fteste/issues?state=opened&order_by=created_at&sort=desc&per_page=100&page=1"
  ],
  "exitCode": 0,
  "stdout": "HTTP/2.0 200 OK\nCache-Control: max-age=0, private, must-revalidate\nCf-Cache-Status: BYPASS\nContent-Security-Policy: default-src 'none'\nContent-Type: application/json\nLink: <https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues?id=pessoa%2Fteste&order_by=created_at&page=1&per_page=100&sort=desc&state=opened&with_labels_details=false>; rel=\"first\", <https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues?id=pessoa%2Fteste&order_by=created_at&page=1&per_page=100&sort=desc&state=opened&with_labels_details=false>; rel=\"last\"\nRatelimit-Limit: 100\nRatelimit-Name: burst_traffic_per_user_free_plan\nRatelimit-Observed: 19\nRatelimit-Remaining: 81\nServer: cloudflare\nStrict-Transport-Security: max-age=31536000\nVary: Origin\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nX-Next-Page: \nX-Page: 1\nX-Per-Page: 100\nX-Prev-Page: \nX-Total: 1\nX-Total-Pages: 1\n\n[{\"id\":100,\"iid\":4,\"project_id\":1,\"title\":\"Segunda issue\",\"description\":\"Outra\",\"state\":\"opened\",\"created_at\":\"2026-12-20T16:28:58.948Z\",\"updated_at\":\"2026-12-20T16:28:58.948Z\",\"closed_at\":null,\"closed_by\":null,\"labels\":[],\"milestone\":null,\"assignees\":[],\"author\":{\"id\":2,\"username\":\"pessoa\",\"public_email\":null,\"name\":\"Pessoa de Teste\",\"state\":\"active\",\"locked\":false,\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"web_url\":\"https://gitlab.com/pessoa\"},\"type\":\"ISSUE\",\"assignee\":null,\"user_notes_count\":0,\"merge_requests_count\":0,\"upvotes\":0,\"downvotes\":0,\"start_date\":null,\"due_date\":null,\"confidential\":false,\"discussion_locked\":null,\"issue_type\":\"issue\",\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/4\",\"time_stats\":{\"time_estimate\":0,\"total_time_spent\":0,\"human_time_estimate\":null,\"human_total_time_spent\":null},\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"blocking_issues_count\":0,\"has_tasks\":true,\"task_status\":\"0 of 0 checklist items completed\",\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/4\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/4/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/4/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\",\"closed_as_duplicate_of\":null},\"references\":{\"short\":\"#4\",\"relative\":\"#4\",\"full\":\"pessoa/teste#4\"},\"severity\":\"UNKNOWN\",\"moved_to_id\":null,\"imported\":false,\"imported_from\":\"none\",\"service_desk_reply_to\":null}]",
  "stderr": ""
 },
 "gitlab-api-missing": {
  "argv": [
   "glab",
   "api",
   "--hostname",
   "gitlab.com",
   "-i",
   "projects/pessoa%2Fteste/issues/999999"
  ],
  "exitCode": 1,
  "stdout": "HTTP/2.0 404 Not Found\nCache-Control: no-store, private, max-age=0\nCf-Cache-Status: BYPASS\nContent-Length: 27\nContent-Security-Policy: default-src 'none'\nContent-Type: application/json\nRatelimit-Limit: 100\nRatelimit-Name: burst_traffic_per_user_free_plan\nRatelimit-Observed: 20\nRatelimit-Remaining: 80\nServer: cloudflare\nStrict-Transport-Security: max-age=31536000\nVary: Origin\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\n\n{\"message\":\"404 Not found\"}",
  "stderr": "glab: 404 Not found (HTTP 404)\n"
 },
 "gitlab-auth-status": {
  "argv": [
   "glab",
   "auth",
   "status",
   "--hostname",
   "gitlab.com"
  ],
  "exitCode": 0,
  "stdout": "",
  "stderr": "gitlab.com\n  ✓ Logged in to gitlab.com as pessoa (keyring)\n  ✓ Git operations for gitlab.com configured to use https protocol.\n  ✓ API calls for gitlab.com are made over https protocol.\n  ✓ REST API Endpoint: https://gitlab.com/api/v4/\n  ✓ GraphQL Endpoint: https://gitlab.com/api/graphql/\n  ✓ Token found in operating system keyring: **************************\n"
 },
 "gitlab-issue-close-missing": {
  "argv": [
   "glab",
   "issue",
   "close",
   "999999",
   "-R",
   "gitlab.com/pessoa/teste"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "          \n   ERROR  \n          \n  404 Not Found.                                                                                                      \n\n"
 },
 "gitlab-issue-close": {
  "argv": [
   "glab",
   "issue",
   "close",
   "3",
   "-R",
   "gitlab.com/pessoa/teste"
  ],
  "exitCode": 0,
  "stdout": "- Closing issue...\n✓ Closed issue #3\nhttps://gitlab.com/pessoa/teste/-/work_items/3\n",
  "stderr": ""
 },
 "gitlab-issue-create": {
  "argv": [
   "glab",
   "issue",
   "create",
   "-R",
   "gitlab.com/pessoa/teste",
   "--title",
   "Problema do manual",
   "--description=-começa com hífen\n\n<!-- ec-studio:manual-problema 03:7e81f050b9d2 -->",
   "--label",
   "manual-tecnico,urgência: alta",
   "--yes"
  ],
  "exitCode": 0,
  "stdout": "https://gitlab.com/pessoa/teste/-/work_items/3\n",
  "stderr": "- Creating issue in pessoa/teste\n"
 },
 "gitlab-issue-list-label": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-O",
   "json",
   "--label",
   "manual-tecnico",
   "--all",
   "--per-page",
   "100",
   "--page",
   "1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:57.645Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":null,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":false,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null}]\n",
  "stderr": ""
 },
 "gitlab-issue-list-noissues": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-O",
   "json",
   "--per-page",
   "100",
   "--page",
   "1"
  ],
  "exitCode": 0,
  "stdout": "[]\n",
  "stderr": ""
 },
 "gitlab-issue-list": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-O",
   "json",
   "--order",
   "created_at",
   "--sort",
   "desc",
   "--per-page",
   "100",
   "--page",
   "1"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":100,\"iid\":4,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"Outra\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:58.948Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Segunda issue\",\"created_at\":\"2026-12-20T16:28:58.948Z\",\"moved_to_id\":0,\"lock_version\":null,\"labels\":[],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/4\",\"references\":{\"short\":\"#4\",\"relative\":\"#4\",\"full\":\"pessoa/teste#4\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":false,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/4\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/4/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/4/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null},{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:57.645Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":null,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":false,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null}]\n",
  "stderr": ""
 },
 "gitlab-issue-note-missing": {
  "argv": [
   "glab",
   "issue",
   "note",
   "999999",
   "-R",
   "gitlab.com/pessoa/teste",
   "-m",
   "x"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "          \n   ERROR  \n          \n  404 Not Found.                                                                                                      \n\n"
 },
 "gitlab-issue-note": {
  "argv": [
   "glab",
   "issue",
   "note",
   "3",
   "-R",
   "gitlab.com/pessoa/teste",
   "-m",
   "Resolvida pela change OpenSpec `x` (arquivada)."
  ],
  "exitCode": 0,
  "stdout": "https://gitlab.com/pessoa/teste/-/work_items/3#note_100\n",
  "stderr": ""
 },
 "gitlab-issue-recent": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-O",
   "json",
   "--author",
   "pessoa",
   "--created-after",
   "-10m",
   "--per-page",
   "50"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":100,\"iid\":4,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"Outra\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:58.948Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Segunda issue\",\"created_at\":\"2026-12-20T16:28:58.948Z\",\"moved_to_id\":0,\"lock_version\":null,\"labels\":[],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/4\",\"references\":{\"short\":\"#4\",\"relative\":\"#4\",\"full\":\"pessoa/teste#4\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":false,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/4\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/4/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/4/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null},{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:57.645Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":null,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":false,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null}]\n",
  "stderr": ""
 },
 "gitlab-issue-view-closed": {
  "argv": [
   "glab",
   "issue",
   "view",
   "3",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"closed\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:29:11.41Z\",\"closed_at\":\"2026-12-20T16:29:11.228Z\",\"closed_by\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":0,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":true,\"user_notes_count\":1,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null}\n",
  "stderr": ""
 },
 "gitlab-issue-view-comments": {
  "argv": [
   "glab",
   "issue",
   "view",
   "3",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json",
   "--comments"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:57.645Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":0,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":true,\"user_notes_count\":1,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null,\"Notes\":[{\"id\":102,\"type\":\"\",\"body\":\"Resolvida pela change OpenSpec `x` (arquivada).\",\"attachment\":\"\",\"title\":\"\",\"file_name\":\"\",\"author\":{\"id\":2,\"username\":\"pessoa\",\"email\":\"\",\"name\":\"Pessoa de Teste\",\"state\":\"active\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"web_url\":\"https://gitlab.com/pessoa\"},\"system\":false,\"created_at\":\"2026-12-20T16:29:06.495Z\",\"updated_at\":\"2026-12-20T16:29:06.495Z\",\"expires_at\":null,\"commit_id\":\"\",\"position\":null,\"noteable_id\":101,\"noteable_type\":\"Issue\",\"project_id\":1,\"noteable_iid\":3,\"resolvable\":false,\"resolved\":false,\"resolved_at\":null,\"resolved_by\":{\"id\":0,\"username\":\"\",\"email\":\"\",\"name\":\"\",\"state\":\"\",\"avatar_url\":\"\",\"web_url\":\"\"},\"internal\":false,\"confidential\":false}]}\n",
  "stderr": ""
 },
 "gitlab-issue-view-missing": {
  "argv": [
   "glab",
   "issue",
   "view",
   "999999",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json"
  ],
  "exitCode": 1,
  "stdout": "{\"error\":{\"message\":\"404 Not Found\"}}\n",
  "stderr": "          \n   ERROR  \n          \n  404 Not Found.                                                                                                      \n\n"
 },
 "gitlab-issue-view": {
  "argv": [
   "glab",
   "issue",
   "view",
   "3",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json",
   "--comments"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":101,\"iid\":3,\"external_id\":\"\",\"state\":\"opened\",\"description\":\"-começa com hífen\\n\\n\\u003c!-- ec-studio:manual-problema 03:7e81f050b9d2 --\\u003e\",\"health_status\":\"\",\"author\":{\"id\":2,\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"name\":\"Pessoa de Teste\",\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"username\":\"pessoa\"},\"milestone\":null,\"project_id\":1,\"assignees\":[],\"updated_at\":\"2026-12-20T16:28:57.645Z\",\"closed_at\":null,\"closed_by\":null,\"title\":\"Problema do manual\",\"created_at\":\"2026-12-20T16:28:57.645Z\",\"moved_to_id\":0,\"lock_version\":0,\"labels\":[\"manual-tecnico\",\"urgência: alta\"],\"label_details\":null,\"upvotes\":0,\"downvotes\":0,\"due_date\":null,\"web_url\":\"https://gitlab.com/pessoa/teste/-/work_items/3\",\"references\":{\"short\":\"#3\",\"relative\":\"#3\",\"full\":\"pessoa/teste#3\"},\"time_stats\":{\"human_time_estimate\":\"\",\"human_total_time_spent\":\"\",\"time_estimate\":0,\"total_time_spent\":0},\"confidential\":false,\"weight\":0,\"discussion_locked\":false,\"issue_type\":\"issue\",\"subscribed\":true,\"user_notes_count\":0,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1/issues/3\",\"notes\":\"https://gitlab.com/api/v4/projects/1/issues/3/notes\",\"award_emoji\":\"https://gitlab.com/api/v4/projects/1/issues/3/award_emoji\",\"project\":\"https://gitlab.com/api/v4/projects/1\"},\"issue_link_id\":0,\"merge_requests_count\":0,\"epic_issue_id\":0,\"epic\":null,\"iteration\":null,\"task_completion_status\":{\"count\":0,\"completed_count\":0},\"service_desk_reply_to\":\"\",\"assignee\":null,\"Notes\":null}\n",
  "stderr": ""
 },
 "gitlab-label-create-again": {
  "argv": [
   "glab",
   "label",
   "create",
   "-R",
   "gitlab.com/pessoa/teste",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "          \n   ERROR  \n          \n  POST https://gitlab.com/api/v4/projects/pessoa%2Fteste/labels: 409 {message: Label already exists}.                \n\n"
 },
 "gitlab-label-create": {
  "argv": [
   "glab",
   "label",
   "create",
   "-R",
   "gitlab.com/pessoa/teste",
   "--name",
   "manual-tecnico",
   "--color",
   "#5319e7",
   "--description",
   "Problema do manual técnico"
  ],
  "exitCode": 0,
  "stdout": "Created label: manual-tecnico\nWith color: #5319e7\n",
  "stderr": ""
 },
 "gitlab-label-list-empty": {
  "argv": [
   "glab",
   "label",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json",
   "--per-page",
   "100"
  ],
  "exitCode": 0,
  "stdout": "[]\n",
  "stderr": ""
 },
 "gitlab-label-list": {
  "argv": [
   "glab",
   "label",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json",
   "--per-page",
   "100"
  ],
  "exitCode": 0,
  "stdout": "[{\"id\":103,\"name\":\"manual-tecnico\",\"color\":\"#5319e7\",\"text_color\":\"#FFFFFF\",\"description\":\"Problema do manual técnico\",\"open_issues_count\":0,\"closed_issues_count\":0,\"open_merge_requests_count\":0,\"subscribed\":false,\"priority\":null,\"is_project_label\":true,\"archived\":false},{\"id\":104,\"name\":\"urgência: alta\",\"color\":\"#d93f0b\",\"text_color\":\"#FFFFFF\",\"description\":\"Urgência alta\",\"open_issues_count\":0,\"closed_issues_count\":0,\"open_merge_requests_count\":0,\"subscribed\":false,\"priority\":null,\"is_project_label\":true,\"archived\":false}]\n",
  "stderr": ""
 },
 "gitlab-no-login-config": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.com/pessoa/teste",
   "-O",
   "json"
  ],
  "exitCode": 1,
  "stdout": "{\"error\":{\"message\":\"GET https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues: 401 {message: 401 Unauthorized}\"}}\n",
  "stderr": "          \n   ERROR  \n          \n  GET https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues: 401 {message: 401 Unauthorized}.                     \n\n"
 },
 "gitlab-no-login-host": {
  "argv": [
   "glab",
   "issue",
   "list",
   "-R",
   "gitlab.example.test/grupo/projeto",
   "-O",
   "json"
  ],
  "exitCode": 1,
  "stdout": "{\"error\":{\"message\":\"404 Not Found\"}}\n",
  "stderr": "          \n   ERROR  \n          \n  404 Not Found.                                                                                                      \n\n"
 },
 "gitlab-repo-view-missing": {
  "argv": [
   "glab",
   "repo",
   "view",
   "-R",
   "gitlab.com/pessoa/nao-existe-ec",
   "-F",
   "json"
  ],
  "exitCode": 1,
  "stdout": "{\"error\":{\"message\":\"404 Not Found\"}}\n",
  "stderr": "          \n   ERROR  \n          \n  Failed to retrieve project information.                                                                             \n  404 Not Found.                                                                                                      \n\n"
 },
 "gitlab-repo-view-noissues": {
  "argv": [
   "glab",
   "repo",
   "view",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":1,\"description\":\"\",\"default_branch\":\"main\",\"visibility\":\"private\",\"ssh_url_to_repo\":\"git@gitlab.com:pessoa/teste.git\",\"http_url_to_repo\":\"https://gitlab.com/pessoa/teste.git\",\"web_url\":\"https://gitlab.com/pessoa/teste\",\"readme_url\":\"https://gitlab.com/pessoa/teste/-/blob/main/README.md\",\"topics\":[],\"owner\":{\"id\":2,\"username\":\"pessoa\",\"email\":\"\",\"name\":\"Pessoa de Teste\",\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"created_at\":null,\"bio\":\"\",\"bot\":false,\"location\":\"\",\"public_email\":\"\",\"skype\":\"\",\"linkedin\":\"\",\"twitter\":\"\",\"discord\":\"\",\"website_url\":\"\",\"github\":\"\",\"organization\":\"\",\"job_title\":\"\",\"pronouns\":\"\",\"work_information\":\"\",\"local_time\":\"\",\"extern_uid\":\"\",\"provider\":\"\",\"theme_id\":0,\"last_activity_on\":null,\"color_scheme_id\":0,\"is_admin\":false,\"is_auditor\":false,\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"can_create_group\":false,\"can_create_project\":false,\"can_create_organization\":false,\"projects_limit\":0,\"current_sign_in_at\":null,\"current_sign_in_ip\":null,\"last_sign_in_at\":null,\"last_sign_in_ip\":null,\"confirmed_at\":null,\"two_factor_enabled\":false,\"note\":\"\",\"identities\":null,\"scim_identities\":null,\"external\":false,\"private_profile\":false,\"commit_email\":\"\",\"preferred_language\":\"\",\"shared_runners_minutes_limit\":0,\"extra_shared_runners_minutes_limit\":0,\"using_license_seat\":false,\"custom_attributes\":null,\"namespace_id\":0,\"locked\":false,\"created_by\":null},\"name\":\"teste\",\"name_with_namespace\":\"Pessoa de Teste / teste\",\"path\":\"teste\",\"path_with_namespace\":\"pessoa/teste\",\"open_issues_count\":0,\"resolve_outdated_diff_discussions\":false,\"container_expiration_policy\":{\"cadence\":\"1d\",\"keep_n\":10,\"older_than\":\"90d\",\"name_regex\":\".*\",\"name_regex_keep\":\"\",\"enabled\":false,\"next_run_at\":\"2026-12-21T16:17:39.655Z\",\"name_regex_delete\":\"\"},\"container_registry_access_level\":\"enabled\",\"container_registry_image_prefix\":\"registry.gitlab.com/pessoa/teste\",\"created_at\":\"2026-12-20T16:17:39.641Z\",\"updated_at\":\"2026-12-20T16:17:40.936Z\",\"last_activity_at\":\"2026-12-20T16:17:39.571Z\",\"creator_id\":2,\"namespace\":{\"id\":105,\"name\":\"Pessoa de Teste\",\"path\":\"pessoa\",\"kind\":\"user\",\"full_path\":\"pessoa\",\"parent_id\":0,\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"web_url\":\"https://gitlab.com/pessoa\"},\"permissions\":{\"project_access\":{\"access_level\":50,\"notification_level\":\"global\"},\"group_access\":null},\"marked_for_deletion_on\":null,\"empty_repo\":false,\"archived\":false,\"avatar_url\":\"\",\"license_url\":\"\",\"license\":null,\"shared_runners_enabled\":true,\"group_runners_enabled\":true,\"resource_group_default_process_mode\":\"unordered\",\"runner_token_expiration_interval\":0,\"forks_count\":0,\"star_count\":0,\"runners_token\":\"redigido\",\"ci_display_pipeline_variables\":false,\"allow_merge_on_skipped_pipeline\":false,\"allow_pipeline_trigger_approve_deployment\":false,\"only_allow_merge_if_pipeline_succeeds\":false,\"only_allow_merge_if_all_discussions_are_resolved\":false,\"only_allow_merge_if_all_status_checks_passed\":false,\"remove_source_branch_after_merge\":true,\"prevent_merge_without_jira_issue\":false,\"printing_merge_request_link_enabled\":true,\"lfs_enabled\":true,\"max_artifacts_size\":0,\"repository_storage\":\"\",\"request_access_enabled\":true,\"merge_method\":\"merge\",\"can_create_merge_request_in\":true,\"forked_from_project\":null,\"mirror\":false,\"mirror_user_id\":0,\"mirror_trigger_builds\":false,\"only_mirror_protected_branches\":false,\"mirror_overwrites_diverged_branches\":false,\"service_desk_enabled\":true,\"service_desk_address\":\"\",\"issues_access_level\":\"disabled\",\"releases_access_level\":\"enabled\",\"repository_access_level\":\"enabled\",\"merge_requests_access_level\":\"enabled\",\"forking_access_level\":\"enabled\",\"wiki_access_level\":\"enabled\",\"builds_access_level\":\"enabled\",\"snippets_access_level\":\"enabled\",\"pages_access_level\":\"private\",\"operations_access_level\":\"\",\"analytics_access_level\":\"enabled\",\"environments_access_level\":\"enabled\",\"feature_flags_access_level\":\"enabled\",\"infrastructure_access_level\":\"enabled\",\"monitor_access_level\":\"enabled\",\"package_registry_access_level\":\"enabled\",\"autoclose_referenced_issues\":true,\"suggestion_commit_message\":\"\",\"squash_option\":\"default_off\",\"automatic_rebase_enabled\":false,\"enforce_auth_checks_on_uploads\":true,\"shared_with_groups\":[],\"statistics\":null,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1\",\"issues\":\"\",\"merge_requests\":\"https://gitlab.com/api/v4/projects/1/merge_requests\",\"repo_branches\":\"https://gitlab.com/api/v4/projects/1/repository/branches\",\"labels\":\"https://gitlab.com/api/v4/projects/1/labels\",\"events\":\"https://gitlab.com/api/v4/projects/1/events\",\"members\":\"https://gitlab.com/api/v4/projects/1/members\",\"cluster_agents\":\"https://gitlab.com/api/v4/projects/1/cluster_agents\"},\"import_url\":\"\",\"import_type\":\"\",\"import_status\":\"none\",\"import_error\":\"\",\"ci_default_git_depth\":20,\"ci_forward_deployment_enabled\":true,\"ci_forward_deployment_rollback_allowed\":true,\"ci_push_repository_for_job_token_allowed\":false,\"ci_id_token_sub_claim_components\":[\"project_path\",\"ref_type\",\"ref\"],\"ci_separated_caches\":true,\"ci_job_token_scope_enabled\":false,\"ci_opt_in_jwt\":false,\"ci_allow_fork_pipelines_to_run_in_parent_project\":true,\"ci_restrict_pipeline_cancellation_role\":\"\",\"public_jobs\":true,\"build_timeout\":3600,\"auto_cancel_pending_pipelines\":\"enabled\",\"ci_config_path\":\"\",\"custom_attributes\":null,\"compliance_frameworks\":[],\"build_coverage_regex\":\"\",\"issues_template\":\"\",\"merge_requests_template\":\"\",\"issue_branch_template\":\"\",\"keep_latest_artifact\":true,\"merge_pipelines_enabled\":false,\"merge_trains_enabled\":false,\"merge_trains_skip_train_allowed\":false,\"merge_train_enforcement\":\"\",\"ci_pipeline_variables_minimum_override_role\":\"no_one_allowed\",\"merge_commit_template\":\"\",\"squash_commit_template\":\"\",\"auto_devops_deploy_strategy\":\"continuous\",\"auto_devops_enabled\":false,\"build_git_strategy\":\"fetch\",\"emails_enabled\":true,\"external_authorization_classification_label\":\"\",\"requirements_enabled\":false,\"requirements_access_level\":\"enabled\",\"reviewer_assignment_strategy\":\"\",\"security_and_compliance_enabled\":true,\"security_and_compliance_access_level\":\"private\",\"mr_default_target_self\":false,\"mr_default_title_template\":\"\",\"model_experiments_access_level\":\"private\",\"model_registry_access_level\":\"private\",\"pre_receive_secret_detection_enabled\":false,\"auto_duo_code_review_enabled\":false,\"protect_merge_request_pipelines\":true,\"merge_request_title_regex\":\"\",\"merge_request_title_regex_description\":\"\",\"cicd_catalog_enabled\":false,\"packages_enabled\":true,\"tag_list\":[],\"issues_enabled\":false,\"merge_requests_enabled\":true,\"approvals_before_merge\":0,\"jobs_enabled\":true,\"wiki_enabled\":true,\"snippets_enabled\":true,\"container_registry_enabled\":true,\"marked_for_deletion_at\":null,\"restrict_user_defined_variables\":true,\"emails_disabled\":false,\"public_builds\":false}\n",
  "stderr": ""
 },
 "gitlab-repo-view": {
  "argv": [
   "glab",
   "repo",
   "view",
   "-R",
   "gitlab.com/pessoa/teste",
   "-F",
   "json"
  ],
  "exitCode": 0,
  "stdout": "{\"id\":1,\"description\":\"\",\"default_branch\":\"main\",\"visibility\":\"private\",\"ssh_url_to_repo\":\"git@gitlab.com:pessoa/teste.git\",\"http_url_to_repo\":\"https://gitlab.com/pessoa/teste.git\",\"web_url\":\"https://gitlab.com/pessoa/teste\",\"readme_url\":\"https://gitlab.com/pessoa/teste/-/blob/main/README.md\",\"topics\":[],\"owner\":{\"id\":2,\"username\":\"pessoa\",\"email\":\"\",\"name\":\"Pessoa de Teste\",\"state\":\"active\",\"web_url\":\"https://gitlab.com/pessoa\",\"created_at\":null,\"bio\":\"\",\"bot\":false,\"location\":\"\",\"public_email\":\"\",\"skype\":\"\",\"linkedin\":\"\",\"twitter\":\"\",\"discord\":\"\",\"website_url\":\"\",\"github\":\"\",\"organization\":\"\",\"job_title\":\"\",\"pronouns\":\"\",\"work_information\":\"\",\"local_time\":\"\",\"extern_uid\":\"\",\"provider\":\"\",\"theme_id\":0,\"last_activity_on\":null,\"color_scheme_id\":0,\"is_admin\":false,\"is_auditor\":false,\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"can_create_group\":false,\"can_create_project\":false,\"can_create_organization\":false,\"projects_limit\":0,\"current_sign_in_at\":null,\"current_sign_in_ip\":null,\"last_sign_in_at\":null,\"last_sign_in_ip\":null,\"confirmed_at\":null,\"two_factor_enabled\":false,\"note\":\"\",\"identities\":null,\"scim_identities\":null,\"external\":false,\"private_profile\":false,\"commit_email\":\"\",\"preferred_language\":\"\",\"shared_runners_minutes_limit\":0,\"extra_shared_runners_minutes_limit\":0,\"using_license_seat\":false,\"custom_attributes\":null,\"namespace_id\":0,\"locked\":false,\"created_by\":null},\"name\":\"teste\",\"name_with_namespace\":\"Pessoa de Teste / teste\",\"path\":\"teste\",\"path_with_namespace\":\"pessoa/teste\",\"open_issues_count\":0,\"resolve_outdated_diff_discussions\":false,\"container_expiration_policy\":{\"cadence\":\"1d\",\"keep_n\":10,\"older_than\":\"90d\",\"name_regex\":\".*\",\"name_regex_keep\":\"\",\"enabled\":false,\"next_run_at\":\"2026-12-21T16:17:39.655Z\",\"name_regex_delete\":\"\"},\"container_registry_access_level\":\"enabled\",\"container_registry_image_prefix\":\"registry.gitlab.com/pessoa/teste\",\"created_at\":\"2026-12-20T16:17:39.641Z\",\"updated_at\":\"2026-12-20T16:17:40.936Z\",\"last_activity_at\":\"2026-12-20T16:17:39.571Z\",\"creator_id\":2,\"namespace\":{\"id\":105,\"name\":\"Pessoa de Teste\",\"path\":\"pessoa\",\"kind\":\"user\",\"full_path\":\"pessoa\",\"parent_id\":0,\"avatar_url\":\"https://gravatar.example.test/avatar\\u0026d=identicon\",\"web_url\":\"https://gitlab.com/pessoa\"},\"permissions\":{\"project_access\":{\"access_level\":50,\"notification_level\":\"global\"},\"group_access\":null},\"marked_for_deletion_on\":null,\"empty_repo\":false,\"archived\":false,\"avatar_url\":\"\",\"license_url\":\"\",\"license\":null,\"shared_runners_enabled\":true,\"group_runners_enabled\":true,\"resource_group_default_process_mode\":\"unordered\",\"runner_token_expiration_interval\":0,\"forks_count\":0,\"star_count\":0,\"runners_token\":\"redigido\",\"ci_display_pipeline_variables\":false,\"allow_merge_on_skipped_pipeline\":false,\"allow_pipeline_trigger_approve_deployment\":false,\"only_allow_merge_if_pipeline_succeeds\":false,\"only_allow_merge_if_all_discussions_are_resolved\":false,\"only_allow_merge_if_all_status_checks_passed\":false,\"remove_source_branch_after_merge\":true,\"prevent_merge_without_jira_issue\":false,\"printing_merge_request_link_enabled\":true,\"lfs_enabled\":true,\"max_artifacts_size\":0,\"repository_storage\":\"\",\"request_access_enabled\":true,\"merge_method\":\"merge\",\"can_create_merge_request_in\":true,\"forked_from_project\":null,\"mirror\":false,\"mirror_user_id\":0,\"mirror_trigger_builds\":false,\"only_mirror_protected_branches\":false,\"mirror_overwrites_diverged_branches\":false,\"service_desk_enabled\":true,\"service_desk_address\":\"contact-project+pessoa-teste-1-issue-@incoming.gitlab.com\",\"issues_access_level\":\"enabled\",\"releases_access_level\":\"enabled\",\"repository_access_level\":\"enabled\",\"merge_requests_access_level\":\"enabled\",\"forking_access_level\":\"enabled\",\"wiki_access_level\":\"enabled\",\"builds_access_level\":\"enabled\",\"snippets_access_level\":\"enabled\",\"pages_access_level\":\"private\",\"operations_access_level\":\"\",\"analytics_access_level\":\"enabled\",\"environments_access_level\":\"enabled\",\"feature_flags_access_level\":\"enabled\",\"infrastructure_access_level\":\"enabled\",\"monitor_access_level\":\"enabled\",\"package_registry_access_level\":\"enabled\",\"autoclose_referenced_issues\":true,\"suggestion_commit_message\":\"\",\"squash_option\":\"default_off\",\"automatic_rebase_enabled\":false,\"enforce_auth_checks_on_uploads\":true,\"shared_with_groups\":[],\"statistics\":null,\"_links\":{\"self\":\"https://gitlab.com/api/v4/projects/1\",\"issues\":\"https://gitlab.com/api/v4/projects/1/issues\",\"merge_requests\":\"https://gitlab.com/api/v4/projects/1/merge_requests\",\"repo_branches\":\"https://gitlab.com/api/v4/projects/1/repository/branches\",\"labels\":\"https://gitlab.com/api/v4/projects/1/labels\",\"events\":\"https://gitlab.com/api/v4/projects/1/events\",\"members\":\"https://gitlab.com/api/v4/projects/1/members\",\"cluster_agents\":\"https://gitlab.com/api/v4/projects/1/cluster_agents\"},\"import_url\":\"\",\"import_type\":\"\",\"import_status\":\"none\",\"import_error\":\"\",\"ci_default_git_depth\":20,\"ci_forward_deployment_enabled\":true,\"ci_forward_deployment_rollback_allowed\":true,\"ci_push_repository_for_job_token_allowed\":false,\"ci_id_token_sub_claim_components\":[\"project_path\",\"ref_type\",\"ref\"],\"ci_separated_caches\":true,\"ci_job_token_scope_enabled\":false,\"ci_opt_in_jwt\":false,\"ci_allow_fork_pipelines_to_run_in_parent_project\":true,\"ci_restrict_pipeline_cancellation_role\":\"\",\"public_jobs\":true,\"build_timeout\":3600,\"auto_cancel_pending_pipelines\":\"enabled\",\"ci_config_path\":\"\",\"custom_attributes\":null,\"compliance_frameworks\":[],\"build_coverage_regex\":\"\",\"issues_template\":\"\",\"merge_requests_template\":\"\",\"issue_branch_template\":\"\",\"keep_latest_artifact\":true,\"merge_pipelines_enabled\":false,\"merge_trains_enabled\":false,\"merge_trains_skip_train_allowed\":false,\"merge_train_enforcement\":\"\",\"ci_pipeline_variables_minimum_override_role\":\"no_one_allowed\",\"merge_commit_template\":\"\",\"squash_commit_template\":\"\",\"auto_devops_deploy_strategy\":\"continuous\",\"auto_devops_enabled\":false,\"build_git_strategy\":\"fetch\",\"emails_enabled\":true,\"external_authorization_classification_label\":\"\",\"requirements_enabled\":false,\"requirements_access_level\":\"enabled\",\"reviewer_assignment_strategy\":\"\",\"security_and_compliance_enabled\":true,\"security_and_compliance_access_level\":\"private\",\"mr_default_target_self\":false,\"mr_default_title_template\":\"\",\"model_experiments_access_level\":\"private\",\"model_registry_access_level\":\"private\",\"pre_receive_secret_detection_enabled\":false,\"auto_duo_code_review_enabled\":false,\"protect_merge_request_pipelines\":true,\"merge_request_title_regex\":\"\",\"merge_request_title_regex_description\":\"\",\"cicd_catalog_enabled\":false,\"packages_enabled\":true,\"tag_list\":[],\"issues_enabled\":true,\"merge_requests_enabled\":true,\"approvals_before_merge\":0,\"jobs_enabled\":true,\"wiki_enabled\":true,\"snippets_enabled\":true,\"container_registry_enabled\":true,\"marked_for_deletion_at\":null,\"restrict_user_defined_variables\":true,\"emails_disabled\":false,\"public_builds\":false}\n",
  "stderr": ""
 },
 "gitlab-version": {
  "argv": [
   "glab",
   "--version"
  ],
  "exitCode": 0,
  "stdout": "glab 1.140.0 (4f7fcdcd0)\n",
  "stderr": ""
 },
 "sintetico-gitlab-issue-create-422": {
  "argv": [
   "glab",
   "issue",
   "create"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "          \n   ERROR  \n          \n  POST https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues: 422 {message: Validation Failed}.\n\n"
 },
 "sintetico-gitlab-issue-create-429": {
  "argv": [
   "glab",
   "issue",
   "create"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "          \n   ERROR  \n          \n  POST https://gitlab.com/api/v4/projects/pessoa%2Fteste/issues: 429 {message: 429 Too Many Requests}.\n\n"
 },
 "sintetico-tea-sem-api": {
  "argv": [
   "tea",
   "api"
  ],
  "exitCode": 3,
  "stdout": "",
  "stderr": "No help topic for 'api'\n"
 },
 "sintetico-tea-sem-labels-create": {
  "argv": [
   "tea",
   "labels",
   "create"
  ],
  "exitCode": 1,
  "stdout": "",
  "stderr": "Error: not yet implemented\n"
 }
}

export const HOSTS_TSV: string = "# URL do remoto\thost normalizado\tcaminho do repositório\tprovedor sem escolha nem login (? = pergunta)\n# Lido pelos testes do painel (tests/forge.test.ts) e por scripts/test-scripts.sh (release.sh): as duas detecções não divergem (design D7).\ngit@github.com:acme/app.git\tgithub.com\tacme/app\tgithub\nhttps://github.com/acme/app.git\tgithub.com\tacme/app\tgithub\nhttps://github.com/acme/app\tgithub.com\tacme/app\tgithub\nssh://git@github.com/acme/app.git\tgithub.com\tacme/app\tgithub\nhttps://user@GitHub.com/Acme/App.git\tgithub.com\tAcme/App\tgithub\ngit@gitlab.com:acme/app.git\tgitlab.com\tacme/app\tgitlab\ngit@gitlab.com:acme/web/app.git\tgitlab.com\tacme/web/app\tgitlab\nhttps://gitlab.com/acme/web/app.git\tgitlab.com\tacme/web/app\tgitlab\nhttps://gitlab.com:443/acme/app.git\tgitlab.com\tacme/app\tgitlab\nssh://git@gitlab.com:2222/acme/app.git\tgitlab.com\tacme/app\tgitlab\nhttps://git.empresa.com/acme/app.git\tgit.empresa.com\tacme/app\t?\nhttps://git.empresa.com:8443/acme/app.git\tgit.empresa.com:8443\tacme/app\t?\nhttp://localhost:3000/ecadmin/ec-teste.git\tlocalhost:3000\tecadmin/ec-teste\t?\nssh://git@code.acme.dev:2222/x/y.git\tcode.acme.dev\tx/y\t?\ngit@CODE.acme.dev:x/y.git\tcode.acme.dev\tx/y\t?\nhttps://code.acme.dev/git/x/y/\tcode.acme.dev\tgit/x/y\t?\n"

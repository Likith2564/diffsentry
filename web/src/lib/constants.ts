export const REPO_URL = "https://github.com/Likith2564/diffsentry";

/** True for the static showcase build: sample data, no backend. */
export const IS_DEMO = import.meta.env.VITE_DEMO === "true";

const APP_SLUG = import.meta.env.VITE_GITHUB_APP_SLUG;

export const GITHUB_APP_INSTALL_URL = APP_SLUG
  ? `https://github.com/apps/${APP_SLUG}/installations/new`
  : `${REPO_URL}#getting-started`;

export function githubInstallationSettingsUrl(installationId: number): string {
  return IS_DEMO ? REPO_URL : `https://github.com/settings/installations/${installationId}`;
}

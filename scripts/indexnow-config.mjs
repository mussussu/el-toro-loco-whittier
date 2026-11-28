export const indexNowKey = "947b0a43b133420eb6b27813f4bfb775";
export const indexNowKeyPath = `/${indexNowKey}.txt`;
export const deploymentHeader = "X-IndexNow-Deployment";
export const previousDeploymentHeader = "X-IndexNow-Previous-Deployment";

export async function indexNowHeaders() {
  const { VERCEL, VERCEL_ENV, VERCEL_GIT_COMMIT_SHA, VERCEL_GIT_PREVIOUS_SHA } = process.env;
  const validSha = /^[a-f0-9]{40}$/;
  if (VERCEL !== "1" || VERCEL_ENV !== "production" || !VERCEL_GIT_COMMIT_SHA || !validSha.test(VERCEL_GIT_COMMIT_SHA)) {
    return [];
  }

  const headers = [{ key: deploymentHeader, value: VERCEL_GIT_COMMIT_SHA }];
  if (VERCEL_GIT_PREVIOUS_SHA && validSha.test(VERCEL_GIT_PREVIOUS_SHA)) {
    headers.push({ key: previousDeploymentHeader, value: VERCEL_GIT_PREVIOUS_SHA });
  }

  return [{ source: indexNowKeyPath, headers }];
}

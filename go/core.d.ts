export function handle(
  request: Request,
  env: { FIREBASE_PROJECT_ID: string; FIREBASE_API_KEY: string; HOME_URL?: string },
  waitUntil: (p: Promise<unknown>) => void,
): Promise<Response>;

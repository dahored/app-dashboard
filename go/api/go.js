import { waitUntil } from '@vercel/functions';
import { handle } from '../core.js';

export function GET(request) {
  return handle(request, process.env, waitUntil);
}

export const HEAD = GET;

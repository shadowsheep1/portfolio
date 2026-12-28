import live from '../data/live.json';

export function GET() {
  return Response.json(live.io);
}

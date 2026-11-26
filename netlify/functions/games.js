import { connectDatabase } from '../../server/database.js';
import { games } from '../../server/models.js';

export default async (request) => {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }

  try {
    await connectDatabase();
    return Response.json(await games.find().lean());
  } catch (error) {
    console.error('Games API error:', error.name);
    return Response.json({ error: 'Unable to process the request. Please try again later.' }, { status: 500 });
  }
};

export const config = { path: '/api/games' };

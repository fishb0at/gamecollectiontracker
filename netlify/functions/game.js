import mongoose from 'mongoose';
import { connectDatabase } from '../../server/database.js';
import { games } from '../../server/models.js';

export default async (request) => {
  if (!['POST', 'PUT', 'DELETE'].includes(request.method)) {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'POST, PUT, DELETE' },
    });
  }

  try {
    await connectDatabase();

    if (request.method === 'POST') {
      const item = new games(await request.json());
      await item.save();
      return Response.json(item, { status: 201 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return Response.json({ error: "Missing 'id' parameter." }, { status: 400 });

    if (request.method === 'DELETE') {
      const item = await games.findByIdAndDelete(id);
      if (!item) return Response.json({ error: 'Game not found.' }, { status: 404 });
      return Response.json({ message: 'Game deleted successfully.', id: item._id });
    }

    const item = await games.findOneAndReplace(
      { _id: id },
      await request.json(),
      { returnDocument: 'after', runValidators: true },
    );
    if (!item) return Response.json({ error: 'Game not found.' }, { status: 404 });
    return Response.json(item);
  } catch (error) {
    console.error('Games API error:', error.name, error.message);
    if (error instanceof mongoose.Error.ValidationError) {
      return Response.json({ error: 'Validation failed, check game fields.' }, { status: 400 });
    }
    if (error instanceof mongoose.Error.CastError) {
      return Response.json({ error: 'Cast error, check ID format.' }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
    }
    return Response.json({ error: 'Server error.' }, { status: 500 });
  }
};

export const config = { path: '/api/game' };

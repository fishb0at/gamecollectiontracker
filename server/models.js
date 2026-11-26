import mongoose from 'mongoose';

const gamesItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  thumbnail: { type: String,  default: ""},
  firstPlayed: { type: Date, default: null },
  lastPlayed: { type: Date, default: null },
  completionDate: { type: Date, default: null },
  genres: { type: [String], default: [] },
  playStatus: { type: String, enum: ['To-Do', 'Playing', 'Completed', 'Dropped'], default: null },
  achievementsUnlocked: { type: Number, min: 0, default: 0 },
  achievementsTotal: { type: Number, min: 0, default: 0 },
  notes: { type: String, default: "", maxlength: 1000 },
}, { collection: 'games', autoIndex: false });

export const games = mongoose.models.Games || mongoose.model('Games', gamesItemSchema);

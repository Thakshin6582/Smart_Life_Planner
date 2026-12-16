import mongoose from 'mongoose';
import { models } from '../models/index.js';

export async function connectDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all(Object.values(models).map(async (Model) => {
    const exists = await mongoose.connection.db
      .listCollections({ name: Model.collection.collectionName }, { nameOnly: true })
      .hasNext();
    if (!exists) await Model.createCollection();
  }));
  let profile = await models.profiles.findOne({ isDefault: true });

  if (!profile) {
    profile = await models.profiles.create({
      name: 'My Life Planner',
      selectedProfile: 'All-in-One',
      isDefault: true,
    });
  }

  await models.settings.findOneAndUpdate(
    { profile: profile._id },
    { $setOnInsert: { profile: profile._id } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );

  return profile;
}

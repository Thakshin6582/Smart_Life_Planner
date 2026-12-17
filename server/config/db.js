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
  await models.users.init();
  await models.users.collection.updateMany(
    { recoveryCodeHash: { $exists: true } },
    { $unset: { recoveryCodeHash: '' } },
  );
}

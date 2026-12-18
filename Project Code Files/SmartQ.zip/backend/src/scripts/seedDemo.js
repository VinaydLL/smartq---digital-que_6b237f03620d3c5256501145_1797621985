import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { DemoService } from '../services/demoService.js';

(async () => {
  try {
    await connectDB(env.MONGODB_URI);
    await DemoService.seedInitialDemoData();
    console.log('Seeded SmartQ demo dataset into MongoDB.');
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Demo seed failed:', err);
    await disconnectDB();
    process.exit(1);
  }
})();


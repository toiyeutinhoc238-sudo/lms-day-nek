import mongoose from 'mongoose';

import env from './env.js';

/**
 * @Connects to MongoDB database
 */
mongoose.set('strictQuery', false);

const ATTEMPTS = 5;

const connectionToDB = async () => {
    // After the first connection the driver reconnects by itself; make that visible in the logs.
    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));

    // A database that is still starting, or a short network fault, should not stop the service.
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
        try {
            const { connection } = await mongoose.connect(env.mongoUrl, { serverSelectionTimeoutMS: 10_000 });
            console.log(`Connected to MongoDB: ${connection.host}`);
            return;
        } catch (error) {
            console.error(`Could not connect to MongoDB (attempt ${attempt} of ${ATTEMPTS}):`, error.message);
            if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
        }
    }
    process.exit(1);
};

export default connectionToDB;

import mongoose from 'mongoose';

import env from './env.js';

/**
 * @Connects to MongoDB database
 */
mongoose.set('strictQuery', false);

const connectionToDB = async () => {
    try {
        const { connection } = await mongoose.connect(env.mongoUrl);
        console.log(`Connected to MongoDB: ${connection.host}`);
    } catch (error) {
        console.error('Could not connect to MongoDB:', error.message);
        process.exit(1);
    }
};

export default connectionToDB;

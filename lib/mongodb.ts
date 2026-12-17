import mongoose from "mongoose";
import {cache} from "react";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    throw new Error("MONGODB_URI Belum diidentifikasikan di .env.local");
}

interface MongooseCache{
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global{

    var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || {
    conn: null,
    promise: null,
};

global.mongooseCache = cached;

export async function connectDB(){
    if (cached.conn) {
        return cached.conn;
    }
    if (!cached.promise){
        cached.promise = mongoose.connect(MONGODB_URI!);
    }
    try{
        cached.conn = await cached.promise;
    } catch (error){
        cached.promise = null;
        throw error;
    }
    return cached.conn;
}
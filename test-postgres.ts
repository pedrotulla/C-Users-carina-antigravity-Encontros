import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

const dbUrl = process.env.DATABASE_URL;
if (dbUrl && (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://'))) {
    console.log("VALID URL")
} else {
    console.log("INVALID URL", dbUrl)
}

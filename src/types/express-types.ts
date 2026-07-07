import type { Multer } from "multer";
import type { Connection } from "mongoose";

declare global {
    namespace Express {
        interface Request {
            mongoConnection: Connection;
            currentUser?: {
                userId: string;
                roles: string[];
                institutionId: string | null;
            };
            file?: Multer.File;
        }
    }
}

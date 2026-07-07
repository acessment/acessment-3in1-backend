import crypto from "crypto";

const SECRET_KEY = "1234567890123456"; // Same as Java

export const decryptPassword = (encryptedPassword: string): string => {
    try {
        const decipher = crypto.createDecipheriv("aes-128-ecb", Buffer.from(SECRET_KEY, "utf8"), null);
        decipher.setAutoPadding(true);
        const encryptedBytes = Buffer.from(encryptedPassword, "base64");
        let decrypted = decipher.update(encryptedBytes, undefined, "utf8");
        decrypted += decipher.final("utf8");
        return decrypted;
    } catch (err) {
        throw new Error("Error while decrypting password: " + err);
    }
};

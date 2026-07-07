import pino from "pino";
import config from "./config.js";

const logger = pino({
    level: config.nodeEnv === "production" ? "info" : "debug",
    transport:
        process.env.NODE_ENV !== "production"
            ? {
                  target: "pino-pretty",
                  options: {
                      colorize: true,
                      translateTime: "yyyy-mm-dd HH:MM:ss",
                      ignore: "pid,hostname",
                  },
              }
            : undefined,
});

export default logger;

export type LogLevel = "info" | "success" | "warn" | "error" | "debug";

type LogFn = (...args: unknown[]) => void;

export type Logger = Record<LogLevel, LogFn>;

const sink = (level: LogLevel, args: unknown[]): void => {
  const out = console;
  switch (level) {
    case "error":
      out.error(...args);
      break;
    case "warn":
      out.warn(...args);
      break;
    case "debug":
      out.debug(...args);
      break;
    default:
      out.info(...args);
      break;
  }
};

export const logger: Logger = {
  info: (...args) => sink("info", args),
  success: (...args) => sink("success", args),
  warn: (...args) => sink("warn", args),
  error: (...args) => sink("error", args),
  debug: (...args) => sink("debug", args),
};

import { Injectable, isDevMode } from '@angular/core';

export enum LogLevel {
  Debug = 0,
  Info = 1,
  Warn = 2,
  Error = 3,
}

/** Central logging facade; swap the sink here for a remote logging provider in production. */
@Injectable({ providedIn: 'root' })
export class LoggingService {
  private readonly minLevel = isDevMode() ? LogLevel.Debug : LogLevel.Warn;

  debug(message: string, ...context: unknown[]): void {
    this.write(LogLevel.Debug, message, context);
  }

  info(message: string, ...context: unknown[]): void {
    this.write(LogLevel.Info, message, context);
  }

  warn(message: string, ...context: unknown[]): void {
    this.write(LogLevel.Warn, message, context);
  }

  error(message: string, error?: unknown, ...context: unknown[]): void {
    this.write(LogLevel.Error, message, [error, ...context]);
  }

  private write(level: LogLevel, message: string, context: unknown[]): void {
    if (level < this.minLevel) return;
    const prefix = `[${LogLevel[level]}]`;
    const method = level >= LogLevel.Error ? 'error' : level === LogLevel.Warn ? 'warn' : 'log';
    // eslint-disable-next-line no-console
    console[method](prefix, message, ...context.filter((c) => c !== undefined));
  }
}

const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const active = levels[process.env.LOG_LEVEL || 'info'] ?? levels.info;

function write(level, message, meta) {
  if (levels[level] < active) return;
  const time = new Date().toISOString();
  const extra = meta === undefined ? '' : ` ${JSON.stringify(meta, (_key, value) => value instanceof Error ? { name: value.name, message: value.message, stack: value.stack } : value)}`;
  const line = `[${time}] [${level.toUpperCase()}] ${message}${extra}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message, meta) => write('debug', message, meta),
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta),
};

const formatTime = () => new Date().toISOString();

const writeLog = (level, message, meta) => {
    const base = `[${formatTime()}] [${level}] ${message}`;

    if (meta === undefined || meta === null) {
        console.log(base);
        return;
    }

    console.log(base, meta);
};

const logger = {
    info: (message, meta) => writeLog('INFO', message, meta),
    warn: (message, meta) => writeLog('WARN', message, meta),
    error: (message, meta) => writeLog('ERROR', message, meta),
    debug: (message, meta) => {
        if (process.env.NODE_ENV !== 'production') {
            writeLog('DEBUG', message, meta);
        }
    },
};

module.exports = logger;

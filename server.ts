import http from 'node:http';
import { parse } from 'node:url';
import next from 'next';

function getCliArg(names: string[]): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    for (const name of names) {
      if (arg.startsWith(`${name}=`)) {
        return arg.slice(name.length + 1);
      }
      if (arg === name && i + 1 < args.length) {
        return args[i + 1];
      }
    }
  }
  return undefined;
}

const portArg = getCliArg(['--port', '-p']);
const hostArg = getCliArg(['--host', '-H']);

const defaultPort =
  process.env.NGINX_PORT && process.env.DEFAULT_APP_PORT
    ? Number(process.env.DEFAULT_APP_PORT)
    : Number(process.env.PORT || process.env.DEFAULT_APP_PORT || 3000);

const port = Number(portArg || defaultPort) || 3000;
const hostname = hostArg || process.env.HOSTNAME || '0.0.0.0';
const dev = process.env.NODE_ENV !== 'production';

const createNextApp = next as unknown as (opts: {
  dev: boolean;
  hostname: string;
  port: number;
}) => {
  prepare: () => Promise<void>;
  getRequestHandler: () => (
    req: http.IncomingMessage,
    res: http.ServerResponse,
    parsedUrl?: ReturnType<typeof parse>
  ) => Promise<void> | void;
  getUpgradeHandler?: () => (
    req: http.IncomingMessage,
    socket: unknown,
    head: Buffer
  ) => Promise<void> | void;
};

const app = createNextApp({ dev, hostname, port });
let handlePromise:
  | Promise<ReturnType<typeof app.getRequestHandler>>
  | undefined;

function getHandler() {
  if (!handlePromise) {
    handlePromise = app.prepare().then(() => app.getRequestHandler());
  }
  return handlePromise;
}

// Kick off Next.js preparation immediately in the background while opening the port.
const initialReady = getHandler().catch((err) => {
  console.error('Failed to prepare Next.js server:', err);
  process.exit(1);
});

const server = http.createServer(async (req, res) => {
  try {
    await initialReady;
    const handle = await getHandler();
    const parsedUrl = parse(req.url || '/', true);
    await handle(req, res, parsedUrl);
  } catch (err) {
    console.error('Error handling request:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  }
});

server.on('upgrade', async (req, socket, head) => {
  try {
    await initialReady;
    if (typeof app.getUpgradeHandler === 'function') {
      const upgradeHandler = app.getUpgradeHandler();
      await upgradeHandler(req, socket, head);
    } else {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

server.listen(port, hostname, () => {
  console.log(`> Ready on http://${hostname}:${port} (${dev ? 'development' : 'production'})`);
});

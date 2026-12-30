/**
 * 生成静态远程插件应用市场目录（catalog.json）与内容寻址插件包集合，并可选启动本地静态 HTTP 市场服务用于联调验证。
 * Builds a static remote plugin marketplace catalog (catalog.json) and package bundle, with an
 * optional local static HTTP server mode for development and end-to-end verification.
 */
import { createHash, createPrivateKey, sign } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function resolveCategory(id) {
  if (id === 'payment-core' || id.endsWith('-pay')) return 'payments';
  if (id === 'ai' || id === 'diffuse-avatar') return 'ai';
  if (id === 'file-console' || id === 'file-retention' || id === 'personal-files') return 'files';
  if (id === 'aliyun-oss' || id === 'tencent-cos' || id === 'aws-s3' || id === 'minio-storage') return 'storage';
  if (id === 'smtp-settings' || id === 'sms-settings' || id === 'delivery-console' || id === 'notifications') return 'messaging';
  if (id === 'monitoring' || id === 'api-docs' || id === 'event-console' || id === 'cluster-runtime') return 'operations';
  if (id === 'mfa' || id === 'sensitive-words' || id === 'passkey-auth' || id === 'email-auth' || id === 'phone-auth' || id === 'wechat-auth') return 'security';
  if (id === 'organizations' || id === 'localization' || id === 'feedback') return 'workspace';
  return 'optional';
}

function loadSigningKey(signingPrivateKey) {
  if (!signingPrivateKey || !String(signingPrivateKey).trim()) {
    return null;
  }
  const raw = String(signingPrivateKey).trim();
  const pem = raw.startsWith('-----BEGIN') ? raw : readFileSync(path.resolve(raw), 'utf8');
  return createPrivateKey(pem);
}

export function buildPluginMarketplace({
  pluginRoot = path.join(root, 'plugins'),
  outputDirectory = path.join(root, 'dist/plugin-marketplace'),
  baseUrl = '',
  includeCore = false,
  includeCluster = false,
  flat = false,
  signingPrivateKey = '',
} = {}) {
  const bootstrapPath = path.join(pluginRoot, 'bootstrap.json');
  const coreIds = existsSync(bootstrapPath)
    ? new Set(JSON.parse(readFileSync(bootstrapPath, 'utf8')))
    : new Set();

  const normalizedBaseUrl = baseUrl ? `${baseUrl.replace(/\/+$/, '')}/` : '';
  const packagesDir = flat ? outputDirectory : path.join(outputDirectory, 'packages');
  if (flat) {
    rmSync(outputDirectory, { recursive: true, force: true });
    mkdirSync(outputDirectory, { recursive: true });
  } else {
    rmSync(packagesDir, { recursive: true, force: true });
    mkdirSync(packagesDir, { recursive: true });
  }

  const entries = readdirSync(pluginRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter(id => existsSync(path.join(pluginRoot, id, 'plugin.json')))
    .filter(id => includeCore || !coreIds.has(id))
    .filter(id => includeCluster || id !== 'cluster-runtime')
    .sort((left, right) => left.localeCompare(right));

  const plugins = [];
  for (const id of entries) {
    const pluginDir = path.join(pluginRoot, id);
    const manifest = JSON.parse(readFileSync(path.join(pluginDir, 'plugin.json'), 'utf8'));
    const archiveName = `${manifest.id}-${manifest.version}.acetal-plugin.zip`;
    const sourceArchive = path.join(pluginDir, 'dist', archiveName);
    if (!existsSync(sourceArchive)) {
      throw new Error(`Missing built plugin archive: ${sourceArchive} (run pnpm plugins:build first)`);
    }
    const targetArchive = path.join(packagesDir, archiveName);
    copyFileSync(sourceArchive, targetArchive);
    const bytes = readFileSync(targetArchive);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const sizeBytes = statSync(targetArchive).size;
    const relativeUrl = flat ? archiveName : `packages/${archiveName}`;
    plugins.push({
      id: manifest.id,
      name: manifest.name || manifest.id,
      version: manifest.version,
      description: manifest.description || '',
      category: resolveCategory(manifest.id),
      dependencies: Array.isArray(manifest.dependencies)
        ? manifest.dependencies.map(dep => (typeof dep === 'string' ? dep : dep.id)).filter(Boolean)
        : [],
      downloadUrl: normalizedBaseUrl ? `${normalizedBaseUrl}${relativeUrl}` : relativeUrl,
      sha256,
      sizeBytes,
    });
  }

  const catalog = {
    formatVersion: 1,
    generatedAt: new Date().toISOString(),
    plugins,
  };
  mkdirSync(outputDirectory, { recursive: true });
  const catalogPath = path.join(outputDirectory, 'catalog.json');
  const catalogBytes = Buffer.from(`${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  writeFileSync(catalogPath, catalogBytes);

  const signaturePath = path.join(outputDirectory, 'catalog.json.sig');
  const privateKey = loadSigningKey(signingPrivateKey);
  if (privateKey) {
    const signature = sign(null, catalogBytes, privateKey).toString('base64');
    writeFileSync(signaturePath, `${signature}\n`, 'utf8');
  } else if (existsSync(signaturePath)) {
    rmSync(signaturePath, { force: true });
  }
  return catalog;
}

function serveMarketplace(directory, port) {
  const resolvedRoot = path.resolve(directory);
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
    const target = path.resolve(resolvedRoot, relPath || 'catalog.json');
    if (!target.startsWith(resolvedRoot) || !existsSync(target) || statSync(target).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const contentType = target.endsWith('.json')
      ? 'application/json; charset=utf-8'
      : target.endsWith('.sig')
        ? 'text/plain; charset=utf-8'
        : 'application/octet-stream';
    const body = readFileSync(target);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': String(body.length),
      'Cache-Control': 'no-store',
    });
    res.end(body);
  });
  server.listen(port, '127.0.0.1', () => {
    process.stdout.write(
      `Plugin marketplace serving ${resolvedRoot}\n`
      + `Set ACETAL_PLUGINS_MARKETPLACE_URL=http://127.0.0.1:${port}/catalog.json\n`,
    );
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let outputDirectory = path.join(root, 'dist/plugin-marketplace');
  let baseUrl = '';
  let includeCore = false;
  let includeCluster = false;
  let flat = false;
  let signingPrivateKey = process.env.ACETAL_MARKETPLACE_SIGNING_PRIVATE_KEY || '';
  let serve = false;
  let port = 8787;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--out' && args[i + 1]) {
      outputDirectory = path.resolve(root, args[++i]);
    } else if (arg === '--base-url' && args[i + 1]) {
      baseUrl = args[++i];
    } else if (arg === '--include-core') {
      includeCore = true;
    } else if (arg === '--include-cluster') {
      includeCluster = true;
    } else if (arg === '--flat') {
      flat = true;
    } else if (arg === '--sign-key' && args[i + 1]) {
      signingPrivateKey = args[++i];
    } else if (arg === '--serve') {
      serve = true;
      if (args[i + 1] && /^\d+$/.test(args[i + 1])) {
        port = Number(args[++i]);
      }
    }
  }

  const catalog = buildPluginMarketplace({
    outputDirectory,
    baseUrl,
    includeCore,
    includeCluster,
    flat,
    signingPrivateKey,
  });
  process.stdout.write(
    `Built plugin marketplace catalog with ${catalog.plugins.length} optional plugins in ${path.relative(root, outputDirectory)}${signingPrivateKey ? ' (Ed25519 signed)' : ''}\n`,
  );
  if (serve) {
    serveMarketplace(outputDirectory, port);
  }
}

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.resolve(rootDir, '.env'), override: true });
dotenv.config();

const backupsDir = path.join(rootDir, 'backups');

if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
const backupFileName = `backup_${timestamp}.sql`;
const backupFilePath = path.join(backupsDir, backupFileName);
const dbName = process.env.DB_NAME || 'sankalp_discipline_db';

console.log(`\n📦 Starting database backup...`);

try {
  let isDockerRunning = '';
  try {
    isDockerRunning = execSync('docker ps --filter "name=^/sankalp-app-mysql$" --format "{{.Names}}"', {
      encoding: 'utf8',
    }).trim();
  } catch {
    isDockerRunning = '';
  }

  if (isDockerRunning === 'sankalp-app-mysql') {
    console.log(`[Backup] Using Docker container: sankalp-app-mysql (${dbName})`);
    execSync(`docker exec sankalp-app-mysql mysqldump -u root ${dbName} > "${backupFilePath}"`);
  } else {
    const dbUser = process.env.DB_USER || 'root';
    const dbPass = process.env.DB_PASSWORD ? `-p"${process.env.DB_PASSWORD}"` : '';
    const dbHost = process.env.DB_HOST || '127.0.0.1';
    const dbPort = process.env.DB_PORT || '3306';

    console.log(`[Backup] Running mysqldump on ${dbHost}:${dbPort}/${dbName}...`);
    execSync(`mysqldump -h ${dbHost} -P ${dbPort} -u ${dbUser} ${dbPass} ${dbName} > "${backupFilePath}"`);
  }

  const stats = fs.statSync(backupFilePath);
  const sizeKB = Math.round(stats.size / 1024);

  console.log(`\n✅ Backup successfully created!`);
  console.log(`📄 File: backups/${backupFileName}`);
  console.log(`📊 Size: ${sizeKB} KB\n`);
} catch (err) {
  console.error(`\n❌ Failed to create backup:`, err.message);
  process.exit(1);
}

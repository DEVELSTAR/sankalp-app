import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.resolve(rootDir, '.env'), override: true });
dotenv.config();

const targetFile = process.argv[2] || 'akibdemo_sankalp.sql';
const resolvedPath = path.isAbsolute(targetFile) ? targetFile : path.join(rootDir, targetFile);

if (!fs.existsSync(resolvedPath)) {
  console.error(`\n❌ Error: File not found: ${resolvedPath}`);
  console.log(`Usage: npm run db:restore <path-to-sql-file>\n`);
  process.exit(1);
}

console.log(`\n🔄 Restoring database from: ${targetFile}`);

// Sanitize MariaDB json_valid + longtext DEFAULT '...' for MySQL 8.0 compatibility
let sqlContent = fs.readFileSync(resolvedPath, 'utf8');
sqlContent = sqlContent.replace(
  /longtext\s+CHARACTER SET\s+utf8mb4\s+COLLATE\s+utf8mb4_bin\s+DEFAULT\s+'[^']*'\s+CHECK\s*\(\s*json_valid\([^)]+\)\s*\)/gi,
  'json DEFAULT NULL'
);

const dbName = process.env.DB_NAME || 'sankalp_discipline_db';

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
    console.log(`[Restore] Target: Docker container sankalp-app-mysql (${dbName})`);
    execSync(`docker exec -i sankalp-app-mysql mysql -u root -e "DROP DATABASE IF EXISTS ${dbName}; CREATE DATABASE ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`);
    execSync(`docker exec -i sankalp-app-mysql mysql -u root ${dbName}`, {
      input: sqlContent,
      maxBuffer: 50 * 1024 * 1024,
    });
  } else {
    const dbUser = process.env.DB_USER || 'root';
    const dbPass = process.env.DB_PASSWORD ? `-p"${process.env.DB_PASSWORD}"` : '';
    const dbHost = process.env.DB_HOST || '127.0.0.1';
    const dbPort = process.env.DB_PORT || '3306';

    console.log(`[Restore] Target: ${dbHost}:${dbPort}/${dbName}`);
    execSync(`mysql -h ${dbHost} -P ${dbPort} -u ${dbUser} ${dbPass} -e "DROP DATABASE IF EXISTS ${dbName}; CREATE DATABASE ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`);
    execSync(`mysql -h ${dbHost} -P ${dbPort} -u ${dbUser} ${dbPass} ${dbName}`, {
      input: sqlContent,
      maxBuffer: 50 * 1024 * 1024,
    });
  }

  console.log(`\n✅ Database successfully restored from: ${targetFile}!\n`);
} catch (err) {
  console.error(`\n❌ Restore failed:`, err.message);
  process.exit(1);
}

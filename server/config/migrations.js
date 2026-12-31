import pool from './db.js';
import { hashPassword } from '../utils/auth.js';

const DEFAULT_OWNER_EMAIL = 'akibu.pronto@gmail.com';
const DEFAULT_OWNER_NAME = 'Akib';
const DEFAULT_OWNER_PASSWORD = 'asdasd';

async function ensureDefaultOwnerUser() {
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [
    DEFAULT_OWNER_EMAIL,
  ]);
  if (existing.length > 0) {
    return existing[0].id;
  }

  const passwordHash = hashPassword(DEFAULT_OWNER_PASSWORD);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [DEFAULT_OWNER_NAME, DEFAULT_OWNER_EMAIL, passwordHash]
  );
  console.log(`[Migrations] Seeded owner account: ${DEFAULT_OWNER_EMAIL}`);
  return result.insertId;
}

async function ensureUserOwnershipColumn(tableName, ownerUserId) {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = 'user_id'`,
    [tableName]
  );

  if (cols.length === 0) {
    await pool.query(
      `ALTER TABLE \`${tableName}\` ADD COLUMN user_id BIGINT UNSIGNED NULL AFTER id`
    );
  }

  await pool.query(
    `UPDATE \`${tableName}\` SET user_id = ? WHERE user_id IS NULL`,
    [ownerUserId]
  );

  await pool.query(
    `ALTER TABLE \`${tableName}\` MODIFY COLUMN user_id BIGINT UNSIGNED NOT NULL`
  );

  const [indexes] = await pool.query(
    `SELECT INDEX_NAME
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?`,
    [tableName, `idx_${tableName}_user_id`]
  );
  if (indexes.length === 0) {
    await pool.query(
      `ALTER TABLE \`${tableName}\` ADD INDEX \`idx_${tableName}_user_id\` (user_id)`
    );
  }

  const [fks] = await pool.query(
    `SELECT CONSTRAINT_NAME
     FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = 'user_id'
       AND REFERENCED_TABLE_NAME = 'users'`,
    [tableName]
  );
  if (fks.length === 0) {
    await pool.query(
      `ALTER TABLE \`${tableName}\`
       ADD CONSTRAINT \`fk_${tableName}_user\`
       FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
    );
  }
}

export async function ensureSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_users_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const ownerUserId = await ensureDefaultOwnerUser();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_categories_user_id (user_id),
        CONSTRAINT fk_categories_user
          FOREIGN KEY (user_id) REFERENCES users(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await ensureUserOwnershipColumn('categories', ownerUserId);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS subcategories (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        category_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_subcategories_category_id (category_id),
        CONSTRAINT fk_subcategories_category
          FOREIGN KEY (category_id) REFERENCES categories(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sankalps (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        status ENUM('ACTIVE', 'RETIRED') NOT NULL DEFAULT 'ACTIVE',
        retired_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sankalps_user_id (user_id),
        INDEX idx_sankalps_status (status),
        INDEX idx_sankalps_dates (start_date, end_date),
        CONSTRAINT fk_sankalps_user
          FOREIGN KEY (user_id) REFERENCES users(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Migrate existing sankalps table if it still has category_id / subcategory_id
    const [sankalpCols] = await pool.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'sankalps'
        AND COLUMN_NAME IN ('category_id', 'subcategory_id')
    `);

    if (sankalpCols.length > 0) {
      const [sankalpFks] = await pool.query(`
        SELECT DISTINCT CONSTRAINT_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'sankalps'
          AND COLUMN_NAME IN ('category_id', 'subcategory_id')
          AND REFERENCED_TABLE_NAME IS NOT NULL
      `);
      for (const fk of sankalpFks) {
        await pool.query(`ALTER TABLE sankalps DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
      }

      const [sankalpIndexes] = await pool.query(`
        SELECT DISTINCT INDEX_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'sankalps'
          AND COLUMN_NAME IN ('category_id', 'subcategory_id')
          AND INDEX_NAME != 'PRIMARY'
      `);
      for (const idx of sankalpIndexes) {
        await pool.query(`ALTER TABLE sankalps DROP INDEX \`${idx.INDEX_NAME}\``);
      }

      const colNames = sankalpCols.map((c) => c.COLUMN_NAME);
      const dropClauses = colNames.map((name) => `DROP COLUMN \`${name}\``).join(', ');
      await pool.query(`ALTER TABLE sankalps ${dropClauses}`);
    }

    await ensureUserOwnershipColumn('sankalps', ownerUserId);

    // Ensure start_date & end_date exist on sankalps (default: created_at -> +6 months)
    const [sankalpDateCols] = await pool.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'sankalps'
        AND COLUMN_NAME IN ('start_date', 'end_date')
    `);
    const existingDateColNames = new Set(sankalpDateCols.map((c) => c.COLUMN_NAME));
    if (!existingDateColNames.has('start_date')) {
      await pool.query('ALTER TABLE sankalps ADD COLUMN start_date DATE NULL AFTER title');
    }
    if (!existingDateColNames.has('end_date')) {
      await pool.query('ALTER TABLE sankalps ADD COLUMN end_date DATE NULL AFTER start_date');
    }
    if (!existingDateColNames.has('start_date') || !existingDateColNames.has('end_date')) {
      await pool.query(`
        UPDATE sankalps
        SET start_date = COALESCE(start_date, DATE(created_at), '2026-12-28'),
            end_date = COALESCE(end_date, DATE_ADD(COALESCE(start_date, DATE(created_at), '2026-12-28'), INTERVAL 6 MONTH))
        WHERE start_date IS NULL OR end_date IS NULL
      `);
      await pool.query(`
        ALTER TABLE sankalps
          MODIFY COLUMN start_date DATE NOT NULL,
          MODIFY COLUMN end_date DATE NOT NULL
      `);
    }

    const [sankalpDateIdx] = await pool.query(`
      SELECT INDEX_NAME
      FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'sankalps'
        AND INDEX_NAME = 'idx_sankalps_dates'
    `);
    if (sankalpDateIdx.length === 0) {
      await pool.query('ALTER TABLE sankalps ADD INDEX idx_sankalps_dates (start_date, end_date)');
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sankalp_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        status ENUM('ACTIVE', 'RETIRED') NOT NULL DEFAULT 'ACTIVE',
        retired_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_tasks_sankalp_id (sankalp_id),
        INDEX idx_tasks_status (status),
        CONSTRAINT fk_tasks_sankalp
          FOREIGN KEY (sankalp_id) REFERENCES sankalps(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS subtasks (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        task_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_subtasks_task_id (task_id),
        CONSTRAINT fk_subtasks_task
          FOREIGN KEY (task_id) REFERENCES tasks(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_completions (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        task_id BIGINT UNSIGNED NOT NULL,
        completed_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_task_date (task_id, completed_date),
        INDEX idx_task_completions_date (completed_date),
        CONSTRAINT fk_task_completions_task
          FOREIGN KEY (task_id) REFERENCES tasks(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS subtask_completions (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        subtask_id BIGINT UNSIGNED NOT NULL,
        completed_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_subtask_date (subtask_id, completed_date),
        INDEX idx_subtask_completions_date (completed_date),
        CONSTRAINT fk_subtask_completions_subtask
          FOREIGN KEY (subtask_id) REFERENCES subtasks(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        category_id BIGINT UNSIGNED NULL,
        subcategory_id BIGINT UNSIGNED NULL,
        title VARCHAR(255) NOT NULL,
        content LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_notes_user_id (user_id),
        INDEX idx_notes_category_id (category_id),
        INDEX idx_notes_subcategory_id (subcategory_id),
        INDEX idx_notes_updated_at (updated_at),
        CONSTRAINT fk_notes_user
          FOREIGN KEY (user_id) REFERENCES users(id)
          ON DELETE CASCADE,
        CONSTRAINT fk_notes_category
          FOREIGN KEY (category_id) REFERENCES categories(id)
          ON DELETE SET NULL,
        CONSTRAINT fk_notes_subcategory
          FOREIGN KEY (subcategory_id) REFERENCES subcategories(id)
          ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await ensureUserOwnershipColumn('notes', ownerUserId);

    console.log('[Migrations] Schema verified.');
  } catch (err) {
    console.warn(`[Migrations Warning] Could not verify schema: ${err.message}`);
  }
}

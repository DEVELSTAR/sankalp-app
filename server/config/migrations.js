import pool from './db.js';

export async function ensureSchema() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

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
        title VARCHAR(255) NOT NULL,
        status ENUM('ACTIVE', 'RETIRED') NOT NULL DEFAULT 'ACTIVE',
        retired_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sankalps_status (status)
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
        category_id BIGINT UNSIGNED NULL,
        subcategory_id BIGINT UNSIGNED NULL,
        title VARCHAR(255) NOT NULL,
        content LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_notes_category_id (category_id),
        INDEX idx_notes_subcategory_id (subcategory_id),
        INDEX idx_notes_updated_at (updated_at),
        CONSTRAINT fk_notes_category
          FOREIGN KEY (category_id) REFERENCES categories(id)
          ON DELETE SET NULL,
        CONSTRAINT fk_notes_subcategory
          FOREIGN KEY (subcategory_id) REFERENCES subcategories(id)
          ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('[Migrations] Schema verified.');
  } catch (err) {
    console.warn(`[Migrations Warning] Could not verify schema: ${err.message}`);
  }
}

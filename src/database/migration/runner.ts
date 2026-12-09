/**
 * Swiftbase Migration Runner
 *
 * Automatically provisions migration history tracking in '__swiftbase_migrations'
 * and executes migration plans against the remote database via DbClient.
 */

import { MigrationPlan } from "./generator";
import { SchemaDiff, ExistingTableCatalog } from "./diff";
import { MigrationGenerator } from "./generator";
import { TableDefinition } from "../schema/table";
import { DatabaseEngine } from "../schema/dialect";

export interface MigrationResult {
  appliedCount: number;
  durationMs: number;
  steps: string[];
}

export class MigrationRunner {
  private dbClient: any;
  private engine: DatabaseEngine;

  constructor(dbClient: any, engine: DatabaseEngine = "oltp") {
    this.dbClient = dbClient;
    this.engine = engine;
  }

  /**
   * Ensures the migrations table exists to track applied schema versions.
   */
  public async ensureMigrationsTable(): Promise<void> {
    const createTableSql =
      this.engine === "olap"
        ? `CREATE TABLE IF NOT EXISTS "__swiftbase_migrations" (
             id VARCHAR PRIMARY KEY,
             name VARCHAR NOT NULL,
             applied_at TIMESTAMP DEFAULT current_timestamp,
             execution_time_ms INTEGER
           );`
        : `CREATE TABLE IF NOT EXISTS "__swiftbase_migrations" (
             id TEXT PRIMARY KEY,
             name TEXT NOT NULL,
             applied_at TEXT DEFAULT (datetime('now')),
             execution_time_ms INTEGER
           );`;

    await this.dbClient.executeSQL(createTableSql);
  }

  /**
   * Applies a generated migration plan sequentially.
   */
  public async applyPlan(plan: MigrationPlan): Promise<MigrationResult> {
    await this.ensureMigrationsTable();
    const startTime = Date.now();
    const executedDescriptions: string[] = [];

    // Check if this migration was already applied
    const existing = await this.dbClient("__swiftbase_migrations")
      .where("id", plan.id)
      .execute()
      .catch(() => ({ data: [] }));

    if (existing && existing.data && existing.data.length > 0) {
      return {
        appliedCount: 0,
        durationMs: 0,
        steps: [`Migration ${plan.id} already applied`],
      };
    }

    // Execute each DDL step
    for (const step of plan.steps) {
      await this.dbClient.executeSQL(step.sql);
      executedDescriptions.push(step.description);
    }

    const durationMs = Date.now() - startTime;

    // Record migration in history table
    await this.dbClient("__swiftbase_migrations").insert({
      id: plan.id,
      name: plan.name,
      execution_time_ms: durationMs,
    }).execute();

    return {
      appliedCount: plan.steps.length,
      durationMs,
      steps: executedDescriptions,
    };
  }

  /**
   * Introspects existing physical tables and columns from the remote database
   * so declarative migrations can diff against real state instead of assuming
   * an empty database.
   */
  public async introspectExistingTables(): Promise<ExistingTableCatalog[]> {
    try {
      const isOlap = this.engine === "olap";
      const sql = isOlap
        ? `SELECT table_name AS table_name, column_name AS col_name, data_type AS col_type,
                  is_nullable AS is_nullable, column_default AS dflt_value
           FROM information_schema.columns
           WHERE table_schema = 'main'
           ORDER BY table_name, ordinal_position`
        : `SELECT m.name AS table_name, m.sql AS table_sql, p.name AS col_name, p.type AS col_type,
                  p."notnull" AS not_null, p.pk AS pk, p.dflt_value AS dflt_value
           FROM sqlite_master m
           LEFT JOIN pragma_table_info(m.name) p
           WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'
           ORDER BY m.name, p.cid`;

      const res = await this.dbClient.executeSQL(sql);
      const rows: any[] = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : [];

      const ftsTables = new Set<string>();
      for (const row of rows) {
        const tblName = String(row.table_name || "");
        const tblSql = String(row.table_sql || "");
        if (tblName && /USING\s+fts\d*/i.test(tblSql)) {
          ftsTables.add(tblName);
        }
      }

      const isInternalOrShadow = (name: string, tblSql?: string): boolean => {
        if (!name) return true;
        if (
          name.startsWith("sqlite_") ||
          name === "__swiftbase_migrations" ||
          name.startsWith("libsql_") ||
          name.startsWith("_litestream_")
        ) {
          return true;
        }
        if (tblSql && /USING\s+fts\d*/i.test(tblSql)) return true;
        for (const fts of ftsTables) {
          if (
            name === `${fts}_data` ||
            name === `${fts}_idx` ||
            name === `${fts}_docsize` ||
            name === `${fts}_config` ||
            name === `${fts}_content`
          ) {
            return true;
          }
        }
        return false;
      };

      const catalogMap = new Map<string, ExistingTableCatalog>();
      for (const row of rows) {
        const tblName = String(row.table_name || "");
        const tblSql = row.table_sql ? String(row.table_sql) : undefined;
        if (isInternalOrShadow(tblName, tblSql)) continue;

        let entry = catalogMap.get(tblName);
        if (!entry) {
          entry = { name: tblName, columns: [] };
          catalogMap.set(tblName, entry);
        }
        if (row.col_name) {
          entry.columns.push({
            name: String(row.col_name),
            type: String(row.col_type || "TEXT"),
            notNull: isOlap
              ? String(row.is_nullable || "").toUpperCase() === "NO"
              : Boolean(row.not_null),
            primaryKey: Boolean(row.pk),
            defaultValue: row.dflt_value ?? undefined,
          });
        }
      }

      return Array.from(catalogMap.values());
    } catch {
      return [];
    }
  }

  /**
   * One-step declarative synchronization: Inspects existing tables,
   * computes diffs against target schemas, generates a plan, and applies it.
   */
  public async migrate(
    name: string,
    targetTables: Array<TableDefinition<any>>,
    existingTables?: ExistingTableCatalog[]
  ): Promise<MigrationResult> {
    const catalog =
      existingTables && existingTables.length > 0
        ? existingTables
        : await this.introspectExistingTables();

    const operations = SchemaDiff.diff(catalog, targetTables, this.engine);
    if (operations.length === 0) {
      return { appliedCount: 0, durationMs: 0, steps: ["Schema is up to date"] };
    }

    const plan = MigrationGenerator.generatePlan(name, operations, this.engine);
    return await this.applyPlan(plan);
  }
}

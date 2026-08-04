const { Pool } = require("pg");

/**
 * Initializes a PostgreSQL connection pool using `pg.Pool`.
 *
 * @async
 * @function initPostgres
 * @param {Object} config - PostgreSQL configuration options.
 *   See the official pg package documentation for more details:
 *   @see {@link https://node-postgres.com/apis/client#new-client}
 *
 * @param {string} config.connectionString - Connection string for PostgreSQL.
 * @param {Object} [config.poolConfig={}] - Additional pg.Pool configuration options.
 * @returns {Promise<Object>} Resolves to a PostgreSQL connection pool instance.
 *
 * @throws {Error} Rejects if `config.connectionString` is missing or the connection fails.
 *
 * @example
 * ```js
 * const pool = await initPostgres({ connectionString: "postgres://user:pass@localhost:5432/mydb" });
 * ```
 */
async function initPostgres({ connectionString, ...poolConfig } = {}) {
  if (!connectionString) {
    throw new Error("postgres: config.connectionString is required");
  }
  const pool = new Pool({ connectionString, ...poolConfig });

  pool.on("error", (error) => {
    console.error(`postgres: ${error.message}`);
  });

  try {
    const client = await pool.connect();
    client.release();
    console.log("connected to postgres");
    return pool;
  } catch (error) {
    throw new Error(`postgres: connection failed - ${error.message}`);
  }
}

/**
 * Executes a PostgreSQL query using the provided connection pool.
 *
 * @async
 * @function postgresHandler
 * @param {Pool} pool - PostgreSQL connection pool instance.
 * @param {string} text - SQL query string.
 * @param {Array} [params=[]] - Query parameters.
 * @param {function} [callback] - Optional callback function.
 * @returns {Promise<Object>} Query result object.
 *
 * @example
 * ```js
 * const result = await postgresHandler(pool, "SELECT * FROM users WHERE id = $1", [1]);
 * console.log(result.rows);
 * ```
 */
async function postgresHandler(pool, text, params, callback) {
  return pool.query(text, params, callback);
}

module.exports = { initPostgres, postgresHandler };

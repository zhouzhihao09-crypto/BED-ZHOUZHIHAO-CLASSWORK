const path = require('node:path');

// A session's own .env wins. Reuse the Session 2 settings if it has none.
require('dotenv').config({
  path: [path.join(__dirname, '.env'), path.join(__dirname, '../session2-library-api/.env')]
});

const sql = require('mssql/msnodesqlv8');

// Open one pool at startup for all the models.
// Use Windows Authentication with msnodesqlv8 driver and connection string if DB_USER is not set.
const useWindowsAuth = !process.env.DB_USER;

const dbConfig = useWindowsAuth
  ? {
      connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${process.env.DB_SERVER || 'localhost'},${process.env.DB_PORT || '1433'};Database=${process.env.DB_DATABASE || 'NPBookstore'};Trusted_Connection=yes;TrustServerCertificate=yes;`,
      driver: 'msnodesqlv8',
    }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      server: process.env.DB_SERVER,
      database: process.env.DB_DATABASE,
      options: {
        instanceName: process.env.DB_INSTANCE,
        encrypt: false,
        trustServerCertificate: true,
      },
    };


module.exports = {
  sql,
  dbConfig,
};
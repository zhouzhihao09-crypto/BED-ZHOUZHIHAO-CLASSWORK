const path = require('node:path');

// A session's own .env wins. Reuse the Session 2 settings if it has none.
require('dotenv').config({
  path: [path.join(__dirname, '.env'), path.join(__dirname, '../session2-library-api/.env')]
});

const sql = require('mssql');

// Open one pool at startup for all the models.
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  options: {
    instanceName: process.env.DB_INSTANCE,
    encrypt: false,
    trustServerCertificate: true
  }
};


module.exports = {
  sql,
  dbConfig,
};

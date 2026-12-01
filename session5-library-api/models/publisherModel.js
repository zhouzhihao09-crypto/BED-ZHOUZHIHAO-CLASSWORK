const { sql } = require('../dbConfig');

// Models accept ordinary values, run SQL and return facts for the controller.
async function getAllPublishers() {
  const result = await sql.query(
        'SELECT PublisherID, Name FROM Publisher'
    );
  return result.recordset;
}

async function getPublisherById(publisherId) {
  const result = await new sql.Request()
        .input('id', sql.Int, publisherId)
        .query(
            'SELECT PublisherID, Name FROM Publisher WHERE PublisherID = @id'
        );
  return result.recordset[0] ?? null;
}

async function createPublisher(id, name) {
  const result = await new sql.Request()
        .input('id', sql.Int, id)
        .input('name', sql.NVarChar, name)
        .query(`
            INSERT INTO Publisher (PublisherID, Name)
            OUTPUT INSERTED.*
            VALUES (@id, @name)
        `);
  return result.recordset[0] ?? null;
}

async function updatePublisher(publisherId, name) {
  const result = await new sql.Request()
        .input('id', sql.Int, publisherId)
        .input('name', sql.NVarChar, name)
        .query(`
            UPDATE Publisher
            SET Name = @name
            WHERE PublisherID = @id
        `);
  return result.rowsAffected[0] > 0;
}

async function deletePublisher(publisherId) {
  const result = await new sql.Request()
        .input('id', sql.Int, publisherId)
        .query(`
            DELETE FROM Publisher
            WHERE PublisherID = @id
        `);
  return result.rowsAffected[0] > 0;
}


module.exports = {
  getAllPublishers,
  getPublisherById,
  createPublisher,
  updatePublisher,
  deletePublisher,
};

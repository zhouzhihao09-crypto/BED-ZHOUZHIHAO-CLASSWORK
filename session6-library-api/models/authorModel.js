const { sql } = require('../dbConfig');

// Models accept ordinary values, run SQL and return facts for the controller.
async function getAllAuthors() {
  const result = await sql.query(
        'SELECT AuthorID, Name FROM Author'
    );
  return result.recordset;
}

async function getAuthorById(authorId) {
  const result = await new sql.Request()
        .input('id', sql.Int, authorId)
        .query(
            'SELECT AuthorID, Name FROM Author WHERE AuthorID = @id'
        );
  return result.recordset[0] ?? null;
}

async function getAuthorBooks(authorId) {
  // BookAuthor links an author ID to ISBNs. The JOIN supplies the book details
  // in the same query, and an author with no matching books yields [].
  const result = await new sql.Request()
    .input('authorId', sql.SmallInt, authorId)
    .query(`
      SELECT b.ISBN, b.Title, b.YearPublish, b.PublisherID, b.BookCat
      FROM dbo.BookAuthor AS ba
      INNER JOIN dbo.Book AS b ON b.ISBN = ba.ISBN
      WHERE ba.AuthorID = @authorId
    `);
  return result.recordset;
}


module.exports = {
  getAllAuthors,
  getAuthorById,
  getAuthorBooks,
};

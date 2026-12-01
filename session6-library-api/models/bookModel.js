const { sql } = require('../dbConfig');

// Models accept ordinary values, run SQL and return facts for the controller.
function bindBook(request, { isbn, title, yearPublish, publisherId, bookCat }) {
  // ISBN is text so an identifier such as 0099826704 keeps its leading zeroes.
  return request.input('isbn', sql.Char(10), isbn)
    .input('title', sql.VarChar(200), title)
    .input('yearPublish', sql.Char(4), yearPublish)
    .input('publisherId', sql.SmallInt, publisherId)
    .input('bookCat', sql.Char(2), bookCat);
}

async function getAllBooks(title) {
  const request = new sql.Request();
  let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM dbo.Book';

  // Add the filter only for a nonempty title. The SQL text is fixed and
  // .input() keeps the client-supplied title separate from the SQL commands.
  if (title) {
    request.input('title', sql.VarChar(200), title);
    query += " WHERE Title LIKE '%' + @title + '%'";
  }

  const result = await request.query(query);
  return result.recordset;
}

async function getBookByIsbn(isbn) {
  const result = await new sql.Request()
    .input('isbn', sql.Char(10), isbn)
    .query('SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM dbo.Book WHERE ISBN = @isbn');
  return result.recordset[0] ?? null;
}

async function createBook(value) {
  const transaction = new sql.Transaction();
  let transactionStarted = false;
  try {
    await transaction.begin();
    transactionStarted = true;

    // Both requests must use transaction.request() so they share the same
    // transaction. A failed author link then also undoes the Book insert.
    const result = await bindBook(transaction.request(), value).query(`
      INSERT INTO dbo.Book (ISBN, Title, YearPublish, PublisherID, BookCat)
      OUTPUT INSERTED.*
      VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)
    `);

    await transaction.request()
      .input('isbn', sql.Char(10), value.isbn)
      .input('authorId', sql.SmallInt, value.authorId)
      .query('INSERT INTO dbo.BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)');

    // Send 201 only after both writes have committed.
    await transaction.commit();
    return result.recordset[0];
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        // Log a rollback failure while still reporting the original error.
        console.error('Book transaction rollback failed:', rollbackError);
      }
    }
    // The controller decides how to report the failure after rollback.
    throw error;
  }
}

async function updateBook(value, isbn) {
  const result = await bindBook(new sql.Request(), { ...value, isbn }).query(`
    UPDATE dbo.Book
    SET Title = @title, YearPublish = @yearPublish, PublisherID = @publisherId, BookCat = @bookCat
    OUTPUT INSERTED.*
    WHERE ISBN = @isbn
  `);
  return result.recordset[0] ?? null;
}


module.exports = {
  getAllBooks,
  getBookByIsbn,
  createBook,
  updateBook,
};

const express = require('express');
const { sql, dbConfig } = require('./dbConfig');
const authorController = require('./controllers/authorController');
const publisherController = require('./controllers/publisherController');
const bookController = require('./controllers/bookController');
const bookCopyController = require('./controllers/bookCopyController');

const app = express();
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Session 06 API is running' }));

// Author lookups and the author-to-books join. Pass the handler function to Express.
app.get('/authors', authorController.getAllAuthors);
app.get('/authors/:id', authorController.getAuthorById);
app.get('/authors/:id/books', authorController.getAuthorBooks);

// Publisher routes carried forward from Session 02. Pass the handler function to Express.
app.get('/publishers', publisherController.getAllPublishers);
app.get('/publishers/:id', publisherController.getPublisherById);
app.post('/publishers', publisherController.createPublisher);
app.put('/publishers/:id', publisherController.updatePublisher);
app.delete('/publishers/:id', publisherController.deletePublisher);

// Book search, lookups and writes. Pass the handler function to Express.
app.get('/books', bookController.getAllBooks);
app.get('/books/:isbn', bookController.getBookByIsbn);
app.post('/books', bookController.createBook);
app.put('/books/:isbn', bookController.updateBook);

// Copy lookups, updates and rental workflow. Pass the handler function to Express.
app.put('/copies/:isbn/:copyNo', bookCopyController.replaceLegacyCopy);
app.patch('/copies/:isbn/:copyNo', bookCopyController.patchLegacyCopy);
app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);
app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateCopyRate);
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);
app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);
app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);

// Lab 11: add one physical copy to a book that already exists.
app.post('/books/:isbn/copies', bookCopyController.createCopy);

async function startServer() {
  try {
    await sql.connect(dbConfig);
    console.log('Connected to SQL Server');

    const port = process.env.PORT || 3000;

    app.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exitCode = 1;
  }
}

startServer();
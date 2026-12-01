const Joi = require('joi');
const bookModel = require('../models/bookModel');
const { databaseError, notFound } = require('./responses');

// Controllers validate the HTTP request and turn model results into responses.
const isbnSchema = Joi.string().length(10).required();
const bookFields = {
  title: Joi.string().trim().min(1).max(200).required(),
  yearPublish: Joi.string().pattern(/^\d{4}$/).required(),
  publisherId: Joi.number().integer().min(1).max(32767).allow(null).default(null),
  bookCat: Joi.string().length(2).allow(null).default(null)
};
const createBookSchema = Joi.object({
  ...bookFields,
  isbn: isbnSchema,
  authorId: Joi.number().integer().min(1).max(32767).required()
}).required();
const updateBookSchema = Joi.object(bookFields).required();
const titleSchema = Joi.string().trim().max(200).allow('');


// The route delegates here. A blank title lists every book.

async function getAllBooks(req, res) {
  const { error, value: title } = titleSchema.validate(req.query.title);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const rows = await bookModel.getAllBooks(title);
    // A collection can be empty. An empty search still succeeds with [].
    return res.json(rows);
  } catch (error) {
    return databaseError(res, error, 'Server error');
  }
}

async function getBookByIsbn(req, res) {
  const { error, value: isbn } = isbnSchema.validate(req.params.isbn);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const row = await bookModel.getBookByIsbn(isbn);

    // A single-resource URL names a specific row, so a missing row is a 404.
    if (row === null) return notFound(res);
    return res.json(row);
  } catch (error) {
    return databaseError(res, error);
  }
}

async function createBook(req, res) {
  const { error, value } = createBookSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const book = await bookModel.createBook(value);
    return res.location(`/books/${encodeURIComponent(value.isbn)}`).status(201).json(book);
  } catch (error) {
    return databaseError(res, error);
  }
}

async function updateBook(req, res) {
  const { error: isbnError, value: isbn } = isbnSchema.validate(req.params.isbn);
  if (isbnError) return res.status(400).json({ error: isbnError.message });

  const { error, value } = updateBookSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const row = await bookModel.updateBook(value, isbn);
    if (row === null) return notFound(res);
    return res.json(row);
  } catch (error) {
    return databaseError(res, error);
  }
}

module.exports = {
  getAllBooks,
  getBookByIsbn,
  createBook,
  updateBook,
};

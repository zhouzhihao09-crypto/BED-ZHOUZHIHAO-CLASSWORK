const Joi = require('joi');
const bookCopyModel = require('../models/bookCopyModel');
const bookModel = require('../models/bookModel');
const { databaseError, notFound } = require('./responses');

// Controllers validate the HTTP request and turn model results into responses.
const isbnSchema = Joi.string().length(10).required();
const copySchema = Joi.object({
  isbn: isbnSchema,
  copyNo: Joi.number().integer().min(1).max(255).required()
}).required();
const rateSchema = Joi.object({
  rentalRate: Joi.number().strict().min(2.5).max(214748.3647).required()
}).required();

// Lab 11 combines the ISBN from the URL with the new copy details from the body.
const addCopySchema = Joi.object({
  isbn: isbnSchema,
  copyNo: Joi.number().integer().min(1).max(255).required(),
  rentalRate: Joi.number().min(2.5).max(214748.3647).required()
}).required();


async function replaceLegacyCopy(req, res) {
  const { isbn } = req.params;
  const copyNo = Number(req.params.copyNo);
  const { rentalRate, status } = req.body ?? {};

  if (!/^[0-9]{10}$/.test(isbn) ||
      !Number.isInteger(copyNo) || copyNo < 0 || copyNo > 255 ||
      typeof rentalRate !== 'number' ||
      !Number.isFinite(rentalRate) ||
      rentalRate < 0 ||
      typeof status !== 'string' || status.length !== 1) {
      return res.status(400).json({
          error: 'Valid ISBN, copy number, rental rate and status are required'
      });
  }

  try {
      const changed = await bookCopyModel.replaceLegacyCopy(isbn, copyNo, rentalRate, status);

      if (!changed) {
          return res.status(404).json({
              error: 'Book copy not found'
          });
      }

      res.status(200).json({
          message: 'Book copy updated using PUT'
      });

  } catch (error) {
      console.error('PUT failed:', error.message);
      res.status(500).json({
          error: 'Database update failed'
      });
  }
}

async function patchLegacyCopy(req, res) {
  const { isbn } = req.params;
  const copyNo = Number(req.params.copyNo);
  const { rentalRate } = req.body ?? {};

  if (!/^[0-9]{10}$/.test(isbn) ||
      !Number.isInteger(copyNo) || copyNo < 0 || copyNo > 255 ||
      typeof rentalRate !== 'number' ||
      !Number.isFinite(rentalRate) ||
      rentalRate < 0) {
      return res.status(400).json({
          error: 'Valid ISBN, copy number and rental rate are required'
      });
  }

  try {
      const changed = await bookCopyModel.patchLegacyCopy(isbn, copyNo, rentalRate);

      if (!changed) {
          return res.status(404).json({
              error: 'Book copy not found'
          });
      }

      res.status(200).json({
          message: 'Book copy updated using PATCH'
      });

  } catch (error) {
      console.error('PATCH failed:', error.message);
      res.status(500).json({
          error: 'Database update failed'
      });
  }
}

async function getCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const row = await bookCopyModel.getCopy(value);
    if (row === null) return notFound(res);
    return res.json(row);
  } catch (error) {
    return databaseError(res, error);
  }
}

async function updateCopyRate(req, res) {
  const { error: copyError, value: copy } = copySchema.validate(req.params);
  if (copyError) return res.status(400).json({ error: copyError.message });

  // Session 4: mirror the database's minimum-rate CHECK in Joi for an early 400.
  const { error, value } = rateSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const row = await bookCopyModel.updateCopyRate(copy, value.rentalRate);
    if (row === null) return notFound(res);
    return res.json(row);
  } catch (error) {
    return databaseError(res, error);
  }
}

async function deleteCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const changed = await bookCopyModel.deleteCopy(value);
    if (!changed) return notFound(res);
    return res.status(204).send();
  } catch (error) {
    return databaseError(res, error);
  }
}

// Check null and false separately. Missing is 404, unavailable is 409.

async function rentCopy(req, res) {
  // Joi converts the path's copyNo string to a number and checks its SQL range.
  const { error, value: copy } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const available = await bookCopyModel.checkAvailable(copy);
    if (available === null) return notFound(res);
    if (available === false || !(await bookCopyModel.markRented(copy))) {
      return res.status(409).json({ error: 'Copy is already rented' });
    }
    return res.json({ ISBN: copy.isbn, copyNo: copy.copyNo, Status: 'M' });
  } catch (error) {
    return databaseError(res, error, 'Server error');
  }
}

async function returnCopy(req, res) {
  const { error, value: copy } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const row = await bookCopyModel.getCopy(copy);
    if (row === null) return notFound(res);
    if (row.Status !== 'M' || !(await bookCopyModel.markReturned(copy))) {
      return res.status(409).json({ error: 'Copy is not rented' });
    }
    return res.json({ ISBN: copy.isbn, copyNo: copy.copyNo, Status: 'D' });
  } catch (error) {
    return databaseError(res, error, 'Server error');
  }
}

// Lab 11: validate first, then check the book, then the copy, then write.
async function createCopy(req, res) {
  // Fix-it: Without the book lookup, the INSERT hits the BookCopy foreign key
  // and would cause a 500. Check the book before looking up its copy to send 404.
  const { copyNo, rentalRate } = req.body ?? {};
  const { error, value } = addCopySchema.validate({ isbn: req.params.isbn, copyNo, rentalRate });
  if (error) return res.status(400).json({ error: error.message });

  try {
    const book = await bookModel.getBookByIsbn(value.isbn);
    if (book === null) return notFound(res);

    const existing = await bookCopyModel.getCopy(value);
    if (existing !== null) return res.status(409).json({ error: 'Copy already exists' });

    const copy = await bookCopyModel.addCopy(value);
    if (copy === null) return res.status(409).json({ error: 'Copy already exists' });
    return res.status(201).json(copy);
  } catch (error) {
    return databaseError(res, error);
  }
}

module.exports = {
  replaceLegacyCopy,
  patchLegacyCopy,
  getCopy,
  updateCopyRate,
  deleteCopy,
  rentCopy,
  returnCopy,
  createCopy,
};

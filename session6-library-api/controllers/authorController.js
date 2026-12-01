const Joi = require('joi');
const authorModel = require('../models/authorModel');
const { databaseError } = require('./responses');

// Controllers validate the HTTP request and turn model results into responses.

async function getAllAuthors(req, res) {
  try {
      const rows = await authorModel.getAllAuthors();

      res.status(200).json(rows);

  } catch (error) {
      console.error('Query failed:', error.message);
      res.status(500).json({
          error: 'Database query failed'
      });
  }
}

async function getAuthorById(req, res) {
  const authorId = Number(req.params.id);

  if (!Number.isInteger(authorId) || authorId <= 0) {
      return res.status(400).json({
          error: 'Invalid author ID'
      });
  }

  try {
      const row = await authorModel.getAuthorById(authorId);

      if (row === null) {
          return res.status(404).json({
              error: 'Author not found'
          });
      }

      res.status(200).json(row);

  } catch (error) {
      console.error('Query failed:', error.message);
      res.status(500).json({
          error: 'Database query failed'
      });
  }
}

async function getAuthorBooks(req, res) {
  const { error, value: authorId } = Joi.number().integer().min(1).max(32767).required()
    .validate(req.params.id);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const rows = await authorModel.getAuthorBooks(authorId);
    return res.json(rows);
  } catch (error) {
    return databaseError(res, error);
  }
}

module.exports = {
  getAllAuthors,
  getAuthorById,
  getAuthorBooks,
};

const publisherModel = require('../models/publisherModel');

// Controllers validate the HTTP request and turn model results into responses.

async function getAllPublishers(req, res) {
  try {
      const rows = await publisherModel.getAllPublishers();

      res.status(200).json(rows);

  } catch (error) {
      console.error('Query failed:', error.message);
      res.status(500).json({
          error: 'Database query failed'
      });
  }
}

async function getPublisherById(req, res) {
  const publisherId = Number(req.params.id);

  if (!Number.isInteger(publisherId) || publisherId <= 0) {
      return res.status(400).json({
          error: 'Invalid publisher ID'
      });
  }

  try {
      const row = await publisherModel.getPublisherById(publisherId);

      if (row === null) {
          return res.status(404).json({
              error: 'Publisher not found'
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

async function createPublisher(req, res) {
  const { id, name } = req.body ?? {};

  if (!Number.isInteger(id) || id <= 0 ||
      typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
          error: 'Valid publisher ID and name are required'
      });
  }

  try {
      const row = await publisherModel.createPublisher(id, name);

      res.status(201).json(row);

  } catch (error) {
      console.error('Insert failed:', error.message);
      res.status(500).json({
          error: 'Database insert failed'
      });
  }
}

async function updatePublisher(req, res) {
  const publisherId = Number(req.params.id);
  const { name } = req.body ?? {};

  if (!Number.isInteger(publisherId) || publisherId <= 0 ||
      typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
          error: 'Valid publisher ID and name are required'
      });
  }

  try {
      const changed = await publisherModel.updatePublisher(publisherId, name);

      if (!changed) {
          return res.status(404).json({
              error: 'Publisher not found'
          });
      }

      res.status(200).json({
          message: 'Publisher updated successfully'
      });

  } catch (error) {
      console.error('Update failed:', error.message);
      res.status(500).json({
          error: 'Database update failed'
      });
  }
}

async function deletePublisher(req, res) {
  const publisherId = Number(req.params.id);

  if (!Number.isInteger(publisherId) || publisherId <= 0) {
      return res.status(400).json({
          error: 'Invalid publisher ID'
      });
  }

  try {
      const changed = await publisherModel.deletePublisher(publisherId);

      if (!changed) {
          return res.status(404).json({
              error: 'Publisher not found'
          });
      }

      res.status(204).send();

  } catch (error) {
      console.error('Delete failed:', error.message);
      res.status(500).json({
          error: 'Database delete failed'
      });
  }
}

module.exports = {
  getAllPublishers,
  getPublisherById,
  createPublisher,
  updatePublisher,
  deletePublisher,
};

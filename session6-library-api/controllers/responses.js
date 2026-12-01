function databaseError(res, error, message = 'Database error') {
  // Keep the technical details in the terminal and send a predictable JSON response.
  console.error(error);
  return res.status(500).json({ error: message });
}

function notFound(res) {
  return res.status(404).json({ error: 'Not found' });
}


module.exports = {
  databaseError,
  notFound,
};

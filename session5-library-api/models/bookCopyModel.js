const { sql } = require('../dbConfig');

// Models accept ordinary values, run SQL and return facts for the controller.
function copyRequest({ isbn, copyNo }) {
  return new sql.Request()
    .input('isbn', sql.Char(10), isbn)
    .input('copyNo', sql.TinyInt, copyNo);
}

// Return null for a missing copy, false for an unavailable copy, or true for D.
async function checkAvailable(copy) {
  const row = await getCopy(copy);
  return row === null ? null : row.Status === 'D';
}

// Keep the old status in the UPDATE so a concurrent request cannot rent twice.
async function markRented(copy) {
  // Check the old state again in UPDATE. If two requests both saw D, only
  // the first can change D to M. The second update matches zero rows.
  const result = await copyRequest(copy).query(`
    UPDATE dbo.BookCopy SET Status = 'M'
    WHERE ISBN = @isbn AND CopyNo = @copyNo AND Status = 'D'
  `);
  return result.rowsAffected[0] === 1;
}

async function markReturned(copy) {
  const result = await copyRequest(copy).query(`
    UPDATE dbo.BookCopy SET Status = 'D'
    WHERE ISBN = @isbn AND CopyNo = @copyNo AND Status = 'M'
  `);
  return result.rowsAffected[0] === 1;
}

async function replaceLegacyCopy(isbn, copyNo, rentalRate, status) {
  const result = await new sql.Request()
        .input('isbn', sql.Char(10), isbn)
        .input('copyNo', sql.TinyInt, copyNo)
        .input('rentalRate', sql.SmallMoney, rentalRate)
        .input('status', sql.Char(1), status)
        .query(`
            UPDATE BookCopy
            SET RentalRate = @rentalRate,
                Status = @status
            WHERE ISBN = @isbn AND CopyNo = @copyNo
        `);
  return result.rowsAffected[0] > 0;
}

async function patchLegacyCopy(isbn, copyNo, rentalRate) {
  const result = await new sql.Request()
        .input('isbn', sql.Char(10), isbn)
        .input('copyNo', sql.TinyInt, copyNo)
        .input('rentalRate', sql.SmallMoney, rentalRate)
        .query(`
            UPDATE BookCopy
            SET RentalRate = @rentalRate
            WHERE ISBN = @isbn AND CopyNo = @copyNo
        `);
  return result.rowsAffected[0] > 0;
}

async function getCopy(value) {
  const result = await copyRequest(value).query(`
    SELECT ISBN, CopyNo, RentalRate, Status FROM dbo.BookCopy
    WHERE ISBN = @isbn AND CopyNo = @copyNo
  `);
  return result.recordset[0] ?? null;
}

async function updateCopyRate(copy, rentalRate) {
  const result = await copyRequest(copy)
    .input('rentalRate', sql.SmallMoney, rentalRate)
    .query(`
      UPDATE dbo.BookCopy SET RentalRate = @rentalRate
      OUTPUT INSERTED.*
      WHERE ISBN = @isbn AND CopyNo = @copyNo
    `);
  return result.recordset[0] ?? null;
}

async function deleteCopy(value) {
  const result = await copyRequest(value)
    .query('DELETE FROM dbo.BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
  return result.rowsAffected[0] > 0;
}


// SQL Server also enforces the key. If concurrent requests pass the lookup,
// the losing INSERT reports a duplicate and the controller still returns 409.
async function addCopy(copy) {
  try {
    const result = await copyRequest(copy)
      .input('rentalRate', sql.SmallMoney, copy.rentalRate)
      .query(`
        INSERT INTO dbo.BookCopy (ISBN, CopyNo, RentalRate, Status, DateIn)
        OUTPUT INSERTED.*
        VALUES (@isbn, @copyNo, @rentalRate, 'D', CAST(GETDATE() AS date))
      `);
    // Midnight avoids a smalldatetime default rounding into the future.
    return result.recordset[0];
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) return null;
    throw error;
  }
}

module.exports = {
  replaceLegacyCopy,
  patchLegacyCopy,
  getCopy,
  updateCopyRate,
  deleteCopy,
  checkAvailable,
  markRented,
  markReturned,
  addCopy,
};

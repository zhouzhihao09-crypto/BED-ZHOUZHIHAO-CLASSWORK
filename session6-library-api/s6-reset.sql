-- Reset the Session 06 fixtures in the NPBookstore practice database.
-- This clears the Session 06 test book and copy 3, restores the fixture
-- copies 1 and 2, and returns The Firm copy 1 to available status.
USE NPBookstore;
GO

SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF EXISTS (SELECT 1 FROM dbo.Book WHERE ISBN = '0000000003' AND Title <> 'Copy Test Book')
    THROW 50001, 'ISBN 0000000003 belongs to a different book.', 1;

IF EXISTS (SELECT 1 FROM dbo.Book WHERE ISBN = '0000000005' AND Title <> 'S6 Test Book')
    THROW 50002, 'ISBN 0000000005 belongs to a different book.', 1;

DELETE FROM dbo.BookCopy WHERE ISBN = '0000000005';
DELETE FROM dbo.BookAuthor WHERE ISBN = '0000000005';
DELETE FROM dbo.Book WHERE ISBN = '0000000005';

IF NOT EXISTS (SELECT 1 FROM dbo.Book WHERE ISBN = '0000000003')
    INSERT INTO dbo.Book (ISBN, Title, YearPublish, PublisherID)
    VALUES ('0000000003', 'Copy Test Book', '2026', 1);

DELETE FROM dbo.BookCopy WHERE ISBN = '0000000003' AND CopyNo = 3;

UPDATE dbo.BookCopy SET RentalRate = 3.00, Status = 'D'
WHERE ISBN = '0000000003' AND CopyNo IN (1, 2);

-- Supply DateIn explicitly because the default can round into the future.
INSERT INTO dbo.BookCopy (ISBN, CopyNo, RentalRate, Status, DateIn)
SELECT '0000000003', fixture.CopyNo, 3.00, 'D', CAST(GETDATE() AS date)
FROM (VALUES (1), (2)) AS fixture(CopyNo)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.BookCopy AS copy
    WHERE copy.ISBN = '0000000003' AND copy.CopyNo = fixture.CopyNo
);

UPDATE dbo.BookCopy SET Status = 'D'
WHERE ISBN = '0099826704' AND CopyNo = 1;

COMMIT TRANSACTION;

SELECT ISBN, CopyNo, RentalRate, Status
FROM dbo.BookCopy
WHERE (ISBN = '0000000003' AND CopyNo IN (1, 2))
   OR (ISBN = '0099826704' AND CopyNo = 1)
ORDER BY ISBN, CopyNo;


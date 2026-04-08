// services/pdf.service.js

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateTransactionPDF = (transaction) => {
  return new Promise((resolve, reject) => {
    try {
      const dir = path.join(__dirname, '../uploads/certificates');

      // Create folder if not exists
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const filePath = path.join(dir, `transaction-${transaction._id}.pdf`);

      const doc = new PDFDocument();

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // 🎨 DESIGN
      doc
        .fontSize(20)
        .text('SiftLedger Transaction Certificate', { align: 'center' });

      doc.moveDown();

      doc.fontSize(12);

      doc.text(`Transaction ID: ${transaction._id}`);
      doc.text(`Batch ID: ${transaction.batch}`);
      doc.text(`Buyer: ${transaction.buyer}`);
      doc.text(`Seller: ${transaction.seller}`);
      doc.text(`Final Price: ₹${transaction.finalPrice}`);
      doc.text(`Date: ${new Date(transaction.createdAt).toLocaleString()}`);

      doc.moveDown();

      doc.text('This document certifies that the above transaction has been successfully completed.', {
        align: 'center',
      });

      doc.end();

      stream.on('finish', () => {
        resolve(`/uploads/certificates/transaction-${transaction._id}.pdf`);
      });

    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateTransactionPDF };
// services/pdf.services.js

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const logger = require('../config/logger');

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

      // Populated fields — show real names
      const buyerName = transaction.buyer?.name || 'N/A';
      const buyerBusiness = transaction.buyer?.businessName || 'N/A';
      const sellerName = transaction.seller?.name || 'N/A';
      const sellerBusiness = transaction.seller?.businessName || 'N/A';
      const batchId = transaction.batch?.batchId || transaction.batch?._id || 'N/A';
      const plasticType = transaction.batch?.aiData?.plasticType || 'N/A';
      const grade = transaction.batch?.aiData?.grade || 'N/A';
      const weight = transaction.batch?.weight?.value || 'N/A';

      doc.text(`Transaction ID: ${transaction._id}`);
      doc.text(`Buyer Name: ${buyerName}`);
      doc.text(`Buyer Business: ${buyerBusiness}`);
      doc.text(`Seller Name: ${sellerName}`);
      doc.text(`Seller Business: ${sellerBusiness}`);
      doc.text(`Batch ID: ${batchId}`);
      doc.text(`Plastic Type: ${plasticType}`);
      doc.text(`Grade: ${grade}`);
      doc.text(`Weight (kg): ${weight}`);
      doc.text(`Final Price (₹): ${transaction.finalPrice}`);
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
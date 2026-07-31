const nodemailer = require('nodemailer');

// ===== EMAIL CONFIG =====
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ===== SEND RECEIPT =====
async function sendReceipt(to, name, items, total) {
  const itemsHtml = items.map(item => 
    `<tr><td>${item.name}</td><td>${item.quantity}</td><td>$${item.price.toFixed(2)}</td><td>$${(item.price * item.quantity).toFixed(2)}</td></tr>`
  ).join('');

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: to,
    subject: 'Thank you for your order!',
    html: `
      <h1>Thank you, ${name}!</h1>
      <p>Your order has been confirmed.</p>
      <table border="1" cellpadding="5">
        <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
        ${itemsHtml}
      </table>
      <h2>Total: $${total.toFixed(2)}</h2>
      <p>We'll ship your order soon!</p>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`📧 Receipt sent to ${to}`);
}

module.exports = { sendReceipt };

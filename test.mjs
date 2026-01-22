import nodemailer from "nodemailer";

 const transporter = nodemailer.createTransport({
  // host: "sandbox.smtp.mailtrap.io",
  service:"gmail",
  // port: 2525,
  secure: false,
  auth: {
    user: "mindurbusiness580@gmail.com",
    pass: "ccmb yndf rieo tmje",
  },
});



transporter.sendMail({
    from: "CareerFlux <verification@careerflux.com>",
    to: "laibaarif018@gmail.com",
    subject: `Verification`,
    html: `
<!DOCTYPE html>
<html>
  <body style="
    margin: 0;
    padding: 0;
    background-color: #f5f7fb;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  ">
    
    <p>Testiung</p>
  </body>
</html>
    `,
  });
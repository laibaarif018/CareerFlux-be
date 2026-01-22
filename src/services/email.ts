import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  // host: "sandbox.smtp.mailtrap.io",
  service:"gmail",
  // port: 2525,
  secure: false,
  auth: {
    user: "mindurbusiness580@gmail.com",
    pass: "ccmb yndf rieo tmje",
  },
});




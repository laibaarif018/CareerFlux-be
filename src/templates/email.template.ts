import { createTransporter } from '../services/email';
import { ConfigService } from '@nestjs/config';
import path from 'path';

// Function to send email - requires ConfigService for environment variables
export const sendEmail = async (
  configService: ConfigService,
  to: string,
  subject: string,
  code: string,
  name: string,
) => {
  const transporter = createTransporter(configService);

  return transporter.sendMail({
    from: 'CareerFlux <noreply@careerflux.com>',
    to,
    subject: `${subject} Verification`,
    html: `
<!DOCTYPE html>
<html>
  <body style="
    margin: 0;
    padding: 0;
    background-color: #f5f7fb;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  ">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 40px 16px;">

          <!-- Card -->
          <table width="100%" cellpadding="0" cellspacing="0" style="
            max-width: 520px;
            background-color: #ffffff;
            border-radius: 10px;
            padding: 32px;
          ">

            <!-- Logo -->
            <tr>
              <td align="center" style="padding-bottom: 24px;">
                <img
                  src="https://res.cloudinary.com/ddpqxo07x/image/upload/v1769601198/1.1_Logo_didwzl.jpg"
                  alt="CareerFlux"
                  height="36"
                  style="display:block;"
                />

              </td>
            </tr>

            <!-- Title -->
            <tr>
              <td style="
                font-size: 22px;
                font-weight: 600;
                color: #111827;
                padding-bottom: 12px;
              ">
                ${subject} Request
              </td>
            </tr>

            <!-- Greeting -->
            <tr>
              <td style="
                font-size: 15px;
                color: #374151;
                line-height: 1.6;
                padding-bottom: 16px;
              ">
                Hi <strong>${name}</strong>,
                <br /><br />
                You requested to ${subject.toLowerCase()} your CareerFlux account.
                Use the verification code below to continue.
              </td>
            </tr>

            <!-- Code Box -->
            <tr>
              <td align="center" style="padding: 24px 0;">
                <div style="
                  display: inline-block;
                  padding: 16px 24px;
                  font-size: 26px;
                  font-weight: 700;
                  letter-spacing: 4px;
                  color: #106784;
                  background-color: #eef2ff;
                  border-radius: 8px;
                ">
                  ${code}
                </div>
              </td>
            </tr>

            <!-- Warning -->
            <tr>
              <td style="
                font-size: 14px;
                color: #6b7280;
                line-height: 1.6;
                padding-bottom: 24px;
              ">
                If you did not request this, you can safely ignore this email
                or review your account security.
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="
                font-size: 14px;
                color: #374151;
              ">
                — CareerFlux Team
                <br />
                <span style="color: #9ca3af;">
                  support@careerflux.com
                </span>
              </td>
            </tr>

          </table>

        </td>
      </tr>
    </table>
  </body>
</html>
    `,
  }).catch(error => {
    console.error('Failed to send email:', error);
    throw error;
  });
};

const transporter = require('../config/emailConfig');

async function sendEmail({ to, subject, text, html }) {

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to,
        subject,
        text,
        html
    };

    try {
        const info = await transporter.sendMail(mailOptions);

        console.log('Email sent:', info.messageId);

        return info;

    } catch (error) {
        console.error('Failed to send email:', error);
        throw error;
    }
}


async function sendTriviaManagementLink({ to, adminToken }) {

  const managementUrl = `https://your-frontend-domain.com/manage/${adminToken}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>TriviaHub Management Link</title>
      </head>

      <body style="
        margin: 0;
        padding: 30px 15px;
        background-color: #f3f4f6;
        font-family: Arial, Helvetica, sans-serif;
      ">

        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td align="center">

              <table width="100%" cellpadding="0" cellspacing="0"
                border="0" style="
                  max-width: 550px;
                  background-color: #111827;
                  border-radius: 10px;
                  overflow: hidden;
                ">

                <tr>
                  <td style="padding: 30px; text-align: center;">
                    <h1 style="
                      margin: 0;
                      color: #f9fafb;
                      font-size: 28px;
                    ">
                      TriviaHub
                    </h1>
                  </td>
                </tr>

                <tr>
                  <td style="
                    padding: 10px 30px 35px;
                    color: #f9fafb;
                  ">

                    <h2 style="
                      font-size: 22px;
                      margin-top: 0;
                    ">
                      Your trivia is ready!
                    </h2>

                    <p style="
                      color: #d1d5db;
                      font-size: 15px;
                      line-height: 1.7;
                    ">
                      Your trivia has been successfully created.
                      You can now manage your trivia, monitor
                      participation and view the leaderboard.
                    </p>

                    <table cellpadding="0" cellspacing="0" border="0"
                      style="margin: 25px auto;">
                      <tr>
                        <td align="center" bgcolor="#f9fafb"
                          style="border-radius: 6px;">

                          <a href="${managementUrl}" style="
                            display: inline-block;
                            padding: 14px 28px;
                            color: #111827;
                            font-size: 15px;
                            font-weight: bold;
                            text-decoration: none;
                          ">
                            Manage Your Trivia
                          </a>

                        </td>
                      </tr>
                    </table>

                    <p style="
                      color: #9ca3af;
                      font-size: 13px;
                      line-height: 1.6;
                    ">
                      If the button doesn't work, copy and paste
                      this link into your browser:
                    </p>

                    <a href="${managementUrl}" style="
                      color: #60a5fa;
                      font-size: 13px;
                      word-break: break-all;
                    ">
                      ${managementUrl}
                    </a>

                  </td>
                </tr>

                <tr>
                  <td style="
                    padding: 20px;
                    text-align: center;
                    border-top: 1px solid #374151;
                    color: #9ca3af;
                    font-size: 12px;
                  ">
                    © ${new Date().getFullYear()} TriviaHub
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `;

  try {
    await sendEmail({
      to,
      subject: "Your TriviaHub Management Link",
      text: `Your trivia has been successfully created. Manage it here: ${managementUrl}`,
      html
    });
  } catch (error) {
    console.error("Failed to send trivia management email:", error);
    throw error;
  }
}

module.exports = { sendEmail, sendTriviaManagementLink };
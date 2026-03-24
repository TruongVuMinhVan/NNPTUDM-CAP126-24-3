const nodemailer = require("nodemailer");


const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 25,
    secure: false, // Use true for port 465, false for port 587
    auth: {
        user: "52134e29709e6c",
        pass: "e2b51ba1f2b0bc",
    },
});

module.exports = {
    sendMail: async (to, subject, html) => {
        try {
            const info = await transporter.sendMail({
                from: '"Admin System" <admin@example.com>',
                to: to,
                subject: subject,
                html: html,
            });
            console.log("Email sent to %s: %s", to, info.messageId);
            return info;
        } catch (error) {
            console.error("Error sending email to %s:", to, error);
            throw error;
        }
    }
}
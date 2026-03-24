const ExcelJS = require('exceljs');
const userSchema = require('../schemas/users');
const roleSchema = require('../schemas/roles');
const mailHandler = require('../utils/mailHandler');
const crypto = require('crypto');
const path = require('path');

// Hàm tạo password ngẫu nhiên 16 ký tự
const generatePassword = (length = 16) => {
    return crypto.randomBytes(length).toString('base64').slice(0, length);
};

module.exports = {
    importUsers: async (req, res) => {
        try {
            const filePath = path.join(__dirname, '../user.xlsx');
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(filePath);

            const worksheet = workbook.getWorksheet(1); // Lấy sheet đầu tiên
            const usersToImport = [];

            // Tìm role "user"
            const userRole = await roleSchema.findOne({ name: 'user' });
            if (!userRole) {
                return res.status(500).send({ message: "Không tìm thấy Role 'user' trong database. Vui lòng tạo role trước." });
            }

            // Duyệt từ dòng thứ 2 (bỏ qua header)
            worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
                if (rowNumber > 1) {
                    let username = row.getCell(1).value;
                    let email = row.getCell(2).value;

                    // Xử lý nếu giá trị là object (ví dụ hyperlink)
                    if (username && typeof username === 'object') username = username.text || username.result || "";
                    if (email && typeof email === 'object') email = email.text || email.result || "";

                    console.log(`Row ${rowNumber}: username=${username}, email=${email}`);

                    if (username && email) {
                        usersToImport.push({
                            username: String(username).trim(),
                            email: String(email).trim()
                        });
                    }
                }
            });

            if (usersToImport.length === 0) {
                return res.status(400).send({ message: "File Excel trống hoặc sai định dạng (Cần cột A: username, B: email)" });
            }

            const results = [];
            for (const userData of usersToImport) {
                const password = generatePassword();
                
                try {
                    // Tạo user (password sẽ được hash bởi pre-save hook)
                    const newUser = new userSchema({
                        username: userData.username,
                        email: userData.email,
                        password: password,
                        role: userRole._id,
                        status: true
                    });

                    await newUser.save();

                    // Gửi email
                    const subject = "Chào mừng thành viên mới - Thông tin tài khoản";
                    const html = `
                        <h3>Chào mừng ${userData.username}!</h3>
                        <p>Tài khoản của bạn đã được khởi tạo thành công.</p>
                        <p><b>Username:</b> ${userData.username}</p>
                        <p><b>Password:</b> ${password}</p>
                        <p>Vui lòng đổi mật khẩu sau khi đăng nhập lần đầu.</p>
                    `;
                    
                    await mailHandler.sendMail(userData.email, subject, html);
                    
                    results.push({ username: userData.username, status: "Success" });
                } catch (err) {
                    results.push({ username: userData.username, status: "Error", message: err.message });
                }
            }

            res.send({
                message: "Quá trình import hoàn tất",
                total: usersToImport.length,
                details: results
            });

        } catch (error) {
            console.error(error);
            res.status(500).send({ message: error.message });
        }
    }
};

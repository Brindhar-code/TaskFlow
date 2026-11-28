TaskFlow – Project Management Tool

A full-stack project management application designed to help users organize projects, manage tasks, track progress, and collaborate through comments.

🚀 Features

- User Authentication – Register and log in securely.
- Dashboard – View project and task statistics.
- Project Management – Create, view, and delete projects.
- Task Management – Create tasks and organize them by status.
- Task Status Tracking – Move tasks between To Do, In Progress, and Completed.
- Comments – Add comments to tasks and delete comments.
- Settings – View user profile information.
- Responsive Interface – Clean and user-friendly design.

🛠️ Technologies Used

Frontend

- HTML
- CSS
- JavaScript

Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs

📂 Project Structure

TaskFlow/
├── middleware/
├── models/
├── routes/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── package.json
├── package-lock.json
└── .gitignore

⚙️ Installation and Setup

1. Clone the repository

git clone https://github.com/Brindhar-code/TaskFlow.git

2. Open the project folder

cd TaskFlow

3. Install dependencies

npm install

4. Configure environment variables

Create a ".env" file in the root directory:

PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

Replace the placeholder values with your own credentials.

5. Start the server

node server.js

Open your browser and visit:

http://localhost:5000

🎯 Project Goal

TaskFlow was developed to practice full-stack web development, backend API integration, database management, authentication, and interactive user interface design.

👩‍💻 Developer

Brindha R

GitHub: "Brindhar-code" (https://github.com/Brindhar-code)

---

Built with ❤️ using JavaScript and Node.js.
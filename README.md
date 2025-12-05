
---

# 🎓 Peer-to-Peer Academic Collaboration System

A comprehensive web-based platform that connects students with peer tutors, facilitates collaborative learning, and streamlines academic resource sharing.

---

## 🚀 Overview

The **Peer-to-Peer Academic Collaboration System** solves the challenges students face in finding reliable academic help and organizing study sessions.
It replaces chaotic chat groups and manual scheduling with a structured, intelligent learning ecosystem.

Students can:

* 🔍 **Find Tutors** with subject-specific expertise
* 📅 **Book Sessions** using a conflict-free, intelligent availability calendar
* 🤝 **Collaborate** on projects, hackathons, and study groups
* 💬 **Communicate** via real-time chat
* 🧠 **Learn** through quizzes and curated academic resources

---

## ✨ Features

### 🔐 User Management

* **Secure Authentication** using JWT
* **Profile Portfolio**  to showcase Skills, Certifications, Achievements
* **Role-Based Access** for Students, Tutors, and Admins

---

### 📅 Smart Scheduling

* **Availability Manager** for tutors with recurring weekly schedules + overrides
* **Conflict-Free Booking** so students only see available time slots
* **Session Lifecycle**: Scheduled → Completed with logs

---

### 💬 Real-Time Communication

* **In-App Chat** (Socket.io) activated only for confirmed sessions
* **Session-Based Chat Rooms** (DBMS chat is separate from React chat)
* **Read Receipts** with double-tick indicators

---

### 🏆 Gamification & Learning

* **Leaderboard** of top tutors based on student feedback
* **Self-Assessment Quizzes** with instant scoring (donut charts via Recharts)
* **Feedback System** that builds tutor reputation scores

---

### 🤝 Collaboration Hub

* **Community Board** for hackathon teams, project partners, and help requests
* **Application System** where users can apply to join a post
* **Author Controls** to accept/reject applicants

---

### 🛡️ Admin Panel

* **Content Moderation** for resources
* **Quiz Management** (create, edit, and delete quizzes & questions)
* **Post Moderation** for collaboration hub

---

## 🛠️ Tech Stack

### **Frontend**

* React.js
* React Router
* Socket.io-client
* Recharts (Data Visualization)
* Custom CSS (Dark Theme UI)

### **Backend**

* Node.js
* Express.js
* Socket.io (WebSockets)

### **Database**

* MySQL (15+ normalized relational tables)

### **Auth & Security**

* JWT (Authentication)
* Bcrypt (Password Hashing)

---

## 💾 Database Schema (Summary)

Core relational tables include:

### **User & Profile**

* `Users`, `ProfileEntries`

### **Scheduling**

* `Sessions`, `TutorAvailability`, `TutorAvailabilityOverrides`,
* `Subjects`, `UserSubjects`, `Feedback`

### **Communication**

* `ChatMessages`

### **Quizzes**

* `Quizzes`, `Questions`, `QuizAttempts`

### **Collaboration**

* `CollabPosts`, `CollabApplicants`

### **Resources**

* `Resources`

---

## ⚙️ Installation & Setup

### **Prerequisites**

* Node.js (v14 or higher)
* MySQL Server + MySQL Workbench

---

### **1. Database Setup**

1. Open MySQL Workbench
2. Run the `create_schema.sql` file
3. Run additional sql files such as `quiz_schema.sql`, `collab_schema.sql`

---

### **2. Backend Setup**

```bash
cd backend
npm install
```

Create `.env`:

```
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_DATABASE=peer_learning_db
PORT=5000
```

Start the server:

```bash
node server.js
```

Expected output:

```
Server (HTTP + Socket) running on http://localhost:5000
```

---

### **3. Frontend Setup**

```bash
cd frontend
npm install
npm start
```

Open in browser:

👉 [http://localhost:3000](http://localhost:3000)

---

## 🧪 How to Use the System

1. **Register** a new account (Student/Admin)
2. **Become a Tutor** by updating your profile and selecting subjects
3. **Set Availability** using the Availability Manager
4. **Book a Session** using another account
5. **Chat** in real-time in the “Sessions” → “Chat” area
6. **Collaborate** by posting or joining projects
7. **Take Quizzes** from the learning section

---


# 3D Avatar Pose Detection System

This project is a **Flask-based 3D Avatar Pose Detection System** that uses a webcam to capture human body movements and reflects them on a 3D avatar in real time.  
It combines **Python (Flask)** for backend processing and **HTML, CSS, JavaScript** for frontend visualization.

---

## 📌 Features

- Real-time human pose detection using camera
- 3D avatar movement based on body pose
- Flask backend server
- Interactive frontend UI
- Option to run without camera
- Clean project structure

---

## 🛠️ Technologies Used

### Backend
- Python
- Flask
- Threading

### Frontend
- HTML
- CSS
- JavaScript
- 3D Avatar rendering (JavaScript)

---

## 📂 Project Structure

3D_Avatar_Project/
│
├── app.py # Main Flask application
├── pose_camera.py # Camera & pose detection logic
├── requirements.txt # Python dependencies
│
├── templates/
│ └── index.html # Main frontend page
│
├── static/
│ ├── avatar.js # 3D avatar logic
│ ├── index.html # UI file
│ └── assets/ # Static assets
│
└── README.md # Project documentation

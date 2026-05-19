# Bus Tracking System

A full-stack web application for tracking buses and managing bus routes.

## Features

- Modern aesthetically pleasing UI (Glassmorphism, gradients)
- User authentication (Admin, Driver, User roles)
- Bus management (Add, Edit, Delete buses)
- Route management
- Real-time bus tracking
- Checkpoint management
- User-friendly responsive interface

## Tech Stack

- Frontend: React.js with Material-UI (Custom Glassmorphism Theme)
- Backend: Node.js with Express
- Database: SQLite
- Authentication: JWT

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/ShravanSaysHi/Bus-Tracker-DB.git
cd Bus-Tracker-DB
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

## Running the Application

1. Start the backend server:
```bash
cd backend
npm start
```

2. Start the frontend development server:
```bash
cd frontend
npm start
```

3. Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3004

## Default Admin Credentials

- Username: admin
- Password: admin123

## API Endpoints

- POST /api/login - User login
- POST /api/register - User registration
- GET /api/buses - Get all buses
- POST /api/buses - Add new bus
- PUT /api/buses/:id - Update bus
- DELETE /api/buses/:id - Delete bus
- GET /api/buses/:busId/routes - Get bus routes
- POST /api/buses/:busId/routes - Add checkpoint
- PUT /api/buses/:busId/routes/:checkpointId - Update checkpoint
- DELETE /api/buses/:busId/routes/:checkpointId - Delete checkpoint

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 
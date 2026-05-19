const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const port = 3004;
const DB_FILE = path.join(__dirname, 'bus_tracking.db');
const JWT_SECRET = 'your-secret-key'; // In production, use environment variable

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3002'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json());
app.use(express.json());

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Database setup with better error handling
const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
  console.log('Connected to SQLite database at:', DB_FILE);
  
  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON');

  // Create tables if they don't exist
  const createTables = () => {
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'driver', 'user')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS routes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        route_name TEXT NOT NULL,
        start_location TEXT NOT NULL,
        end_location TEXT NOT NULL,
        total_distance REAL CHECK(total_distance > 0),
        estimated_travel_time INTEGER CHECK(estimated_travel_time > 0),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS buses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bus_number TEXT UNIQUE NOT NULL,
        capacity INTEGER NOT NULL CHECK(capacity > 0),
        model TEXT,
        manufacturer TEXT,
        year_of_manufacture INTEGER CHECK(year_of_manufacture > 1900),
        driver_id INTEGER,
        status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'maintenance', 'delayed', 'on_time')),
        start_time TIME,
        end_time TIME,
        route_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (driver_id) REFERENCES users(id),
        FOREIGN KEY (route_id) REFERENCES routes(id)
      )`,
      `CREATE TABLE IF NOT EXISTS bus_routes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bus_id INTEGER NOT NULL,
        route_id INTEGER NOT NULL,
        checkpoint_name TEXT NOT NULL,
        arrival_time TIME,
        departure_time TIME,
        distance_from_start REAL CHECK(distance_from_start >= 0),
        sequence_number INTEGER NOT NULL CHECK(sequence_number > 0),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bus_id) REFERENCES buses(id),
        FOREIGN KEY (route_id) REFERENCES routes(id),
        UNIQUE(bus_id, sequence_number)
      )`
    ];

    let completedTables = 0;
    tables.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          console.error(`Error creating table ${index + 1}:`, err);
        } else {
          console.log(`Table ${index + 1} created successfully`);
          completedTables++;
          
          // After all tables are created, create default admin and start server
          if (completedTables === tables.length) {
            createDefaultAdmin();
          }
        }
      });
    });
  };

  createTables();
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Bus API endpoints
app.get('/api/buses', authenticateToken, (req, res) => {
  db.all('SELECT * FROM buses ORDER BY id DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching buses:', err);
      return res.status(500).json({ error: 'Failed to fetch buses' });
    }
    res.json(rows);
  });
});

// Get bus routes with checkpoints
app.get('/api/buses/:busId/routes', authenticateToken, (req, res) => {
  const { busId } = req.params;
  const query = `
    SELECT br.*, r.route_name, r.start_location, r.end_location
    FROM bus_routes br
    JOIN routes r ON br.route_id = r.id
    WHERE br.bus_id = ?
    ORDER BY br.sequence_number ASC
  `;
  
  db.all(query, [busId], (err, rows) => {
    if (err) {
      console.error('Error fetching bus routes:', err);
      return res.status(500).json({ error: 'Failed to fetch bus routes' });
    }
    res.json(rows);
  });
});

// Add checkpoint to bus route
app.post('/api/buses/:busId/routes', authenticateToken, (req, res) => {
  const { busId } = req.params;
  const { route_id, checkpoint_name, arrival_time, departure_time, distance_from_start, sequence_number } = req.body;

  if (!route_id || !checkpoint_name || !sequence_number) {
    return res.status(400).json({ error: 'Route ID, checkpoint name, and sequence number are required' });
  }

  const query = `
    INSERT INTO bus_routes (bus_id, route_id, checkpoint_name, arrival_time, departure_time, distance_from_start, sequence_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(query, 
    [busId, route_id, checkpoint_name, arrival_time || null, departure_time || null, distance_from_start || 0, sequence_number],
    function(err) {
      if (err) {
        console.error('Error adding checkpoint:', err);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Sequence number already exists for this bus' });
        }
        return res.status(500).json({ error: 'Failed to add checkpoint' });
      }

      // Return the newly created checkpoint
      db.get('SELECT * FROM bus_routes WHERE id = ?', [this.lastID], (err, checkpoint) => {
        if (err) {
          console.error('Error fetching new checkpoint:', err);
          return res.status(500).json({ error: 'Checkpoint created but failed to fetch details' });
        }
        res.status(201).json(checkpoint);
      });
    }
  );
});

// Update checkpoint
app.put('/api/buses/:busId/routes/:checkpointId', authenticateToken, (req, res) => {
  const { busId, checkpointId } = req.params;
  const { checkpoint_name, arrival_time, departure_time, distance_from_start, sequence_number } = req.body;

  const query = `
    UPDATE bus_routes 
    SET checkpoint_name = ?, arrival_time = ?, departure_time = ?, 
        distance_from_start = ?, sequence_number = ?
    WHERE id = ? AND bus_id = ?
  `;

  db.run(query, 
    [checkpoint_name, arrival_time || null, departure_time || null, 
     distance_from_start || 0, sequence_number, checkpointId, busId],
    function(err) {
      if (err) {
        console.error('Error updating checkpoint:', err);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Sequence number already exists for this bus' });
        }
        return res.status(500).json({ error: 'Failed to update checkpoint' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Checkpoint not found' });
      }

      // Fetch the updated checkpoint
      db.get('SELECT * FROM bus_routes WHERE id = ?', [checkpointId], (err, checkpoint) => {
        if (err) {
          console.error('Error fetching updated checkpoint:', err);
          return res.status(500).json({ error: 'Checkpoint updated but failed to fetch details' });
        }
        res.json(checkpoint);
      });
    }
  );
});

// Delete checkpoint
app.delete('/api/buses/:busId/routes/:checkpointId', authenticateToken, (req, res) => {
  const { busId, checkpointId } = req.params;

  db.run('DELETE FROM bus_routes WHERE id = ? AND bus_id = ?', [checkpointId, busId], function(err) {
    if (err) {
      console.error('Error deleting checkpoint:', err);
      return res.status(500).json({ error: 'Failed to delete checkpoint' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Checkpoint not found' });
    }

    res.json({ message: 'Checkpoint deleted successfully' });
  });
});

// Update bus timing
app.put('/api/buses/:id/timing', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { start_time, end_time } = req.body;

  if (!start_time || !end_time) {
    return res.status(400).json({ error: 'Start time and end time are required' });
  }

  db.run(
    'UPDATE buses SET start_time = ?, end_time = ? WHERE id = ?',
    [start_time, end_time, id],
    function(err) {
      if (err) {
        console.error('Error updating bus timing:', err);
        return res.status(500).json({ error: 'Failed to update bus timing' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Bus not found' });
      }

      // Fetch the updated bus
      db.get('SELECT * FROM buses WHERE id = ?', [id], (err, bus) => {
        if (err) {
          console.error('Error fetching updated bus:', err);
          return res.status(500).json({ error: 'Bus updated but failed to fetch details' });
        }
        res.json(bus);
      });
    }
  );
});

app.post('/api/buses', authenticateToken, (req, res) => {
  const { bus_number, capacity, model, manufacturer, year_of_manufacture, status } = req.body;
  
  // Input validation
  if (!bus_number || !capacity) {
    return res.status(400).json({ error: 'Bus number and capacity are required' });
  }

  const capacityNum = parseInt(capacity);
  if (isNaN(capacityNum) || capacityNum <= 0) {
    return res.status(400).json({ error: 'Capacity must be a positive number' });
  }

  // Check if bus number already exists
  db.get('SELECT id FROM buses WHERE bus_number = ?', [bus_number], (err, row) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
    
    if (row) {
      return res.status(400).json({ error: 'Bus number already exists' });
    }

    // Insert new bus
    const query = `
      INSERT INTO buses (bus_number, capacity, model, manufacturer, year_of_manufacture, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    db.run(query, 
      [bus_number, capacityNum, model || null, manufacturer || null, year_of_manufacture || null, status || 'active'],
      function(err) {
        if (err) {
          console.error('Error inserting bus:', err);
          return res.status(500).json({ error: 'Failed to add bus' });
        }
        
        // Return the newly created bus
        db.get('SELECT * FROM buses WHERE id = ?', [this.lastID], (err, bus) => {
          if (err) {
            console.error('Error fetching new bus:', err);
            return res.status(500).json({ error: 'Bus created but failed to fetch details' });
          }
          res.status(201).json(bus);
        });
    });
  });
});

app.put('/api/buses/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { bus_number, capacity, model, manufacturer, year_of_manufacture, status } = req.body;

  if (!bus_number || !capacity) {
    return res.status(400).json({ error: 'Bus number and capacity are required' });
  }

  db.run(
    'UPDATE buses SET bus_number = ?, capacity = ?, model = ?, manufacturer = ?, year_of_manufacture = ?, status = ? WHERE id = ?',
    [bus_number, capacity, model, manufacturer, year_of_manufacture, status, id],
    function(err) {
      if (err) {
        console.error('Error updating bus:', err);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Bus number already exists' });
        }
        return res.status(500).json({ error: 'Failed to update bus' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Bus not found' });
      }

      // Fetch the updated bus
      db.get('SELECT * FROM buses WHERE id = ?', [id], (err, row) => {
        if (err) {
          console.error('Error fetching updated bus:', err);
          return res.status(500).json({ error: 'Bus updated but failed to fetch details' });
        }
        res.json(row);
      });
    }
  );
});

app.delete('/api/buses/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM buses WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting bus:', err);
      return res.status(500).json({ error: 'Failed to delete bus' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    res.json({ message: 'Bus deleted successfully' });
  });
});

// User registration with validation
app.post('/api/register', async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.run(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      [username, hashedPassword, role],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Username already exists' });
          }
          console.error('Registration error:', err);
          return res.status(500).json({ error: 'Error creating user' });
        }
        res.status(201).json({ message: 'User created successfully', id: this.lastID });
      }
    );
  } catch (error) {
    console.error('Password hashing error:', error);
    res.status(500).json({ error: 'Error processing registration' });
  }
});

// User login with proper error handling
app.post('/api/login', async (req, res) => {
  console.log('Login attempt received:', { username: req.body.username });
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user) {
      console.log('Login failed: User not found:', username);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    try {
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        console.log('Login failed: Invalid password for user:', username);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      console.log('Login successful:', username);
      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } catch (error) {
      console.error('Password comparison error:', error);
      res.status(500).json({ error: 'Error processing login' });
    }
  });
});

// Get user profile with authentication
app.get('/api/profile', authenticateToken, (req, res) => {
  db.get('SELECT id, username, role, created_at FROM users WHERE id = ?', [req.user.id], (err, user) => {
    if (err) {
      console.error('Profile fetch error:', err);
      return res.status(500).json({ error: 'Error fetching profile' });
    }
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });
});

// Function to create default admin user
const createDefaultAdmin = () => {
  const defaultAdmin = {
    username: 'admin',
    password: bcrypt.hashSync('admin123', 10),
    role: 'admin'
  };

  db.get('SELECT id FROM users WHERE username = ?', [defaultAdmin.username], (err, row) => {
    if (err) {
      console.error('Error checking for default admin:', err);
      startServer();
      return;
    }

    if (!row) {
      db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [defaultAdmin.username, defaultAdmin.password, defaultAdmin.role],
        (err) => {
          if (err) {
            console.error('Error creating default admin:', err);
          } else {
            console.log('Default admin user created successfully');
          }
          startServer();
        }
      );
    } else {
      console.log('Default admin user already exists');
      startServer();
    }
  });
};

// Basic test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working correctly' });
});

// Server startup with error handling
function startServer() {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Please try a different port or close the application using this port.`);
      process.exit(1);
    } else {
      console.error('Error starting server:', err);
      process.exit(1);
    }
  });
} 
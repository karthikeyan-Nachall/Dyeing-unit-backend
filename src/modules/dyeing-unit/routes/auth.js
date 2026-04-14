import express from 'express';
import pool from '../config/database.js';
import bcrypt from 'bcrypt';

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticate user and return user data
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Find user by username
    const result = await pool.query(
      `SELECT id, username, email, role, is_active, created_at 
       FROM user_management 
       WHERE username = $1 AND is_active = true`,
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    const user = result.rows[0];

    // Get password hash from database
    const passwordResult = await pool.query(
      'SELECT password FROM user_management WHERE id = $1',
      [user.id]
    );

    if (passwordResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    const hashedPassword = passwordResult.rows[0].password;

    // Verify password
    // For initial setup, if password is not hashed (plain text), we'll handle it
    // Otherwise, use bcrypt to compare
    let isValidPassword = false;
    
    // Check if password is already hashed (starts with $2b$)
    if (hashedPassword.startsWith('$2b$')) {
      isValidPassword = await bcrypt.compare(password, hashedPassword);
    } else {
      // For backward compatibility or initial setup, compare plain text
      // In production, all passwords should be hashed
      isValidPassword = password === hashedPassword;
      
      // If password matches and is plain text, hash it and update
      if (isValidPassword) {
        const saltRounds = 10;
        const newHash = await bcrypt.hash(password, saltRounds);
        await pool.query(
          'UPDATE user_management SET password = $1 WHERE id = $2',
          [newHash, user.id]
        );
      }
    }

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    // Return user data (without password)
    res.json({
      success: true,
      data: {
        user: {
          id: user.id.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.created_at
        },
        token: Buffer.from(`${username}:${Date.now()}`).toString('base64')
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

/**
 * GET /api/auth/me
 * Get current user information (requires authentication token)
 */
router.get('/me', async (req, res) => {
  try {
    // In a real app, you'd verify the token here
    // For now, we'll get user from request header or body
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User ID required'
      });
    }

    const result = await pool.query(
      `SELECT id, username, email, role, is_active, created_at 
       FROM user_management 
       WHERE id = $1 AND is_active = true`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];
    res.json({
      success: true,
      data: {
        id: user.id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

export default router;


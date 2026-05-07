import express from 'express';
import pool from '../config/database.js';
import bcrypt from 'bcrypt';

const router = express.Router();

/**
 * GET /api/users
 * Get all users (admin only)
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, username, email, role, is_active, created_at, updated_at
       FROM user_management
       ORDER BY created_at DESC`
    );

    const users = result.rows.map(user => ({
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    }));

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

/**
 * POST /api/users
 * Create a new user (admin only)
 */
router.post('/', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Validate role against database
    if (role) {
      const roleCheck = await pool.query(
        'SELECT name FROM roles WHERE LOWER(name) = LOWER($1)',
        [role]
      );
      
      if (roleCheck.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid role "${role}". Please select a valid role from the system.`
        });
      }
      
      // Use the exact case from the database if desired, 
      // but here we just ensure it exists.
    }

    // Check if username already exists
    const existingUser = await pool.query(
      'SELECT id FROM user_management WHERE username = $1',
      [username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username already exists'
      });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insert new user
    const result = await pool.query(
      `INSERT INTO user_management (username, email, password, role, is_active)
       VALUES ($1, $2, $3, $4, true)
       RETURNING id, username, email, role, is_active, created_at`,
      [username, email || null, hashedPassword, role || 'data_entry']
    );

    const newUser = result.rows[0];
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: newUser.id.toString(),
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.is_active,
        createdAt: newUser.created_at
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message
    });
  }
});

/**
 * PUT /api/users/:id
 * Update a user (admin only)
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, password, role, isActive } = req.body;

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM user_management WHERE id = $1',
      [id]
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Validate role if provided against database
    if (role) {
      const roleCheck = await pool.query(
        'SELECT name FROM roles WHERE LOWER(name) = LOWER($1)',
        [role]
      );
      
      if (roleCheck.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid role "${role}". Please select a valid role from the system.`
        });
      }
    }

    // Check if username is being changed and if it already exists
    if (username) {
      const usernameCheck = await pool.query(
        'SELECT id FROM user_management WHERE username = $1 AND id != $2',
        [username, id]
      );

      if (usernameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Username already exists'
        });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (username) {
      updates.push(`username = $${paramIndex++}`);
      values.push(username);
    }
    if (email !== undefined) {
      updates.push(`email = $${paramIndex++}`);
      values.push(email);
    }
    if (password) {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      updates.push(`password = $${paramIndex++}`);
      values.push(hashedPassword);
    }
    if (role) {
      updates.push(`role = $${paramIndex++}`);
      values.push(role);
    }
    if (isActive !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(isActive);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);
    const updateQuery = `
      UPDATE user_management 
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, username, email, role, is_active, created_at, updated_at
    `;

    const result = await pool.query(updateQuery, values);
    const updatedUser = result.rows[0];

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: updatedUser.id.toString(),
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.is_active,
        createdAt: updatedUser.created_at,
        updatedAt: updatedUser.updated_at
      }
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error.message
    });
  }
});

/**
 * DELETE /api/users/:id
 * Delete a user (admin only) - soft delete by setting is_active to false
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id, role FROM user_management WHERE id = $1',
      [id]
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if this is an admin user (case-insensitive)
    if (existingUser.rows[0].role && existingUser.rows[0].role.toLowerCase() === 'admin') {
      const adminCount = await pool.query(
        'SELECT COUNT(*) as count FROM user_management WHERE LOWER(role) = $1 AND is_active = true',
        ['admin']
      );

      if (parseInt(adminCount.rows[0].count) <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last admin user. Please create another admin first.'
        });
      }
    }

    // Soft delete by setting is_active to false
    await pool.query(
      'UPDATE user_management SET is_active = false WHERE id = $1',
      [id]
    );

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
});

export default router;


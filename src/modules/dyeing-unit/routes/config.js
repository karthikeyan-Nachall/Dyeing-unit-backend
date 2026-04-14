import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

/**
 * GET /api/config/:type
 * Get all config options for a specific type
 */
router.get('/:type', async (req, res) => {
  try {
    const { type } = req.params;
    
    const result = await pool.query(
      `SELECT id, config_type as "configType", option_value as "optionValue", 
              is_active as "isActive", display_order as "displayOrder",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM config_options
       WHERE config_type = $1 AND is_active = true
       ORDER BY display_order ASC, option_value ASC`,
      [type]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching config options:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch config options',
      error: error.message
    });
  }
});

/**
 * GET /api/config
 * Get all config options grouped by type
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, config_type as "configType", option_value as "optionValue", 
              is_active as "isActive", display_order as "displayOrder",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM config_options
       WHERE is_active = true
       ORDER BY config_type, display_order ASC, option_value ASC`
    );

    // Group by config type
    const grouped = result.rows.reduce((acc, row) => {
      if (!acc[row.configType]) {
        acc[row.configType] = [];
      }
      acc[row.configType].push(row);
      return acc;
    }, {});

    res.json({
      success: true,
      data: grouped
    });
  } catch (error) {
    console.error('Error fetching all config options:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch config options',
      error: error.message
    });
  }
});

/**
 * POST /api/config
 * Create a new config option
 */
router.post('/', async (req, res) => {
  try {
    const { configType, optionValue } = req.body;

    if (!configType || !optionValue) {
      return res.status(400).json({
        success: false,
        message: 'configType and optionValue are required'
      });
    }

    // Get max display_order for this type
    const maxOrderResult = await pool.query(
      'SELECT COALESCE(MAX(display_order), 0) as max_order FROM config_options WHERE config_type = $1',
      [configType]
    );
    const nextOrder = maxOrderResult.rows[0].max_order + 1;

    const result = await pool.query(
      `INSERT INTO config_options (config_type, option_value, display_order)
       VALUES ($1, $2, $3)
       RETURNING id, config_type as "configType", option_value as "optionValue", 
                 is_active as "isActive", display_order as "displayOrder",
                 created_at as "createdAt", updated_at as "updatedAt"`,
      [configType, optionValue, nextOrder]
    );

    res.status(201).json({
      success: true,
      message: 'Config option created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'This option already exists'
      });
    }
    console.error('Error creating config option:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create config option',
      error: error.message
    });
  }
});

/**
 * PUT /api/config/:id
 * Update a config option
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { optionValue, displayOrder } = req.body;

    const result = await pool.query(
      `UPDATE config_options SET
         option_value = COALESCE($1, option_value),
         display_order = COALESCE($2, display_order)
       WHERE id = $3
       RETURNING id, config_type as "configType", option_value as "optionValue", 
                 is_active as "isActive", display_order as "displayOrder",
                 created_at as "createdAt", updated_at as "updatedAt"`,
      [optionValue, displayOrder, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Config option not found'
      });
    }

    res.json({
      success: true,
      message: 'Config option updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating config option:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update config option',
      error: error.message
    });
  }
});

/**
 * DELETE /api/config/:id
 * Delete (soft delete) a config option
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE config_options SET is_active = false WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Config option not found'
      });
    }

    res.json({
      success: true,
      message: 'Config option deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting config option:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete config option',
      error: error.message
    });
  }
});

export default router;


